package home

import (
	"database/sql"
	"encoding/json"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

// V1 applies only to confirmations made after migration 005.
const cycleSize, sunlight = 100, 20

var stages = []int{0, 10, 25, 50, 80, cycleSize}

func drops(minutes int) int {
	for _, b := range [][2]int{{10, 5}, {20, 10}, {30, 15}, {45, 20}} {
		if minutes <= b[0] {
			return b[1]
		}
	}
	return 30
}

// The task estimate is the whole base pool before splitting or repeat discounts.
func withDropEstimates(d reader, rows string, visible, templates bool, now time.Time) (json.RawMessage, error) {
	var result []map[string]json.RawMessage
	if err := json.Unmarshal([]byte(rows), &result); err != nil {
		return nil, err
	}
	open := func(row map[string]json.RawMessage) bool {
		return string(row["status"]) == `"open"` || string(row["status"]) == `"review"`
	}
	var events map[string]cloudEvent
	if visible && !templates {
		ids := make([]string, 0, len(result))
		for _, row := range result {
			if !open(row) {
				continue
			}
			var id string
			if err := json.Unmarshal(row["id"], &id); err != nil {
				return nil, err
			}
			ids = append(ids, id)
		}
		var err error
		events, err = occurrenceClouds(d, ids, now)
		if err != nil {
			return nil, err
		}
	}
	for _, row := range result {
		if !visible {
			delete(row, "dropsEarned")
			delete(row, "earnedBoost")
			continue
		}
		if !templates && !open(row) {
			continue
		}
		var estimate int
		if err := json.Unmarshal(row["minutes"], &estimate); err != nil {
			return nil, err
		}
		base := drops(estimate)
		if !templates {
			var id string
			if err := json.Unmarshal(row["id"], &id); err != nil {
				return nil, err
			}
			boost, ok := events[id]
			if !ok {
				return nil, sql.ErrNoRows
			}
			var err error
			if boosted(base, boost) > base {
				row["dropsBase"] = json.RawMessage(strconv.Itoa(base))
				row["dropBoost"], err = json.Marshal(boost)
				if err != nil {
					return nil, err
				}
				base = boosted(base, boost)
			}
		}
		row["dropsMax"] = json.RawMessage(strconv.Itoa(base))
	}
	return json.Marshal(result)
}

func grow(tx *sql.Tx, a Action, now int64) error {
	var date string
	switch a.Kind {
	case "done", "correct":
		var id, task string
		var at int64
		var estimate, extra int
		err := tx.QueryRow(`select c.id,c.done_at,p.task_id,coalesce(o.snapshot->>'minutes',0),o.slot=o.id and o.parent_id is null
    from completion c join occurrence o on o.id=c.occurrence_id join schedule p on p.id=o.schedule_id
    where o.id=? and c.undone_at is null`, a.Target).Scan(&id, &at, &task, &estimate, &extra)
		if err != nil {
			return err
		}
		date = day(time.UnixMilli(at))
		if a.Kind == "correct" {
			// Preserve original eligibility and rule inputs. Historic chores have no source.
			_, err = tx.Exec(`insert into growth_source(completion_id,local_day,rule,estimate,task,discretionary,base,boost,percent) select ?,g.local_day,g.rule,g.estimate,g.task,g.discretionary,g.base,g.boost,g.percent
   from completion c join growth_source g on g.completion_id=c.id where c.occurrence_id=? order by c.rowid desc limit 1`, id, a.Target)
			if err == nil {
				if e := tx.QueryRow("select local_day from growth_source where completion_id=?", id).Scan(&date); e != nil && e != sql.ErrNoRows {
					return e
				}
			}
		} else {
			boost, e := occurrenceCloud(tx, a.Target, time.UnixMilli(at))
			if e != nil {
				return e
			}
			base := drops(estimate)
			if extra != 0 {
				// Keep the old dynamically calculated rows (1) intact. New
				// discretionary rows (2) store their permanent daily allowance.
				var oldDay string
				var oldBase int
				e := tx.QueryRow(`select g.local_day,g.base from growth_source g join completion c on c.id=g.completion_id
 where c.occurrence_id=? and g.discretionary=2 order by c.rowid limit 1`, a.Target).Scan(&oldDay, &oldBase)
				switch e {
				case nil:
					date, base, extra = oldDay, oldBase, 2
				case sql.ErrNoRows:
					var legacy, used int
					var category string
					e = tx.QueryRow(`select category,
 exists(select 1 from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id=? and g.discretionary=1),
 (select count(distinct c.occurrence_id) from growth_source g join completion c on c.id=g.completion_id where g.task=? and g.local_day=? and g.discretionary>0)
 from task where id=?`, a.Target, task, date, task).Scan(&category, &legacy, &used)
					if e != nil {
						return e
					}
					if category != "Katten" && legacy == 0 {
						extra = 2
						switch used {
						case 0:
						case 1, 2:
							base = max(2, base/(used+1))
						default:
							base = 0
						}
					}
				default:
					return e
				}
			}
			_, err = tx.Exec("insert into growth_source(completion_id,local_day,rule,estimate,task,discretionary,base,boost,percent) values(?,?,1,?,?,?,?,?,?)", id, date, estimate, task, extra, base, boost.ID, max(100, boost.Percent))
		}
		if err != nil {
			return err
		}
	case "undo":
		err := tx.QueryRow("select g.local_day from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id=? order by c.rowid desc limit 1", a.Target).Scan(&date)
		if err == sql.ErrNoRows {
			return nil
		}
		if err != nil {
			return err
		}
	case "absence", "editAbsence", "cancelAbsence":
		// Calendar edits preserve earlier dates. Include accepted clock skew into tomorrow.
		for _, d := range []string{day(time.UnixMilli(now)), day(time.UnixMilli(now).Add(5 * time.Minute))} {
			if d == date {
				continue
			}
			if err := markGrowthDay(tx, d); err != nil {
				return err
			}
			date = d
		}
		return nil
	default:
		return nil
	}
	return markGrowthDay(tx, date)
}

// Rebuild only the affected Amsterdam day, in stable occurrence order. Joint
// work shares one pool. The spare drop alternates by immutable occurrence rowid.
func rebuildGrowthDay(tx *sql.Tx, date string) error {
	if _, err := tx.Exec("delete from growth_credit where local_day=?", date); err != nil {
		return err
	}
	_, err := tx.Exec(`insert into growth_credit
 with live as (
  select g.*,c.occurrence_id,c.performer,o.rowid as serial,
  row_number() over(partition by g.task,g.discretionary order by o.rowid) as repeat
  from growth_source g join completion c on c.id=g.completion_id join occurrence o on o.id=c.occurrence_id
  where g.local_day=? and c.undone_at is null and g.rule=1
 ), split as (
  select l.*,m.seat,count(*) over(partition by l.completion_id) as people,
  case when discretionary=2 then base when not discretionary or repeat=1 then base+min(base/4,(base*(percent-100)+50)/100) else max(2,base/repeat) end as amount
  from live l join effort e on e.completion_id=l.completion_id join member m on m.id=e.person
  where e.minutes>0 or (e.person=l.performer and not exists(select 1 from effort f where f.completion_id=l.completion_id and f.minutes>0))
 )
 select rule,occurrence_id,seat,local_day,amount/people + case when people=2 and serial%2=seat%2 then amount%2 else 0 end from split where amount>0`, date)
	if err != nil {
		return err
	}
	_, err = tx.Exec(`insert into growth_credit
 select 1,?,0,?,max(?) from member m
 where not exists(select 1 from absence a where a.member_id=m.id and ? between a.from_day and a.through_day)
 having count(*)>0 and (select count(*) from member)=2 and
 count(*)=sum(exists(select 1 from growth_credit g where g.seat=m.seat and g.local_day=?))`, date, date, sunlight, date, date)
	if err != nil {
		return err
	}
	return nil
}

func finishGrowth(tx *sql.Tx, now int64) error {
	if err := reconcileLaundry(tx); err != nil {
		return err
	}
	// A correction never deletes a cutting. The next unearned threshold stays fixed.
	_, err := tx.Exec(`insert or ignore into cutting
 with recursive earned(seat,n,last) as (
 select seat,1,sum(units)/? from growth_credit group by seat
 union all select seat,n+1,last from earned where n<last
 ) select seat,n,? from earned where n<=last`, cycleSize, now)
	return err
}

type Plant struct {
	Seat, Total, Version int
	Name, Resident       string
	Pots                 []string
}
type Garden struct {
	Seat, Version   int
	Visible         bool
	Plants          []Plant
	Stages          []int
	SunToday        bool
	SunContributors int
	Together        *Together
	Book            *Book
	Shop            *Shop
	House           *House
	Outside         *Outside
	Climate         *GrowthClimate
}

func windowsill(d reader, actor string) (Garden, error) {
	var g Garden
	err := d.QueryRow("select seat,visible,version from plant join member using(seat) where member.id=?", actor).Scan(&g.Seat, &g.Visible, &g.Version)
	if err != nil {
		return g, err
	}
	if err = checkGrowthCurrent(d); err != nil {
		return g, err
	}
	now := time.Now()
	g.Climate, err = readGrowthClimate(d, g.Seat, g.Visible, now)
	if err != nil {
		return g, err
	}
	if err = readArchiveViews(d, actor, g.Seat, g.Climate, now); err != nil || !g.Visible {
		return g, err
	}
	g.Stages = stages
	today := day(now)
	err = d.QueryRow("select exists(select 1 from growth_credit where seat=0 and local_day=?)", today).Scan(&g.SunToday)
	if err == nil {
		err = d.QueryRow("select count(distinct seat) from growth_credit where seat>0 and local_day=?", today).Scan(&g.SunContributors)
	}
	if err != nil {
		return g, err
	}
	rows, err := d.Query(`select p.seat,p.name,coalesce(m.name,''),p.version,coalesce((select sum(units) from growth_credit where seat=p.seat),0),
 case when c.cycle is null then '' else coalesce(x.pot,'glas') end from plant p left join member m using(seat) left join cutting c using(seat) left join placement x on x.seat=p.seat and x.cycle=c.cycle
 where p.seat=0 or m.id is not null order by p.seat,c.cycle`)
	if err != nil {
		return g, err
	}
	defer rows.Close()
	for rows.Next() {
		var p Plant
		var pot string
		if err = rows.Scan(&p.Seat, &p.Name, &p.Resident, &p.Version, &p.Total, &pot); err != nil {
			return g, err
		}
		if len(g.Plants) == 0 || g.Plants[len(g.Plants)-1].Seat != p.Seat {
			g.Plants = append(g.Plants, p)
		}
		// Only real cutting rows should contribute to the ordered collection.
		if pot != "" {
			last := &g.Plants[len(g.Plants)-1]
			last.Pots = append(last.Pots, pot)
		}
	}
	if err = rows.Err(); err != nil {
		return g, err
	}
	rows.Close()
	g.Together, err = togetherView(d, time.Now())
	if err != nil {
		return g, err
	}
	g.Book, err = plantBook(d, g.Seat)
	if err != nil {
		return g, err
	}
	g.Shop, err = shopView(d, g.Seat, actor)
	if err != nil {
		return g, err
	}
	g.House, err = readHouse(d, g.Seat, actor, time.Now())
	if err != nil {
		return g, err
	}
	g.Outside, err = readOutside(d, actor, time.Now())
	return g, err
}

func tend(tx *sql.Tx, actor string, a Action) int {
	var seat int
	if tx.QueryRow("select seat from member where id=?", actor).Scan(&seat) != nil {
		return 403
	}
	var res sql.Result
	var err error
	switch a.Kind {
	case "garden":
		if a.Target != "self" {
			return 400
		}
		res, err = tx.Exec("update plant set visible=?,version=version+1 where seat=? and version=?", a.Enabled, seat, a.Version)
	case "renamePlant":
		title := strings.TrimSpace(a.Title)
		if a.Target != "self" || utf8.RuneCountInString(title) > 32 {
			return 400
		}
		res, err = tx.Exec("update plant set name=?,version=version+1 where seat=? and version=?", title, seat, a.Version)
	case "pot":
		if a.Target == "home" {
			seat = 0
		} else if a.Target != "self" {
			return 403
		}
		if a.Title != "zee" && a.Title != "klei" {
			return 400
		}
		res, err = tx.Exec(`insert or ignore into placement select seat,cycle,? from cutting where seat=? and cycle=?`, a.Title, seat, a.Version)
	}
	if err != nil {
		return 503
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

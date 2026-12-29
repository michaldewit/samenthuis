package home

import (
	"database/sql"
	"log"
	"strings"
	"time"
	"unicode/utf8"
)

// Each completed three-step chain gets one shared leaf, only if different
// residents contributed. The last step's accepted local day owns the bonus.
const laundryLeaf = 10
const splitLaundry = `
select last.chain,lastSource.local_day
from occurrence last join schedule lastPlan on lastPlan.id=last.schedule_id and lastPlan.task_id='T36'
join occurrence middle on middle.id=last.parent_id and middle.chain=last.chain
join schedule middlePlan on middlePlan.id=middle.schedule_id and middlePlan.task_id='T09'
join occurrence first on first.id=middle.parent_id and first.chain=last.chain
join schedule firstPlan on firstPlan.id=first.schedule_id and firstPlan.task_id='T35'
join completion final on final.occurrence_id=last.id and final.undone_at is null
join growth_source lastSource on lastSource.completion_id=final.id
where (select count(distinct c.occurrence_id) from completion c join growth_source g on g.completion_id=c.id
 where c.occurrence_id in (first.id,middle.id,last.id) and c.undone_at is null)=3
and (select count(distinct e.person) from completion c join effort e on e.completion_id=c.id
 where c.occurrence_id in (first.id,middle.id,last.id) and c.undone_at is null and
 (e.minutes>0 or (e.person=c.performer and not exists(select 1 from effort f where f.completion_id=c.id and f.minutes>0))))=2`

func reconcileLaundry(tx *sql.Tx) error {
	// An earlier step can be corrected on another day. Recreate the affected
	// projection across complete chains without disturbing water or sunlight.
	if _, err := tx.Exec("delete from growth_credit where rule=2"); err != nil {
		return err
	}
	_, err := tx.Exec("insert into growth_credit select 2,chain,0,local_day,? from ("+splitLaundry+")", laundryLeaf)
	return err
}

func appreciate(tx *sql.Tx, actor string, a Action, now int64) int {
	var result sql.Result
	var err error
	if a.Kind == "weekPot" {
		if a.Title != "klei" && a.Title != "zee" {
			return 400
		}
		result, err = tx.Exec("update week_cutting set pot=? where week=? and pot is null", a.Title, a.Target)
	} else {
		switch a.Title {
		case "tulp", "roos", "zonnebloem", "madelief", "korenbloem":
		default:
			return 400
		}
		note := strings.TrimSpace(a.Quantity)
		if utf8.RuneCountInString(note) > 180 {
			return 400
		}
		var target any
		if a.Target != "partner" {
			var eligible bool
			if err = tx.QueryRow(`select exists(select 1 from occurrence o where o.id=? and (o.status='done' or
     exists(select 1 from activity a where a.target=o.id and a.kind='take')))`, a.Target).Scan(&eligible); err != nil {
				return 503
			}
			if !eligible {
				return 409
			}
			target = a.Target
		}
		result, err = tx.Exec("insert or ignore into flower select ?,?,id,?,?,?,? from member where id<>?", a.ID, actor, a.Title, note, now, target, actor)
	}
	if err != nil {
		return 503
	}
	if n, _ := result.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

func monday(now time.Time) time.Time {
	local := now.In(zone)
	return time.Date(local.Year(), local.Month(), local.Day()-(int(local.Weekday())+6)%7, 0, 0, 0, 0, zone)
}

// Weekly responsibilities are actual scheduled assigned occurrences, excluding
// approved skips or days on which both residents were absent. No empty-week award.
const eligibleWeek = `select o.original_day,o.status
 from occurrence o join schedule p on p.id=o.schedule_id
 where o.slot<>o.id and o.planned is not null and o.status not in ('skipped','cancelled')
 and o.original_day>=(select coalesce(min(local_day),'9999-12-31') from growth_source)
 and exists(select 1 from member m where not exists(select 1 from absence a where a.member_id=m.id and o.original_day between a.from_day and a.through_day))`

func settleWeeks(tx *sql.Tx, now time.Time) (int64, error) {
	limit := monday(now)
	if now.In(zone).Weekday() == time.Sunday && now.In(zone).Hour() >= 18 {
		limit = limit.AddDate(0, 0, 7)
	}
	res, err := tx.Exec(`insert or ignore into week_cutting(week,earned_at)
 select date(original_day,'weekday 0','-6 days'),? from (`+eligibleWeek+`)
 where original_day<? group by 1 having count(*)=sum(status='done')`, now.UnixMilli(), day(limit))
	if err != nil {
		return 0, err
	}
	return res.RowsAffected()
}

// Milestones are replayable from stored occurrences and growth sources. Roll
// back just their derived writes on error. The planner retries on its next pass.
func refreshMilestones(tx *sql.Tx, now time.Time) (int64, error) {
	if err := checkGrowthCurrent(tx); err != nil {
		if err == errGrowthPending {
			return 0, nil
		}
		return 0, err
	}
	if _, err := tx.Exec("SAVEPOINT milestones"); err != nil {
		return 0, err
	}
	count, projectErr := settleWeeks(tx, now)
	if projectErr == nil {
		var unlocked int64
		unlocked, projectErr = unlockPlants(tx, now)
		count += unlocked
	}
	if projectErr != nil {
		if _, err := tx.Exec("ROLLBACK TO milestones"); err != nil {
			return 0, err
		}
		log.Print("groeimijlpalen uitgesteld: projectie niet beschikbaar")
		count = 0
	}
	_, err := tx.Exec("RELEASE milestones")
	return count, err
}

type Flower struct {
	Sender, Recipient, Kind, Note string
	Sent                          int64
}
type Week struct {
	Start                                                      string
	Closed                                                     bool
	Chores, Drops, Sun, Chains, Flowers, Open, Planned, Mature int
	Highlight, Pot                                             string
}
type Together struct {
	Days    int
	Flowers []Flower
	Weeks   []Week
}

func togetherView(d reader, now time.Time) (*Together, error) {
	t := &Together{Flowers: []Flower{}, Weeks: []Week{}}
	if err := d.QueryRow("select count(distinct local_day) from growth_credit where seat>0").Scan(&t.Days); err != nil {
		return nil, err
	}
	rows, err := d.Query(`select a.name,b.name,f.kind,f.note,f.sent from flower f join member a on a.id=f.sender join member b on b.id=f.recipient order by f.sent desc,f.id`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var f Flower
		if err = rows.Scan(&f.Sender, &f.Recipient, &f.Kind, &f.Note, &f.Sent); err != nil {
			rows.Close()
			return nil, err
		}
		t.Flowers = append(t.Flowers, f)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	start := monday(now)
	for index := 0; index < 12; index++ {
		w, err := readWeek(d, start.AddDate(0, 0, -7*index), now)
		if err != nil {
			return nil, err
		}
		t.Weeks = append(t.Weeks, w)
	}
	return t, nil
}

func readWeek(d reader, from, now time.Time) (Week, error) {
	to := from.AddDate(0, 0, 7)
	a, b := day(from), day(to)
	w := Week{Start: a, Closed: from.Before(monday(now)) || (from.Equal(monday(now)) && now.In(zone).Weekday() == time.Sunday && now.In(zone).Hour() >= 18)}
	err := d.QueryRow(`select count(distinct case when seat>0 then source end),
    coalesce(sum(case when seat>0 then units end),0),count(*) filter(where seat=0 and rule=1),count(*) filter(where rule=2)
    from growth_credit where local_day>=? and local_day<?`, a, b).Scan(&w.Chores, &w.Drops, &w.Sun, &w.Chains)
	if err != nil {
		return w, err
	}
	err = d.QueryRow(`select (select count(*) from flower where sent>=? and sent<?),
    (select count(*) from cutting where earned_at>=? and earned_at<?),
    count(*), count(*) filter(where status<>'done'),
    coalesce((select coalesce(pot,'glas') from week_cutting where week=?),'')
    from (`+eligibleWeek+`) where original_day>=? and original_day<?`, from.UnixMilli(), to.UnixMilli(), from.UnixMilli(), to.UnixMilli(), a, a, b).Scan(&w.Flowers, &w.Mature, &w.Planned, &w.Open, &w.Pot)
	if err != nil {
		return w, err
	}
	err = d.QueryRow(`select coalesce((select m.name || ' en ' || n.name || ' hebben samen een was afgerond.'
   from growth_credit g cross join member m cross join member n where g.rule=2 and g.local_day>=? and g.local_day<? and m.seat=1 and n.seat=2 order by g.local_day,g.source limit 1),'')`, a, b).Scan(&w.Highlight)
	if err != nil {
		return w, err
	}
	return w, nil
}

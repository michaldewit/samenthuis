package home

import (
	"database/sql"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"
)

type Project struct {
	ID, Title, Creator string
	Count, Done        int
	Awarded            bool
}
type Memory struct {
	ID, Kind, Title string
	At              int64
	Starred         bool
}
type Year struct{ Year, Chores, Drops, Days, Sun, Flowers, Plants, Projects int }
type Outside struct {
	Projects    []Project
	Memories    []Memory
	Years       []Year
	Since       int64
	Anniversary bool
}

func createProject(tx *sql.Tx, actor string, a Action, now int64) int {
	title := strings.TrimSpace(a.Title)
	if a.Target != "new" || len(a.Targets) < 2 || len(a.Targets) > 8 || title == "" || utf8.RuneCountInString(title) > 70 {
		return 400
	}
	seen := map[string]bool{}
	for _, id := range a.Targets {
		if seen[id] {
			return 400
		}
		seen[id] = true
		var eligible bool
		if tx.QueryRow(`select exists(select 1 from occurrence o join schedule s on s.id=o.schedule_id join task t on t.id=s.task_id
   where o.id=? and o.status='open' and t.category<>'Katten' and not exists(select 1 from project_occurrence where occurrence=o.id))`, id).Scan(&eligible) != nil {
			return 503
		}
		if !eligible {
			return 409
		}
	}
	id := token()
	if _, err := tx.Exec("insert into garden_project values(?,?,?,?,null)", id, title, now, actor); err != nil {
		return 503
	}
	for _, task := range a.Targets {
		if _, err := tx.Exec("insert into project_occurrence values(?,?)", id, task); err != nil {
			return 503
		}
	}
	return 200
}

func awardProjects(tx *sql.Tx, now int64) error {
	_, err := tx.Exec(`update garden_project as p set awarded=?
 where awarded is null and not exists(
 select 1 from project_occurrence s where s.project=p.id and not exists(
  select 1 from completion c join growth_source g on g.completion_id=c.id
  where c.occurrence_id=s.occurrence and c.undone_at is null))`, now)
	if err != nil {
		return err
	}
	_, err = tx.Exec(`insert or ignore into decoration select 'project-'||id,'project-'||id,0,awarded from garden_project where awarded is not null`)
	return err
}

func readOutside(d reader, actor string, now time.Time) (*Outside, error) {
	o := &Outside{Projects: []Project{}, Memories: []Memory{}, Years: []Year{}}
	if err := d.QueryRow("select since from collection_clock").Scan(&o.Since); err != nil {
		return nil, err
	}
	local := now.In(zone)
	start := time.UnixMilli(o.Since).In(zone)
	one := start.AddDate(1, 0, 0)
	current := start.AddDate(local.Year()-start.Year(), 0, 0)
	o.Anniversary = !now.Before(one) && day(now) == day(current)
	rows, err := d.Query(`select p.id,p.title,m.name,count(x.occurrence),count(c.id),p.awarded is not null
 from garden_project p join member m on m.id=p.creator join project_occurrence x on x.project=p.id
 left join completion c on c.occurrence_id=x.occurrence and c.undone_at is null group by p.id order by p.created desc,p.id`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var p Project
		if err = rows.Scan(&p.ID, &p.Title, &p.Creator, &p.Count, &p.Done, &p.Awarded); err != nil {
			rows.Close()
			return nil, err
		}
		o.Projects = append(o.Projects, p)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	rows, err = d.Query(`select id,kind,title,at,exists(select 1 from memory_star f where f.actor=? and f.memory=events.id)
 from (`+memoryEvents+`) events where at is not null order by at desc,kind,title`, actor)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var m Memory
		if err = rows.Scan(&m.ID, &m.Kind, &m.Title, &m.At, &m.Starred); err != nil {
			rows.Close()
			return nil, err
		}
		o.Memories = append(o.Memories, m)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	for year := local.Year(); year >= start.Year(); year-- {
		y := Year{Year: year}
		from := time.Date(year, 1, 1, 0, 0, 0, 0, zone)
		to := from.AddDate(1, 0, 0)
		err = d.QueryRow(`select count(distinct source) filter(where seat>0),coalesce(sum(units) filter(where seat>0),0),
  count(distinct local_day) filter(where seat>0),count(*) filter(where seat=0 and rule=1),
  (select count(*) from flower where sent>=? and sent<?),
  (select count(*) from cutting where earned_at>=? and earned_at<?),
  (select count(*) from garden_project where awarded>=? and awarded<?)
  from growth_credit where substr(local_day,1,4)=?`, from.UnixMilli(), to.UnixMilli(), from.UnixMilli(), to.UnixMilli(), from.UnixMilli(), to.UnixMilli(), strconv.Itoa(year)).Scan(&y.Chores, &y.Drops, &y.Days, &y.Sun, &y.Flowers, &y.Plants, &y.Projects)
		if err != nil {
			return nil, err
		}
		o.Years = append(o.Years, y)
	}
	return o, nil
}

const memoryEvents = `
 select 'first' id,'start' kind,'Jullie eerste bevestigde bijdrage' title,min(c.received_at) at from growth_source g join completion c on c.id=g.completion_id
 union all select 'starter:'||id,'starter','Eerste plant van '||coalesce((select name from member m where m.seat=p.seat),'het huishouden'),acquired from specimen p where source='starter'
 union all select 'plant:'||id,'plant','Een nieuwe plant in jullie boek',acquired from specimen where source<>'starter'
 union all select 'cutting:'||seat||':'||cycle,'mature','Volgroeide plant met een stekje',earned_at from cutting
 union all select 'flower:'||f.id,'flower',a.name || ' stuurde een bloem aan ' || b.name,f.sent from flower f join member a on a.id=f.sender join member b on b.id=f.recipient
 union all select 'project:'||id,'project',title,awarded from garden_project
 union all select 'week:'||week,'week','Een week in bloei',earned_at from week_cutting
 union all select 'real:'||id,'real',name,unixepoch(acquired)*1000 from real_plant
 union all select 'sun-first','sun','Jullie eerste gezamenlijke groeidag',unixepoch(min(local_day))*1000 from growth_credit where seat=0 and rule=1
 union all select 'wash:'||source,'wash','Samen de was afgerond',unixepoch(local_day)*1000 from growth_credit where rule=2
 union all select 'anniversary','anniversary','Het eerste jaar Samen Groeien',earned from species_unlock where species='bonsai'`

func starMemory(tx *sql.Tx, actor string, a Action) int {
	var exists bool
	if tx.QueryRow("select exists(select 1 from ("+memoryEvents+") where id=? and at is not null)", a.Target).Scan(&exists) != nil {
		return 503
	}
	if !exists {
		return 409
	}
	var err error
	if a.Enabled {
		_, err = tx.Exec("insert or ignore into memory_star values(?,?)", actor, a.Target)
	} else {
		_, err = tx.Exec("delete from memory_star where actor=? and memory=?", actor, a.Target)
	}
	if err != nil {
		return 503
	}
	return 200
}

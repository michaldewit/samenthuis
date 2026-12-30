package home

import (
	"database/sql"
	"encoding/json"
	"slices"
	"time"
)

type Rule struct {
	Kind     string   `json:"kind"`
	Slots    []string `json:"slots"`
	Weekdays []int    `json:"weekdays,omitempty"`
	Day      int      `json:"day,omitempty"`
	Months   int      `json:"months,omitempty"`
	Days     int      `json:"days,omitempty"`
}

func day(t time.Time) string { return t.In(zone).Format(time.DateOnly) }
func matches(r Rule, start, last, t time.Time) bool {
	switch r.Kind {
	case "daily":
		return true
	case "weekly":
		return slices.Contains(r.Weekdays, (int(t.Weekday())+6)%7+1)
	case "monthly":
		return r.Months > 0 && ((t.Year()-start.Year())*12+int(t.Month()-start.Month()))%r.Months == 0 && t.Day() == min(r.Day, time.Date(t.Year(), t.Month()+1, 0, 0, 0, 0, 0, zone).Day())
	case "after_done":
		return last.IsZero() || day(t) >= day(last.AddDate(0, 0, r.Days))
	}
	return false
}
func Plan(d *sql.DB, now time.Time) error {
	tx, e := d.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	rows, e := tx.Query(`select p.id,p.rule,p.starts,coalesce(p.ends_exclusive,''),p.missed,coalesce(max(case when o.status='skipped' and json_extract(p.rule,'$.kind')='after_done' then o.due_at else c.done_at end),0),max(o.original_day),count(*) filter(where o.status='open')
 from schedule p join task t on t.id=p.task_id left join occurrence o on o.schedule_id=p.id and o.chain is null left join completion c on c.occurrence_id=o.id and undone_at is null
 where t.enabled=1 and p.starts<=? group by p.id order by p.starts`, day(now))
	if e != nil {
		return e
	}
	defer rows.Close()
	type schedule struct {
		id, raw, start, end, missed string
		last                        int64
		previous                    sql.NullString
		open                        int
	}
	var list []schedule
	for rows.Next() {
		var s schedule
		if e = rows.Scan(&s.id, &s.raw, &s.start, &s.end, &s.missed, &s.last, &s.previous, &s.open); e != nil {
			return e
		}
		list = append(list, s)
	}
	if e = rows.Err(); e != nil {
		return e
	}
	res, e := tx.Exec(`update occurrence set status='review',version=version+1 where status='open' and original_day<? and schedule_id in (select id from schedule where missed='review')`, day(now))
	if e != nil {
		return e
	}
	n, _ := res.RowsAffected()
	changed := n > 0
	for _, s := range list {
		var rule Rule
		if e = json.Unmarshal([]byte(s.raw), &rule); e != nil {
			return e
		}
		if s.open > 0 && s.missed != "review" || rule.Kind == "manual" || rule.Kind == "after_step" {
			continue
		}
		if s.missed != "review" {
			var blocked int
			if e = tx.QueryRow(`select count(*) from occurrence o join schedule p on p.id=o.schedule_id where p.task_id=(select task_id from schedule where id=?) and o.status='open' and o.chain is null`, s.id).Scan(&blocked); e != nil {
				return e
			}
			if blocked > 0 {
				continue
			}
		}
		start, e := time.ParseInLocation(time.DateOnly, s.start, zone)
		if e != nil {
			return e
		}
		var last time.Time
		if s.last > 0 {
			last = time.UnixMilli(s.last).In(zone)
		}
		from := start
		if s.previous.Valid {
			from, e = time.ParseInLocation(time.DateOnly, s.previous.String, zone)
			if e != nil {
				return e
			}
			from = from.AddDate(0, 0, 1)
			if s.missed != "review" && day(from) <= day(last) {
				from, _ = time.ParseInLocation(time.DateOnly, day(last), zone)
				from = from.AddDate(0, 0, 1)
			}
		}
		if len(rule.Slots) == 0 {
			rule.Slots = []string{"dag"}
		}
		for t := from; day(t) <= day(now) && (s.end == "" || day(t) < s.end); t = t.AddDate(0, 0, 1) {
			if !matches(rule, start, last, t) {
				continue
			}
			for _, slot := range rule.Slots {
				due := slotTime(t, slot)
				_, e = tx.Exec(`insert into occurrence(id,schedule_id,original_day,slot,due_at,owner_at_plan,planned,assigned,snapshot,status)
 select ?,p.id,?,?,?,t.owner,p.next_person,case when exists(select 1 from absence where member_id=p.next_person and ? between from_day and through_day) then (select m.id from member m where m.id<>p.next_person and disabled=0 and not exists(select 1 from absence where member_id=m.id and ? between from_day and through_day)) else p.next_person end,json_object('minutes',t.minutes,'title',t.title,'load',t.load,'physical',t.physical,'room',t.room,'checklist',json(t.checklist),'binding',json(`+taskBindingSQL+`)),case when p.missed='review' and ?<? then 'review' else 'open' end
 from schedule p join task t on t.id=p.task_id where p.id=?`, token(), day(t), slot, due.UnixMilli(), day(t), day(t), day(t), day(now), s.id)
				if e != nil {
					return e
				}
				changed = true
			}
			if s.missed != "review" {
				break
			}
		}
	}
	recovered, err := flushGrowthDays(tx, now)
	if err != nil {
		return err
	}
	optionalRecovered, err := recoverOptionalEffects(tx, now)
	if err != nil {
		return err
	}
	n, err = refreshMilestones(tx, now)
	if err != nil {
		return err
	}
	if changed || recovered || optionalRecovered || n > 0 {
		if _, e = tx.Exec("update home set rev=rev+1"); e != nil {
			return e
		}
	}
	return tx.Commit()
}

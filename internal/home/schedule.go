package home

import (
	"database/sql"
	"encoding/json"
	"time"
)

// slotTime uses the first occurrence of a repeated minute. During a gap,
// use the earliest local minute at or after the requested time.
func slotTime(date time.Time, slot string) time.Time {
	if slot == "avond" {
		slot = "18:00"
	} else if slot == "dag" || slot == "ochtend" {
		slot = "08:00"
	}
	start := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, zone)
	clock, _ := time.Parse("15:04", slot)
	target := clock.Hour()*60 + clock.Minute()
	if start.AddDate(0, 0, 1).Sub(start) == 24*time.Hour {
		return start.Add(time.Duration(target) * time.Minute)
	}
	for t := start; ; t = t.Add(time.Minute) {
		if t.Hour()*60+t.Minute() >= target {
			return t
		}
	}
}
func validRule(r Rule) bool {
	if len(r.Slots) < 1 || len(r.Slots) > 4 {
		return false
	}
	prev := ""
	for _, slot := range r.Slots {
		if _, err := time.Parse("15:04", slot); err != nil || len(slot) != 5 || slot <= prev {
			return false
		}
		prev = slot
	}
	switch r.Kind {
	case "daily":
		return true
	case "weekly":
		if len(r.Weekdays) == 0 {
			return false
		}
		last := 0
		for _, n := range r.Weekdays {
			if n <= last || n > 7 {
				return false
			}
			last = n
		}
		return true
	case "monthly":
		return r.Day >= 1 && r.Day <= 31 && r.Months >= 1 && r.Months <= 12
	case "after_done":
		return r.Days >= 1 && r.Days <= 365 && len(r.Slots) == 1
	}
	return false
}
func reschedule(tx *sql.Tx, a Action, now time.Time) int {
	if a.Rule == nil || !validRule(*a.Rule) || a.Target == "T35" || a.Target == "T09" || a.Target == "T36" {
		return 400
	}
	if _, e := time.Parse(time.DateOnly, a.From); e != nil || a.From <= day(now) || a.From > day(now.In(zone).AddDate(1, 0, 0)) {
		return 400
	}
	var id, start, missed string
	e := tx.QueryRow(`select p.id,p.starts,p.missed from schedule p join task t on t.id=p.task_id where t.id=? and t.version=? and ends_exclusive is null`, a.Target, a.Version).Scan(&id, &start, &missed)
	if e == sql.ErrNoRows {
		return 409
	}
	if e != nil {
		return 503
	}
	raw, _ := json.Marshal(a.Rule)
	if start > day(now) {
		if _, e = tx.Exec("update schedule set ends_exclusive=? where task_id=? and ends_exclusive=?", a.From, a.Target, start); e != nil {
			return 503
		}
		_, e = tx.Exec("update schedule set starts=?,rule=? where id=?", a.From, string(raw), id)
	} else {
		if _, e = tx.Exec("update schedule set ends_exclusive=? where id=?", a.From, id); e != nil {
			return 503
		}
		_, e = tx.Exec("insert into schedule select ?,task_id,?,null,?,rotation,missed,next_person from schedule where id=?", token(), a.From, string(raw), id)
	}
	if e != nil {
		return 503
	}
	if _, e = tx.Exec("update task set version=version+1 where id=?", a.Target); e != nil {
		return 503
	}
	return 200
}

type forecastCloud struct {
	cloudEvent
	Maximum int
}

type ScheduleView struct {
	Task, Start, End string
	Rule             Rule
	Enabled          bool
	Preview          []string
	Clouds           map[string]forecastCloud `json:",omitempty"`
}

type reader interface {
	Query(string, ...any) (*sql.Rows, error)
	QueryRow(string, ...any) *sql.Row
}

func schedules(d reader, now time.Time) ([]ScheduleView, error) {
	today, _ := time.ParseInLocation(time.DateOnly, day(now), zone)
	rows, e := d.Query(`select p.task_id,p.starts,coalesce(p.ends_exclusive,''),p.rule,t.enabled,t.category,t.minutes,p.rotation,
 coalesce((select max(done_at) from completion c join occurrence o on o.id=c.occurrence_id where o.schedule_id=p.id and c.undone_at is null),0)
 from schedule p join task t on t.id=p.task_id where p.ends_exclusive is null or p.ends_exclusive>? order by p.starts`, day(now))
	if e != nil {
		return nil, e
	}
	defer rows.Close()
	result := []ScheduleView{}
	for rows.Next() {
		var v ScheduleView
		var raw, category, rotation string
		var estimate int
		var done int64
		if e = rows.Scan(&v.Task, &v.Start, &v.End, &raw, &v.Enabled, &category, &estimate, &rotation, &done); e != nil {
			return nil, e
		}
		if e = json.Unmarshal([]byte(raw), &v.Rule); e != nil {
			return nil, e
		}
		start, e := time.ParseInLocation(time.DateOnly, v.Start, zone)
		if e != nil {
			return nil, e
		}
		var last time.Time
		if done > 0 {
			last = time.UnixMilli(done).In(zone)
		}
		v.Preview = []string{}
		v.Clouds = make(map[string]forecastCloud)
		if len(v.Rule.Slots) == 0 {
			v.Rule.Slots = []string{"dag"}
		}
		for i, s := range v.Rule.Slots {
			switch s {
			case "dag", "ochtend":
				v.Rule.Slots[i] = "08:00"
			case "avond":
				v.Rule.Slots[i] = "18:00"
			}
		}
		for n := 1; n <= 7; n++ {
			date := today.AddDate(0, 0, n)
			if date.Before(start) || v.End != "" && day(date) >= v.End || !matches(v.Rule, start, last, date) {
				continue
			}
			if cloud := cloudFor(date, category, estimate, rotation); boosted(drops(estimate), cloud) > drops(estimate) {
				v.Clouds[day(date)] = forecastCloud{cloud, boosted(drops(estimate), cloud)}
			}
			for _, slot := range v.Rule.Slots {
				v.Preview = append(v.Preview, slotTime(date, slot).Format("2006-01-02 15:04"))
			}
			if v.Rule.Kind == "after_done" {
				break
			}
		}
		result = append(result, v)
	}
	return result, rows.Err()
}

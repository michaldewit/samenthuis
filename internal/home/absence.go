package home

import (
	"database/sql"
	"time"
)

// Replacing an interval issues a fresh ID. A concurrent editor holding the old
// ID cannot overwrite a newer decision. Elapsed days remain in the calendar.
func calendar(tx *sql.Tx, actor string, a Action, now time.Time) int {
	today := day(now)
	if a.Kind != "cancelAbsence" {
		from, e := time.Parse(time.DateOnly, a.From)
		through, err := time.Parse(time.DateOnly, a.Through)
		if e != nil || err != nil || through.Before(from) || a.Through < today {
			return 400
		}
	}
	var oldStart, oldEnd string
	if a.Kind != "absence" {
		e := tx.QueryRow("select from_day,through_day from absence where id=? and member_id=? and through_day>=?", a.Target, actor, today).Scan(&oldStart, &oldEnd)
		if e == sql.ErrNoRows {
			return 409
		}
		if e != nil {
			return 503
		}
	} else if actor != a.Target {
		return 403
	}
	if a.Kind != "cancelAbsence" {
		if a.From < today && a.From != oldStart {
			return 400
		}
		var overlap int
		if e := tx.QueryRow("select count(*) from absence where member_id=? and id<>? and from_day<=? and through_day>=?", actor, a.Target, a.Through, a.From).Scan(&overlap); e != nil {
			return 503
		}
		if overlap != 0 {
			return 409
		}
	}
	if oldEnd != "" {
		if _, e := tx.Exec("delete from absence where id=?", a.Target); e != nil {
			return 503
		}
		if oldStart < today && (a.Kind == "cancelAbsence" || a.From != oldStart) {
			if _, e := tx.Exec("insert into absence values(?,?,?,?)", token(), actor, oldStart, day(now.In(zone).AddDate(0, 0, -1))); e != nil {
				return 503
			}
		}
	}
	if a.Kind != "cancelAbsence" {
		if _, e := tx.Exec("insert into absence values(?,?,?,?)", token(), actor, a.From, a.Through); e != nil {
			return 503
		}
	}
	_, e := tx.Exec(`with assignments as materialized (
 select o.id,case when exists(select 1 from absence where member_id=o.planned and o.original_day between from_day and through_day)
 then (select m.id from member m where m.id<>o.planned and disabled=0 and not exists(select 1 from absence where member_id=m.id and o.original_day between from_day and through_day))
 else o.planned end as replacement from occurrence o where o.status='open' and o.original_day>=? and o.planned is not null
 and not exists(select 1 from activity where kind='take' and target=o.id))
 update occurrence set assigned=replacement,version=version+1 from assignments where assignments.id=occurrence.id and assigned is not replacement`, today)
	if e != nil {
		return 503
	}
	return 200
}

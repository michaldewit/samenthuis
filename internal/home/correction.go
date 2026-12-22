package home

import "database/sql"

// Correct the time record only. Never rewind the chain or credit a child twice.
func correct(tx *sql.Tx, actor string, a Action, now int64) int {
	if a.Minutes == nil || a.Other == nil || *a.Minutes < 0 || *a.Other < 0 || *a.Minutes > 1440 || *a.Other > 1440 {
		return 400
	}
	var old string
	e := tx.QueryRow(`select c.id from occurrence o join completion c on c.occurrence_id=o.id and c.undone_at is null
 where o.id=? and o.version=? and o.status='done' and o.chain is not null
 and exists(select 1 from occurrence child where child.parent_id=o.id and child.status!='cancelled')`, a.Target, a.Version).Scan(&old)
	if e == sql.ErrNoRows {
		return 409
	}
	if e != nil {
		return 503
	}
	var other string
	if tx.QueryRow("select id from member where id<>?", actor).Scan(&other) != nil {
		return 409
	}
	performer := actor
	if *a.Minutes == 0 && *a.Other > 0 {
		performer = other
	}
	if _, e = tx.Exec("update completion set undone_at=? where id=?", now, old); e != nil {
		return 503
	}
	id := token()
	if _, e = tx.Exec("insert into completion select ?,occurrence_id,?,?,done_at,?,null,previous_rotation from completion where id=?", id, actor, performer, now, old); e != nil {
		return 503
	}
	if _, e = tx.Exec("insert into effort values(?,?,?,0),(?,?,?,0)", id, actor, *a.Minutes, id, other, *a.Other); e != nil {
		return 503
	}
	if _, e = tx.Exec("update occurrence set version=version+1 where id=?", a.Target); e != nil {
		return 503
	}
	return 200
}

package home

import (
	"database/sql"
	"encoding/json"
	"time"
)

type Action struct {
	ID, Epoch, Kind, Target string
	Version                 int
}

func Apply(d *sql.DB, actor string, a Action) int {
	if a.ID == "" || a.Target == "" {
		return 400
	}
	tx, e := d.Begin()
	if e != nil {
		return 503
	}
	defer tx.Rollback()
	var epoch, prev string
	var code int
	if tx.QueryRow("select epoch from home").Scan(&epoch) != nil {
		return 503
	}
	if epoch != a.Epoch {
		return 409
	}
	b, _ := json.Marshal(a)
	key := digest(string(b))
	e = tx.QueryRow("select payload_hash,http_code from receipt where actor=? and action_id=?", actor, a.ID).Scan(&prev, &code)
	if e == nil {
		if prev != key {
			return 409
		}
		return code
	}
	if e != sql.ErrNoRows {
		return 503
	}
	now := time.Now().UnixMilli()
	code = change(tx, actor, a, now)
	if code >= 500 {
		return code
	}
	if code == 200 {
		if _, e = tx.Exec("update home set rev=rev+1"); e != nil {
			return 503
		}
		if _, e = tx.Exec("insert into activity select rev,?,?,?,?,'{}' from home", actor, a.Target, a.Kind, now); e != nil {
			return 503
		}
	}
	if _, e = tx.Exec("insert into receipt values(?,?,?,'{}',?,?)", actor, a.ID, key, code, now); e != nil {
		return 503
	}
	if tx.Commit() != nil {
		return 503
	}
	return code
}
func change(tx *sql.Tx, actor string, a Action, now int64) int {
	if a.Kind != "done" {
		return 400
	}
	var mins int
	e := tx.QueryRow("update occurrence set status='done',version=version+1 where id=? and version=? and status='open' returning json_extract(snapshot,'$.minutes')", a.Target, a.Version).Scan(&mins)
	if e == sql.ErrNoRows {
		return 409
	}
	if e != nil {
		return 503
	}
	id := token()
	if _, e = tx.Exec("insert into completion values(?,?,?,?,?,?,null,null)", id, a.Target, actor, actor, now, now); e != nil {
		return 503
	}
	if _, e = tx.Exec("insert into effort values(?,?,?,1)", id, actor, mins); e != nil {
		return 503
	}
	return 200
}

package home

import (
	"database/sql"
	"encoding/json"
	"strings"
	"time"
)

type Action struct {
	ID, Epoch, Kind, Target, Quantity string
	Version                           int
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
	if a.Kind == "add" {
		label := strings.Join(strings.Fields(a.Target), " ")
		if label == "" || len(label) > 128 || len(a.Quantity) > 64 {
			return 400
		}
		key := strings.ToLower(label)
		var qty string
		e := tx.QueryRow("select quantity from grocery where normalized=? and state='open'", key).Scan(&qty)
		if e == nil {
			if qty == a.Quantity {
				return 200
			}
			return 409
		}
		if e != sql.ErrNoRows {
			return 503
		}
		if _, e = tx.Exec("insert into grocery values(?,?,?,?,'open',1,?,?)", token(), label, key, a.Quantity, actor, now); e != nil {
			return 503
		}
		return 200
	}
	if a.Kind != "done" {
		var result sql.Result
		var e error
		switch a.Kind {
		case "buy":
			result, e = tx.Exec("update grocery set state='bought',version=version+1,changed_by=?,changed_at=? where id=? and version=? and state='open'", actor, now, a.Target, a.Version)
		case "take":
			result, e = tx.Exec("update occurrence set assigned=?,version=version+1 where id=? and version=? and status='open'", actor, a.Target, a.Version)
		case "skip":
			result, e = tx.Exec("update occurrence set status='skipped',version=version+1 where id=? and version=? and status='open'", a.Target, a.Version)
		case "later":
			result, e = tx.Exec("update occurrence set due_at=?,version=version+1 where id=? and version=? and status='open'", time.UnixMilli(now).In(zone).AddDate(0, 0, 1).UnixMilli(), a.Target, a.Version)
		case "undo":
			result, e = tx.Exec("update occurrence set status='open',version=version+1 where id=? and version=? and status in ('done','skipped') and not exists(select 1 from occurrence n where n.schedule_id=occurrence.schedule_id and n.original_day>occurrence.original_day)", a.Target, a.Version)
			if e == nil {
				if n, _ := result.RowsAffected(); n == 1 {
					if _, e = tx.Exec("update schedule set next_person=(select previous_rotation from completion where occurrence_id=? and undone_at is null) where id=(select schedule_id from occurrence where id=?) and exists(select 1 from completion where occurrence_id=? and undone_at is null)", a.Target, a.Target, a.Target); e != nil {
						return 503
					}
					if _, e = tx.Exec("update completion set undone_at=? where occurrence_id=? and undone_at is null", now, a.Target); e != nil {
						return 503
					}
				}
			}
		default:
			return 400
		}
		if e != nil {
			return 503
		}
		if n, _ := result.RowsAffected(); n != 1 {
			return 409
		}
		return 200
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
	if _, e = tx.Exec("insert into completion values(?,?,?,?,?,?,null,(select next_person from schedule where id=(select schedule_id from occurrence where id=?)))", id, a.Target, actor, actor, now, now, a.Target); e != nil {
		return 503
	}
	if _, e = tx.Exec("insert into effort values(?,?,?,1)", id, actor, mins); e != nil {
		return 503
	}
	if _, e = tx.Exec("update schedule set next_person=(select id from member where id<>?) where rotation='alternate' and id=(select schedule_id from occurrence where id=?)", actor, a.Target); e != nil {
		return 503
	}
	return 200
}

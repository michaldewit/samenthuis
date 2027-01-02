package home

import (
	"database/sql"
	"github.com/michaldewit/samenthuis/data"
	"time"
)

func catalog(tx *sql.Tx) error {
	_, e := tx.Exec(`insert or ignore into task(id,title,category,checklist,owner,minutes,load,enabled,version)
 select value->>'id',value->>'title',value->>'category',value->'checklist',case when value->>'rotation'='fixed' then member.id end,value->>'minutes',value->>'load',value->>'trial',1 from json_each(?,'$.tasks'),member where seat=1`, data.Catalog)
	if e != nil {
		return e
	}
	_, e = tx.Exec(`insert or ignore into schedule
 select value->>'id',value->>'id',?,null,value->'rule',value->>'rotation',value->>'missed',case when value->>'rotation'!='anyone' then member.id end from json_each(?,'$.tasks'),member where seat=1`, day(time.Now()), data.Catalog)
	return e
}
func extra(tx *sql.Tx, task string, parent any, chain string) int {
	return extraAt(tx, task, parent, chain, time.Now())
}
func extraAt(tx *sql.Tx, task string, parent any, chain string, now time.Time) int {
	id := token()
	res, e := tx.Exec(`insert into occurrence(id,schedule_id,original_day,slot,due_at,chain,parent_id,snapshot,planned,assigned,owner_at_plan)
 select ?,id,?,?,?, ?,?,json_object('minutes',minutes,'load',load,'physical',physical,'room',room,'title',title,'checklist',json(checklist),'binding',json(`+taskBindingSQL+`)),owner,owner,owner from task t where id=? and enabled=1`, id, day(now), id, now.UnixMilli(), chain, parent, task)
	if e != nil {
		return 503
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}
func follow(tx *sql.Tx, id string) int {
	var child, chain string
	e := tx.QueryRow(`select t.id,o.chain from occurrence o join schedule p on json_extract(p.rule,'$.after')=o.schedule_id join task t on t.id=p.task_id where o.id=?`, id).Scan(&child, &chain)
	if e == sql.ErrNoRows {
		return 200
	}
	if e != nil {
		return 503
	}
	if extra(tx, child, id, chain) != 200 {
		return 503
	}
	return 200
}
func balance(d reader, now time.Time) (string, error) {
	t := now.In(zone)
	start := time.Date(t.Year(), t.Month(), t.Day()-(int(t.Weekday())+6)%7, 0, 0, 0, 0, zone)
	end := start.AddDate(0, 0, 7)
	var result string
	e := d.QueryRow(`with week as (select * from occurrence where original_day>=? and original_day<? and status!='cancelled')
 select json_group_array(json_object('name',name,
 'planned',coalesce((select sum(snapshot->>'minutes') from week where planned=m.id),0),
 'assigned',coalesce((select sum(snapshot->>'minutes') from week where assigned=m.id),0),
 'actual',coalesce((select sum(minutes) from effort join completion on completion.id=completion_id where person=m.id and undone_at is null and done_at>=? and done_at<?),0))) from member m`, day(start), day(end), start.UnixMilli(), end.UnixMilli()).Scan(&result)
	return result, e
}

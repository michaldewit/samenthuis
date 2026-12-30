package home

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/michaldewit/samenthuis/data"
)

const taskProjection = `with room_mapping(template,room) as materialized (
 select template.value,room.value->>'id' from json_each(?,'$.rooms') room
 join json_each(room.value,'$.templates') template
 )
 select json_object('id',o.id,'template',t.id,'binding',json(o.snapshot->'binding'),'roomIds',json(case when o.snapshot->>'binding' is not null then (select json_group_array(r.legacy_key) filter(where r.legacy_key is not null) from household_room r where r.id=o.snapshot->'binding'->>'roomId' and r.archived=0) when o.snapshot->>'room' is null then (select json_group_array(room) from room_mapping where template=t.id) when o.snapshot->>'room'='' then '[]' else json_array(o.snapshot->>'room') end),'confirmedAt',case when c.id is null or o.chain is null then c.received_at else (select min(original.received_at) from completion original where original.occurrence_id=o.id and original.done_at=c.done_at) end,'available',coalesce(o.assigned=?,o.planned is null),'day',o.original_day,'review',o.status='review',
 'child',json((select json_object('title',child.snapshot->>'title','status',child.status) from occurrence child where child.parent_id=o.id and child.status!='cancelled')),
 'records',json((select json_group_array(json_object('name',person.name,'actor',person.id,'minutes',e.minutes,'old',h.undone_at is not null,'at',h.received_at)) from completion h join effort e on e.completion_id=h.id join member person on person.id=e.person where h.occurrence_id=o.id and o.chain is not null)),'slot',o.slot,'due',o.due_at,'care',t.category='Katten','physical',coalesce(o.snapshot->>'physical','onbekend'),'load',coalesce(o.snapshot->>'load',t.load),'title',coalesce(o.snapshot->>'title',t.title),'steps',json(coalesce(o.snapshot->'checklist',t.checklist)),'status',o.status,'version',o.version,'who',case when o.assigned is null and o.planned is not null then 'Geen vervanger' else m.name end,'minutes',json_extract(o.snapshot,'$.minutes')`
const growthFields = `, 'earnedBoost',(select nullif(g.boost,'') from growth_source g where g.completion_id=c.id),'dropsEarned',(select units from growth_credit where rule=1 and source=o.id and seat=? and seat>0 and c.id is not null)`
const taskTables = `) as item from occurrence o join schedule p on o.schedule_id=p.id join task t on t.id=p.task_id left join completion c on c.occurrence_id=o.id and undone_at is null left join member m on m.id=coalesce(c.performer,o.assigned)`

func readTaskRows(tx *sql.Tx, actor string, seat int, growth bool, filter string, filterArgs []any) *sql.Row {
	query := "select json_group_array(json(item)) from (" + taskProjection
	args := []any{data.Rooms, actor}
	if growth {
		query += growthFields
		args = append(args, seat)
	}
	return tx.QueryRow(query+taskTables+filter+")", append(args, filterArgs...)...)
}

const historyPageSize = 50

type historyCursor struct {
	Day string `json:"day"`
	ID  string `json:"id"`
}

func taskHistory(d *sql.DB) func(http.ResponseWriter, *http.Request, Session, string) {
	return func(w http.ResponseWriter, r *http.Request, s Session, _ string) {
		q := r.URL.Query()
		before, beforeID := q.Get("before"), q.Get("id")
		expected, revErr := strconv.Atoi(q.Get("rev"))
		if _, err := time.ParseInLocation(time.DateOnly, before, zone); err != nil || revErr != nil || len(beforeID) > 200 {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		tx, err := d.BeginTx(r.Context(), &sql.TxOptions{ReadOnly: true})
		if err != nil {
			w.WriteHeader(503)
			return
		}
		defer tx.Rollback()
		if err := tx.QueryRow("select epoch,rev from home").Scan(&s.Epoch, &s.Rev); err != nil {
			w.WriteHeader(503)
			return
		}
		if q.Get("epoch") != s.Epoch || expected != s.Rev {
			w.WriteHeader(http.StatusConflict)
			return
		}
		var raw []byte
		const filter = " where o.status not in ('open','review') and (o.original_day<? or (o.original_day=? and o.id<?)) order by o.original_day desc,o.id desc limit ?"
		if err := readTaskRows(tx, s.Actor, 0, false, filter, []any{before, before, beforeID, historyPageSize + 1}).Scan(&raw); err != nil {
			w.WriteHeader(503)
			return
		}
		var tasks []json.RawMessage
		if err := json.Unmarshal(raw, &tasks); err != nil {
			w.WriteHeader(503)
			return
		}
		var next *historyCursor
		if len(tasks) > historyPageSize {
			tasks = tasks[:historyPageSize]
			next = &historyCursor{}
			if err := json.Unmarshal(tasks[len(tasks)-1], next); err != nil {
				w.WriteHeader(503)
				return
			}
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "private, no-store")
		json.NewEncoder(w).Encode(struct {
			Actor string            `json:"actor"`
			Tasks []json.RawMessage `json:"tasks"`
			Next  *historyCursor    `json:"next"`
		}{s.Actor, tasks, next})
	}
}

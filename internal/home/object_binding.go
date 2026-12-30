package home

import (
	"database/sql"
	"strings"
	"unicode/utf8"

	"github.com/michaldewit/samenthuis/data"
)

type objectBinding struct {
	ObjectID string `json:"objectId,omitempty"`
	RoomID   string `json:"roomId"`
	Kind     string `json:"kind"`
	Label    string `json:"label,omitempty"`
}

const taskBindingSQL = `(select json_object('roomId',b.room_id,'objectId',b.object_id,'kind',coalesce(o.kind,''),'label',coalesce(o.label,''))
	from task_object_binding b left join household_object o on o.id=b.object_id
	where b.task_id=t.id)`

func bindTaskObject(tx *sql.Tx, a Action) int {
	if a.Binding == nil {
		return 400
	}
	b := *a.Binding
	b.Label = strings.TrimSpace(b.Label)
	if b.ObjectID != "" || b.RoomID == "" && (b.Kind != "" || b.Label != "") ||
		b.Kind == "custom" && (b.Label == "" || utf8.RuneCountInString(b.Label) > 80) ||
		b.Kind != "custom" && b.Label != "" {
		return 400
	}
	if b.RoomID != "" {
		var kind string
		err := tx.QueryRow("select kind from household_room where id=? and archived=0", b.RoomID).Scan(&kind)
		if err == sql.ErrNoRows {
			return 409
		}
		if err != nil {
			return 503
		}
		if b.Kind != "" && b.Kind != "custom" {
			var compatible bool
			err := tx.QueryRow(`select exists(select 1 from json_each(?,'$.objects') o, json_each(o.value,'$.rooms') r
				where o.value->>'id'=? and r.value=?)`, data.TaskObjects, b.Kind, kind).Scan(&compatible)
			if err != nil {
				return 503
			}
			if !compatible {
				return 400
			}
		}
	}
	res, err := tx.Exec("update task set version=version+1 where id=? and version=?", a.Target, a.Version)
	if err != nil {
		return 503
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return 409
	}
	if b.RoomID == "" {
		_, err = tx.Exec("delete from task_object_binding where task_id=?", a.Target)
	} else {
		var objectID any
		if b.Kind != "" {
			if _, err = tx.Exec("insert or ignore into household_object values(?,?,?,?)", token(), b.RoomID, b.Kind, b.Label); err != nil {
				return 503
			}
			var id string
			if err = tx.QueryRow("select id from household_object where room_id=? and kind=? and label=?", b.RoomID, b.Kind, b.Label).Scan(&id); err != nil {
				return 503
			}
			objectID = id
		}
		_, err = tx.Exec(`insert into task_object_binding values(?,?,?) on conflict(task_id) do update
			set room_id=excluded.room_id,object_id=excluded.object_id`, a.Target, b.RoomID, objectID)
	}
	if err != nil {
		return 503
	}
	return 200
}

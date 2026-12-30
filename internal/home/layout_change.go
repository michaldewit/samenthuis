package home

import (
	"database/sql"
	"encoding/json"
	"strconv"

	"github.com/michaldewit/samenthuis/data"
)

type layoutView struct {
	Dwelling string         `json:"dwelling"`
	Levels   int            `json:"levels"`
	Revision int            `json:"revision"`
	Rooms    []physicalRoom `json:"rooms"`
}

type layoutChange struct {
	Dwelling       string         `json:"dwelling"`
	Levels         int            `json:"levels"`
	Counts         map[string]int `json:"counts"`
	ConfirmArchive bool           `json:"confirmArchive"`
}

func householdLayout(d reader) (*layoutView, error) {
	var view layoutView
	if err := d.QueryRow("select dwelling,levels,revision from household_layout where id=1").Scan(&view.Dwelling, &view.Levels, &view.Revision); err != nil {
		return nil, err
	}
	rooms, err := readPhysicalRooms(d)
	if err != nil {
		return nil, err
	}
	view.Rooms = rooms
	return &view, nil
}

func (v *layoutView) activeRooms() []physicalRoom {
	active := []physicalRoom{}
	for _, room := range v.Rooms {
		if !room.Archived {
			active = append(active, room)
		}
	}
	return active
}

func floorID(level int) string {
	switch level {
	case -1:
		return "buiten"
	case 0:
		return "begane-grond"
	case 1:
		return "verdieping"
	default:
		return "verdieping-" + strconv.Itoa(level)
	}
}

func defaultRoomLevel(kind string, levels int) int {
	if kind == "tuin" {
		return -1
	}
	if kind == "slaapkamer" || kind == "balkon" {
		return min(1, levels-1)
	}
	return 0
}

func allowedDwelling(kind string, levels int) bool {
	switch kind {
	case "studio", "bungalow":
		return levels == 1
	case "appartement-klein", "appartement-gezin", "woonboerderij":
		return levels <= 2
	case "rij-compact", "rij-gezin", "hoekwoning", "twee-onder-een-kap", "vrijstaand":
		return levels <= 3
	default:
		return false
	}
}

func changeLayout(tx *sql.Tx, a Action) int {
	view, err := householdLayout(tx)
	if err != nil {
		return 503
	}
	if view.Revision != a.Version {
		return 409
	}
	var status int
	if a.Kind == "layoutRestore" {
		status = restoreLayoutRoom(tx, view, a.Target)
	} else {
		status = resizeLayout(tx, view, a)
	}
	if status != 200 {
		return status
	}
	if _, err := tx.Exec("update household_layout set revision=revision+1 where id=1; update house_state set version=version+1"); err != nil {
		return 503
	}
	return 200
}

func restoreLayoutRoom(tx *sql.Tx, view *layoutView, id string) int {
	if len(view.activeRooms()) >= 24 {
		return 409
	}
	for _, room := range view.Rooms {
		if room.ID == id && room.Archived {
			active := 0
			for _, other := range view.Rooms {
				if !other.Archived && other.Kind == room.Kind {
					active++
				}
			}
			if active >= 6 {
				return 409
			}
			level := min(view.Levels-1, room.Level)
			if _, err := tx.Exec("update household_room set archived=0,floor_id=? where id=?", floorID(level), id); err != nil {
				return 503
			}
			return 200
		}
	}
	return 409
}

func resizeLayout(tx *sql.Tx, view *layoutView, a Action) int {
	next := a.Layout
	if a.Target != "home" || next == nil || next.Levels < 1 || !allowedDwelling(next.Dwelling, next.Levels) {
		return 400
	}
	var catalogue struct{ Rooms []struct{ ID, Label string } }
	if err := json.Unmarshal([]byte(data.Rooms), &catalogue); err != nil {
		return 503
	}
	total, known := 0, 0
	var archive []string
	keep := map[string]int{}
	active := view.activeRooms()
	for _, kind := range catalogue.Rooms {
		count, ok := next.Counts[kind.ID]
		if ok {
			known++
		}
		if count < 0 || count > 6 {
			return 400
		}
		total += count
		for _, room := range active {
			if room.Kind != kind.ID {
				continue
			}
			if keep[kind.ID] < count {
				keep[kind.ID]++
			} else {
				archive = append(archive, room.ID)
			}
		}
	}
	if known != len(next.Counts) || total < 1 || total > 24 {
		return 400
	}
	if len(archive) > 0 && !next.ConfirmArchive {
		return 409
	}
	for level := range next.Levels {
		if _, err := tx.Exec("insert or ignore into household_floor values(?,1,?)", floorID(level), level); err != nil {
			return 503
		}
	}
	for _, id := range archive {
		if _, err := tx.Exec("update household_room set archived=1 where id=?", id); err != nil {
			return 503
		}
	}
	if _, err := tx.Exec(`update household_room set floor_id=? where archived=0 and floor_id in
		(select id from household_floor where level>=?)`, floorID(next.Levels-1), next.Levels); err != nil {
		return 503
	}
	for index, kind := range catalogue.Rooms {
		for n := keep[kind.ID]; n < next.Counts[kind.ID]; n++ {
			name := kind.Label
			if n > 0 {
				name += " " + strconv.Itoa(n+1)
			}
			if _, err := tx.Exec(`insert into household_room(id,floor_id,kind,name,position) values(?,?,?,?,?)`,
				token(), floorID(defaultRoomLevel(kind.ID, next.Levels)), kind.ID, name, index*8+n); err != nil {
				return 503
			}
		}
	}
	if _, err := tx.Exec("update household_layout set dwelling=?,levels=? where id=1", next.Dwelling, next.Levels); err != nil {
		return 503
	}
	return 200
}

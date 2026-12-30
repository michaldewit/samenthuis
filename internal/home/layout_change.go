package home

import (
	"database/sql"
	"encoding/json"
	"slices"
	"strconv"
	"strings"
	"unicode/utf8"

	"github.com/michaldewit/samenthuis/data"
)

type layoutView struct {
	Dwelling string            `json:"dwelling"`
	Levels   int               `json:"levels"`
	Revision int               `json:"revision"`
	Rooms    []physicalRoom    `json:"rooms"`
	Skins    map[string]string `json:"skins"`
}

type roomEdit struct {
	Name     string `json:"name"`
	Level    int    `json:"level"`
	Position int    `json:"position"`
}

type layoutChange struct {
	Dwelling       string         `json:"dwelling"`
	Skin           string         `json:"skin,omitempty"`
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
	view.Skins = map[string]string{}
	stored, err := d.Query("select dwelling,skin from layout_skin")
	if err != nil {
		return nil, err
	}
	defer stored.Close()
	for stored.Next() {
		var dwelling, skin string
		if err := stored.Scan(&dwelling, &skin); err != nil {
			return nil, err
		}
		view.Skins[dwelling] = skin
	}
	if err := stored.Err(); err != nil {
		return nil, err
	}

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
	if kind == "tuin" || kind == "terras" {
		return -1
	}
	if kind == "zolder" {
		return levels - 1
	}
	if kind == "slaapkamer" || kind == "kinderkamer" || kind == "balkon" {
		return min(1, levels-1)
	}
	return 0
}

type dwellingForm struct {
	ID     string
	Levels int
	Styles []string
}

func readDwellingForms() map[string]dwellingForm {
	var catalogue struct {
		Version   int
		Dwellings []dwellingForm
	}
	if err := json.Unmarshal([]byte(data.DwellingArt), &catalogue); err != nil || catalogue.Version != 1 {
		panic("ongeldige woningcatalogus")
	}
	result := make(map[string]dwellingForm, len(catalogue.Dwellings))
	for _, form := range catalogue.Dwellings {
		if form.ID == "" || len(form.Styles) == 0 || result[form.ID].ID != "" || form.Levels < 1 || form.Levels > 3 {
			panic("ongeldige woningvorm")
		}
		result[form.ID] = form
	}
	return result
}

var dwellingForms = readDwellingForms()

func changeLayout(tx *sql.Tx, a Action) int {
	view, err := householdLayout(tx)
	if err != nil {
		return 503
	}
	if view.Revision != a.Version {
		return 409
	}
	var status int
	switch a.Kind {
	case "layoutRestore":
		status = restoreLayoutRoom(tx, view, a.Target)
	case "layoutRoomEdit":
		status = editLayoutRoom(tx, view, a)
	default:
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
	if a.Target != "home" || next == nil {
		return 400
	}
	form := dwellingForms[next.Dwelling]
	if next.Levels < 1 || next.Levels > form.Levels || (next.Skin != "" && !slices.Contains(form.Styles, next.Skin)) {
		return 400
	}
	var catalogue struct{ RoomTypes []struct{ ID, Label string } }
	if err := json.Unmarshal([]byte(data.TaskObjects), &catalogue); err != nil {
		return 503
	}
	total, known := 0, 0
	var archive []string
	keep := map[string]int{}
	active := view.activeRooms()
	for _, kind := range catalogue.RoomTypes {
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
	for index, kind := range catalogue.RoomTypes {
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
	if next.Skin != "" {
		if _, err := tx.Exec(`insert into layout_skin values(?,?) on conflict(dwelling) do update set skin=excluded.skin`, next.Dwelling, next.Skin); err != nil {
			return 503
		}
	}
	if _, err := tx.Exec("update household_layout set dwelling=?,levels=? where id=1", next.Dwelling, next.Levels); err != nil {
		return 503
	}
	return 200
}

func editLayoutRoom(tx *sql.Tx, view *layoutView, a Action) int {
	edit := a.RoomEdit
	if edit == nil || edit.Level < -1 || edit.Level >= view.Levels || edit.Position < 0 || edit.Position > 255 {
		return 400
	}
	name := strings.TrimSpace(edit.Name)
	if name == "" || utf8.RuneCountInString(name) > 80 {
		return 400
	}
	changed, err := tx.Exec("update household_room set name=?,floor_id=?,position=? where id=? and archived=0",
		name, floorID(edit.Level), edit.Position, a.Target)
	if err != nil {
		return 503
	}
	if n, _ := changed.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

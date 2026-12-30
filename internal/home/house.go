package home

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/michaldewit/samenthuis/data"
)

type Slot struct {
	ID, Room, Label string
	Gate            int
	Floor           bool
}

type physicalPlaceKind struct {
	ID, Label string
	Kinds     []string
	Floor     bool
}

var slots, physicalPlaces = readRoomSlots()

func readRoomSlots() ([]Slot, []physicalPlaceKind) {
	var catalogue struct {
		Version        int
		Rooms          []struct{ Label string }
		Slots          []Slot
		PhysicalPlaces []physicalPlaceKind
	}
	if err := json.Unmarshal([]byte(data.Rooms), &catalogue); err != nil || catalogue.Version != 1 {
		panic("ongeldige ruimtecatalogus")
	}
	rooms, ids := map[string]bool{}, map[string]bool{}
	for _, room := range catalogue.Rooms {
		rooms[room.Label] = true
	}
	for _, slot := range catalogue.Slots {
		if slot.ID == "" || ids[slot.ID] || !rooms[slot.Room] || slot.Label == "" || slot.Gate < 0 {
			panic("ongeldige plek in ruimtecatalogus")
		}
		ids[slot.ID] = true
	}
	for _, place := range catalogue.PhysicalPlaces {
		if place.ID == "" || strings.Contains(place.ID, ":") || ids[place.ID] || place.Label == "" || len(place.Kinds) == 0 {
			panic("ongeldige fysieke plek in ruimtecatalogus")
		}
		ids[place.ID] = true
	}
	return catalogue.Slots, catalogue.PhysicalPlaces
}

type HouseObject struct {
	ID, Name, Kind, Model, Slot string
	ArchivedSlot                string `json:",omitempty"`
	Seat                        int
	FloorFurniture              bool
}
type House struct {
	Facade                                   string
	FacadeVersion                            int
	Version, Mature                          int
	Everyday, FirstContribution, Anniversary bool
	Season, Undo                             string
	Slots                                    []Slot
	Objects                                  []HouseObject
	Chapters                                 []Chapter
}

func season(t time.Time) string {
	switch t.In(zone).Month() {
	case time.March, time.April, time.May:
		return "lente"
	case time.June, time.July, time.August:
		return "zomer"
	case time.September, time.October, time.November:
		return "herfst"
	default:
		return "winter"
	}
}
func readHouse(d reader, seat int, actor string, now time.Time) (*House, error) {
	h := &House{Slots: slots, Objects: []HouseObject{}, Season: season(now)}
	var since int64
	err := d.QueryRow(`select facade,facade_version,version,everyday,(select count(*) from cutting)+(select count(*) from week_cutting),
 exists(select 1 from growth_source),(select since from collection_clock),coalesce((select id from house_move m where m.revision=house_state.version and actor=? and not reversed),'')
 from house_state`, actor).Scan(&h.Facade, &h.FacadeVersion, &h.Version, &h.Everyday, &h.Mature, &h.FirstContribution, &since, &h.Undo)
	if err != nil {
		return nil, err
	}
	h.Chapters, err = worldProgress(d, h.Mature)
	if err != nil {
		return nil, err
	}
	anniversary := time.UnixMilli(since).In(zone).AddDate(1, 0, 0)
	h.Anniversary = !now.Before(anniversary) && now.In(zone).Month() == anniversary.Month() && now.In(zone).Day() == anniversary.Day()
	rows, err := d.Query(`select i.id,i.name,i.kind,i.model,i.seat,coalesce(p.slot,''),coalesce(r.archived,0)
 from (select s.id,case when s.source='starter' then g.name else s.name end as name,
 'plant' as kind,s.species as model,s.seat from specimen s join plant g using(seat) where not s.archived
 union all select d.id,coalesce((select title from garden_project p where 'project-'||p.id=d.item),''),'decor',d.item,d.seat from decoration d) i left join house_placement p on p.item=i.id
 left join household_room r on r.id=case when substr(p.slot,1,2)='v:' then
   case instr(substr(p.slot,3),':') when 0 then substr(p.slot,3)
    else substr(p.slot,3,instr(substr(p.slot,3),':')-1) end end
 where i.kind='plant' or i.seat in (0,?) or p.slot is not null order by i.kind desc,i.id`, seat)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var o HouseObject
		var archived bool
		if err = rows.Scan(&o.ID, &o.Name, &o.Kind, &o.Model, &o.Seat, &o.Slot, &archived); err != nil {
			return nil, err
		}
		if o.Name == "" {
			if o.Kind == "plant" {
				for _, plant := range species {
					if plant.ID == o.Model {
						o.Name = plant.Name
						break
					}
				}
			} else {
				o.Name = decorNames[o.Model]
			}
		}
		if archived {
			o.ArchivedSlot, o.Slot = o.Slot, ""
		}
		o.FloorFurniture = o.Kind == "decor" && slices.Contains(gardenCatalogue.FloorFurniture, o.Model)
		h.Objects = append(h.Objects, o)
	}
	return h, rows.Err()
}
func displayPlant(tx *sql.Tx, actor string, a Action, now int64) int {
	var seat, version int
	if tx.QueryRow(`select m.seat,h.version from member m cross join house_state h join specimen p on p.seat=m.seat
 join plant g on g.seat=p.seat where m.id=? and p.id=? and (case when p.source='starter' then g.version else p.version end)=?`, actor, a.Target, a.Version).Scan(&seat, &version) != nil {
		return 409
	}
	a.Kind = "homeMove"
	a.Version = version
	a.Title = fmt.Sprintf("raam-%d", seat)
	return changeHouse(tx, actor, a, now)
}

// Validate the destination of each moved object, including the other side of a swap.
func furnitureFits(tx *sql.Tx, item string, destination sql.NullString) (bool, error) {
	if !destination.Valid || item == "" {
		return true, nil
	}
	var model string
	err := tx.QueryRow("select item from decoration where id=?", item).Scan(&model)
	if err == sql.ErrNoRows {
		return true, nil
	}
	if err != nil {
		return false, err
	}
	if !slices.Contains(gardenCatalogue.FloorFurniture, model) {
		return true, nil
	}
	if strings.HasPrefix(destination.String, "v:") {
		floor, _, err := physicalPlaceAt(tx, destination.String, true)
		return floor, err
	}
	for _, slot := range slots {
		if slot.ID == destination.String {
			return slot.Floor, nil
		}
	}
	for _, chapter := range worldChapters {
		for _, slot := range chapter.Slots {
			if slot.ID == destination.String {
				return slot.Floor, nil
			}
		}
	}
	return false, nil
}

func changeHouse(tx *sql.Tx, actor string, a Action, now int64) int {
	var seat, version, mature int
	if tx.QueryRow("select m.seat,h.version,(select count(*) from cutting)+(select count(*) from week_cutting) from member m cross join house_state h where m.id=?", actor).Scan(&seat, &version, &mature) != nil {
		return 503
	}
	if version != a.Version {
		return 409
	}
	if a.Kind == "homeLook" {
		if a.Target != "home" {
			return 400
		}
		if _, err := tx.Exec("update house_state set everyday=?,version=version+1", a.Enabled); err != nil {
			return 503
		}
		return 200
	}
	var item, displaced string
	var old, destination sql.NullString
	if a.Kind == "homeUndo" {
		if tx.QueryRow("select item,coalesce(displaced,''),before_slot,after_slot from house_move where id=? and actor=? and revision=? and not reversed", a.Target, actor, version).Scan(&item, &displaced, &old, &destination) != nil {
			return 409
		}
		old, destination = destination, old
		if _, err := tx.Exec("update house_move set reversed=1 where id=?", a.Target); err != nil {
			return 503
		}
	} else {
		item = a.Target
		var owner int
		if tx.QueryRow("select seat from specimen where id=? and not archived union all select seat from decoration where id=?", item, item).Scan(&owner) != nil {
			return 409
		}
		if owner != 0 && owner != seat {
			return 403
		}
		if a.Title != "opslag" {
			if _, physical := strings.CutPrefix(a.Title, "v:"); physical {
				_, valid, err := physicalPlaceAt(tx, a.Title, false)
				if err != nil {
					return 503
				}
				if !valid {
					return 409
				}
			} else {
				pos := slices.IndexFunc(slots, func(s Slot) bool { return s.ID == a.Title })
				if pos >= 0 {
					if slots[pos].Gate > mature {
						return 409
					}
				} else {
					chapters, err := worldProgress(tx, mature)
					if err != nil {
						return 503
					}
					if _, allowed := chapterSlot(chapters, a.Title); !allowed {
						return 409
					}
				}
			}
			destination = sql.NullString{String: a.Title, Valid: true}
		}
		if err := tx.QueryRow("select slot from house_placement where item=?", item).Scan(&old); err != nil && err != sql.ErrNoRows {
			return 503
		}
		if destination == old {
			return 409
		}
		if destination.Valid {
			if err := tx.QueryRow("select item from house_placement where slot=?", destination.String).Scan(&displaced); err != nil && err != sql.ErrNoRows {
				return 503
			}
		}
		if displaced != "" && old.Valid && strings.HasPrefix(old.String, "v:") {
			roomID, _, _ := strings.Cut(strings.TrimPrefix(old.String, "v:"), ":")
			var archived bool
			if err := tx.QueryRow("select coalesce((select archived from household_room where id=?),0)", roomID).Scan(&archived); err != nil {
				return 503
			}
			if archived {
				return 409
			}
		}
		fits, err := furnitureFits(tx, item, destination)
		if err != nil {
			return 503
		}
		if !fits {
			return 409
		}
		fits, err = furnitureFits(tx, displaced, old)
		if err != nil {
			return 503
		}
		if !fits {
			return 409
		}
		if _, err := tx.Exec("insert into house_move values(?,?,?,?,?,?,?,0)", a.ID, actor, version+1, item, old, destination, displaced); err != nil {
			return 503
		}
	}
	if _, err := tx.Exec("delete from house_placement where item in (?,?)", item, displaced); err != nil {
		return 503
	}
	if destination.Valid {
		if _, err := tx.Exec("insert into house_placement values(?,?)", item, destination.String); err != nil {
			return 503
		}
	}
	if old.Valid && displaced != "" {
		if _, err := tx.Exec("insert into house_placement values(?,?)", displaced, old.String); err != nil {
			return 503
		}
	}
	if _, err := tx.Exec("update house_state set version=version+1"); err != nil {
		return 503
	}
	return 200
}

// Existing window keys end at the room ID. Named anchors are additional
// places within that same room instance, never within its type or artwork.
func physicalPlaceAt(d reader, slot string, includeArchived bool) (floor, valid bool, err error) {
	roomID, name, named := strings.Cut(strings.TrimPrefix(slot, "v:"), ":")
	var kind string
	err = d.QueryRow("select kind from household_room where id=? and (not archived or ?)", roomID, includeArchived).Scan(&kind)
	if err == sql.ErrNoRows {
		return false, false, nil
	}
	if err != nil {
		return false, false, err
	}
	if !named {
		return false, roomHasWindow(kind), nil
	}
	for _, place := range physicalPlaces {
		if place.ID == name && slices.Contains(place.Kinds, kind) {
			return place.Floor, true, nil
		}
	}
	return false, false, nil
}

func roomHasWindow(kind string) bool {
	switch kind {
	case "keuken", "woonkamer", "slaapkamer", "kinderkamer", "badkamer", "hal", "werkplek", "zolder":
		return true
	default:
		return false
	}
}

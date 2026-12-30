package home

import (
	"database/sql"
	"slices"

	"github.com/michaldewit/samenthuis/data"
	"github.com/michaldewit/samenthuis/db"
)

type physicalPlace struct {
	ID     string `json:"id"`
	Anchor string `json:"anchor"`
	Label  string `json:"label"`
	Floor  bool   `json:"floor,omitempty"`
}

type physicalRoom struct {
	ID         string          `json:"id"`
	FloorID    string          `json:"floorId"`
	Kind       string          `json:"kind"`
	Name       string          `json:"name"`
	LegacyID   string          `json:"legacyId,omitempty"`
	Archived   bool            `json:"archived,omitempty"`
	Level      int             `json:"level"`
	Position   int             `json:"position"`
	WindowSlot string          `json:"windowSlot,omitempty"`
	Places     []physicalPlace `json:"places,omitempty"`
}

// Carry the old fixed rooms forward without rewriting plans, historical
// occurrences or placements. The alias is distinct from instance identity.
func migrateLayout(d *sql.DB) error {
	tx, err := d.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err := tx.Exec(db.Layout); err != nil {
		return err
	}
	if _, err := tx.Exec(`
		insert into household_layout(id,dwelling) values(1,'rij-compact');
		insert into household_floor values('begane-grond',1,0),('verdieping',1,1),('buiten',1,null);
	`); err != nil {
		return err
	}
	if _, err := tx.Exec(`insert into household_room (id,floor_id,kind,name,position,legacy_key)
		select 'legacy-'||(value->>'id'),
			case value->>'id' when 'tuin' then 'buiten'
				when 'balkon' then 'verdieping' when 'slaapkamer' then 'verdieping'
				else 'begane-grond' end,
			value->>'id',value->>'label',key,value->>'id'
		from json_each(?,'$.rooms')`, data.Rooms); err != nil {
		return err
	}
	if _, err := tx.Exec("pragma user_version=20"); err != nil {
		return err
	}
	return tx.Commit()
}

func readPhysicalRooms(d reader) ([]physicalRoom, error) {
	rows, err := d.Query(`select r.id,r.floor_id,r.kind,r.name,coalesce(r.legacy_key,''),r.archived,coalesce(f.level,-1),r.position
		from household_room r join household_floor f on f.id=r.floor_id
		order by f.level is null,f.level,r.position,r.id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	rooms := []physicalRoom{}
	for rows.Next() {
		var room physicalRoom
		if err := rows.Scan(&room.ID, &room.FloorID, &room.Kind, &room.Name, &room.LegacyID, &room.Archived, &room.Level, &room.Position); err != nil {
			return nil, err
		}
		if !room.Archived {
			if roomHasWindow(room.Kind) {
				room.WindowSlot = "v:" + room.ID
			}
			for _, place := range physicalPlaces {
				if slices.Contains(place.Kinds, room.Kind) {
					room.Places = append(room.Places, physicalPlace{ID: "v:" + room.ID + ":" + place.ID, Anchor: place.ID, Label: place.Label, Floor: place.Floor})
				}
			}
		}
		rooms = append(rooms, room)
	}
	return rooms, rows.Err()
}

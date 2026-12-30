package home

import "testing"

func TestLayoutEditPreservesOccurrenceAndRoomIdentity(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "layoutSave", Target: "home", Version: 1, Layout: &layoutChange{
		Dwelling: "hoekwoning", Levels: 3, Counts: map[string]int{"keuken": 1, "slaapkamer": 2, "hal": 1}, ConfirmArchive: true,
	}})
	view, err := householdLayout(h.d)
	if err != nil || view.Revision != 2 {
		t.Fatal(view, err)
	}
	id := ""
	for _, room := range view.Rooms {
		if room.Kind == "slaapkamer" && room.LegacyID == "" && !room.Archived {
			id = room.ID
		}
	}
	if id == "" {
		t.Fatal("new physical room missing")
	}
	h.act(h.a, Action{Kind: "bindObject", Target: "T01", Version: 1,
		Binding: &objectBinding{RoomID: id, Kind: "custom", Label: "Mand"}})
	h.act(h.a, Action{Kind: "extra", Target: "T01"})
	a := Action{Kind: "layoutRoomEdit", Target: id, Version: 2, ID: token(), Epoch: h.epoch, RoomEdit: &roomEdit{
		Name: "Logeerkamer", Level: 2, Position: 2,
	}}
	for range 2 {
		if code := Apply(h.d, h.a, a); code != 200 {
			t.Fatal(code)
		}
	}
	var currentID, historicalID string
	var revision int
	if err = h.d.QueryRow(`select r.id,x.snapshot->'binding'->>'roomId',l.revision
		from household_room r, household_layout l, occurrence x
		where r.name='Logeerkamer' and r.floor_id='verdieping-2' and r.position=2
		and x.schedule_id='T01' and x.id!='start'`).Scan(&currentID, &historicalID, &revision); err != nil ||
		currentID != id || historicalID != id || revision != 3 {
		t.Fatal(currentID, historicalID, revision, err)
	}
}

package home

import "testing"

func TestCustomTaskMatching(t *testing.T) {
	for _, tc := range []struct{ title, room, want string }{
		{"Afwasmachine uitruimen", "keuken", "vaatwasser"},
		{"Vaatwasser schoonmaken", "keuken", "vaatwasser"},
		{"Lakens verschonen", "kinderkamer", "bed"},
		{"Dóuchewand ontkalken", "badkamer", "douche"},
		{"Bank stofzuigen", "woonkamer", "zitbank"},
		{"Tafel schoonmaken", "woonkamer", ""},
		{"Badkamerbankje schoonmaken", "woonkamer", ""},
		{"Boek terugbrengen", "woonkamer", ""},
	} {
		if got := suggestTaskObject(tc.title, tc.room); got != tc.want {
			t.Errorf("%q: got %q, want %q", tc.title, got, tc.want)
		}
	}
}

func TestCustomTaskSharesObjectAndPersistsOverride(t *testing.T) {
	h := household(t)
	minutes := 5
	create := func(title, kind string) string {
		t.Helper()
		a := Action{ID: token(), Target: token(), Epoch: h.epoch, Kind: "createCustomTask", Title: title, Minutes: &minutes,
			Binding: &objectBinding{RoomID: "legacy-keuken", Kind: kind}}
		for range 2 {
			if status := Apply(h.d, h.a, a); status != 200 {
				t.Fatalf("create/replay %q: %d", title, status)
			}
		}
		var id string
		if err := h.d.QueryRow("select coalesce(snapshot->>'$.binding.objectId','') from occurrence where snapshot->>'title'=?", title).Scan(&id); err != nil {
			t.Fatal(err)
		}
		var count int
		if err := h.d.QueryRow("select count(*) from occurrence where snapshot->>'title'=?", title).Scan(&count); err != nil || count != 1 {
			t.Fatalf("occurrences: %d, %v", count, err)
		}
		return id
	}
	first := create("Afwasmachine uitruimen", "auto")
	second := create("Vaatwasser schoonmaken", "auto")
	if first == "" || first != second {
		t.Fatalf("different object identities: %q and %q", first, second)
	}
	if id := create("Vaatwasser controleren", ""); id != "" {
		t.Fatalf("explicit room-only choice received object %q", id)
	}
}

func TestCustomTaskPhysicalBedrooms(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec(`insert into household_room(id,floor_id,kind,name,position)
		values('slaapkamer-twee','verdieping','slaapkamer','Tweede slaapkamer',7)`); err != nil {
		t.Fatal(err)
	}
	minutes := 5
	read := func(title string) objectBinding {
		t.Helper()
		var b objectBinding
		if err := h.d.QueryRow(`select snapshot->>'$.binding.roomId',coalesce(snapshot->>'$.binding.objectId',''),
			coalesce(snapshot->>'$.binding.kind',''),coalesce(snapshot->>'$.binding.label','')
			from occurrence where snapshot->>'title'=?`, title).Scan(&b.RoomID, &b.ObjectID, &b.Kind, &b.Label); err != nil {
			t.Fatal(err)
		}
		return b
	}
	cases := []struct{ title, room, pick, label, kind string }{
		{"Lakens verschonen", "legacy-slaapkamer", "auto", "", "bed"},
		{"Bed opmaken", "slaapkamer-twee", "auto", "", "bed"},
		{"Tafel schoonmaken", "legacy-woonkamer", "auto", "", ""},
		{"Onbekend karweitje", "legacy-woonkamer", "auto", "", ""},
		{"Bank stofzuigen", "legacy-woonkamer", "custom", "Leeshoek", "custom"},
	}
	var first, second objectBinding
	for i, c := range cases {
		h.act(h.a, Action{Kind: "createCustomTask", Target: token(), Title: c.title, Minutes: &minutes,
			Binding: &objectBinding{RoomID: c.room, Kind: c.pick, Label: c.label}})
		got := read(c.title)
		if got.RoomID != c.room || got.Kind != c.kind || got.Label != c.label {
			t.Fatalf("%s: %+v", c.title, got)
		}
		switch i {
		case 0:
			first = got
		case 1:
			second = got
		}
	}
	if first.ObjectID == "" || second.ObjectID == "" || first.ObjectID == second.ObjectID {
		t.Fatalf("bedden delen identiteit: %+v, %+v", first, second)
	}
	h.act(h.b, Action{Kind: "layoutRoomEdit", Target: "slaapkamer-twee", RoomEdit: &roomEdit{
		Name: "Logeerkamer", Level: 0, Position: 7,
	}})
	if got := read("Bed opmaken"); got != second {
		t.Fatalf("kamerwijziging wijzigde beurt: %+v", got)
	}
}

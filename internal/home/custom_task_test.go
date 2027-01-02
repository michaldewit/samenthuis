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

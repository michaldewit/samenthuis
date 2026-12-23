package home

import (
	"slices"
	"testing"
	"time"
)

func TestGardenSeasonsAndSparseYears(t *testing.T) {
	for month, expected := range map[time.Month]string{1: "winter", 3: "lente", 6: "zomer", 9: "herfst", 12: "winter"} {
		now := time.Date(2028, month, 1, 0, 0, 0, 0, zone)
		if season(now) != expected {
			t.Fatal(month)
		}
		if len(currentItems(now)) <= len(shopItems) {
			t.Fatal("seasonal catalogue")
		}
	}
	winter := time.Date(2027, 12, 31, 23, 59, 0, 0, zone)
	if season(winter) != "winter" || season(winter.Add(2*time.Minute)) != "winter" {
		t.Fatal("year boundary")
	}
	for _, year := range []int{2027, 2028} {
		seasonDay := time.Date(year, 3, 15, 0, 0, 0, 0, zone)
		if !slices.ContainsFunc(currentItems(seasonDay), func(i Item) bool { return i.ID == "hyacint" }) {
			t.Fatal("returning season")
		}
	}
	h := household(t)
	start := time.Date(2024, 2, 29, 9, 0, 0, 0, zone)
	if _, err := h.d.Exec("update collection_clock set since=?", start.UnixMilli()); err != nil {
		t.Fatal(err)
	}
	for i, now := range []time.Time{time.Date(2025, 2, 28, 12, 0, 0, 0, zone), time.Date(2025, 3, 1, 12, 0, 0, 0, zone)} {
		state, err := readOutside(h.d, h.a, now)
		if err != nil || state.Anniversary != (i == 1) || len(state.Years) != 2 || state.Years[0].Chores != 0 {
			t.Fatal(state, err)
		}
	}
}
func TestGardenProjectCorrectionAndRestore(t *testing.T) {
	h := household(t)
	h.add("project-task", 10)
	h.act(h.a, Action{Kind: "project", Target: "new", Title: "De keuken opruimen", Targets: []string{"start", "project-task"}})
	h.act(h.a, Action{Kind: "done", Target: "start"})
	h.act(h.b, Action{Kind: "done", Target: "project-task"})
	h.act(h.b, Action{Kind: "undo", Target: "project-task", Version: 2})
	state, err := readOutside(h.d, h.a, time.Now())
	if err != nil || len(state.Projects) != 1 || !state.Projects[0].Awarded || state.Projects[0].Done != 1 {
		t.Fatal(state, err)
	}
	h.act(h.b, Action{Kind: "done", Target: "project-task", Version: 3})
	var count int
	if h.d.QueryRow("select count(*) from decoration where item like 'project-%'").Scan(&count) != nil || count != 1 {
		t.Fatal(count)
	}
	h.act(h.a, Action{Kind: "memoryStar", Target: "project:" + state.Projects[0].ID, Enabled: true})
	own, err := readOutside(h.d, h.a, time.Now())
	if err != nil {
		t.Fatal(err)
	}
	partner, err := readOutside(h.d, h.b, time.Now())
	if err != nil {
		t.Fatal(err)
	}
	if !slices.ContainsFunc(own.Memories, func(m Memory) bool { return m.Starred }) || slices.ContainsFunc(partner.Memories, func(m Memory) bool { return m.Starred }) {
		t.Fatal("private favourite")
	}

	var path string
	h.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&path)
	target := t.TempDir() + "/garden.db"
	if err = Copy(path, target, false); err != nil {
		t.Fatal(err)
	}
	if err = Copy(target, target+"-restored", true); err != nil {
		t.Fatal(err)
	}
	d, err := Open(target + "-restored")
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	state, err = readOutside(d, h.a, time.Now())
	if err != nil || !state.Projects[0].Awarded || state.Projects[0].Done != 2 {
		t.Fatal(state, err)
	}
}

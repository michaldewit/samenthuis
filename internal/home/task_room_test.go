package home

import (
	"encoding/json"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"
)

func TestTaskRoomPreservesExistingOccurrences(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "extra", Target: "T01"})
	minutes := 8
	kitchen := Action{Kind: "edit", Target: "T01", Title: "Aangepaste taak", Minutes: &minutes, Load: "laag", Enabled: true, Version: 1, ID: token(), Epoch: h.epoch}
	invalid := "kelder"
	kitchen.Room = &invalid
	if got := Apply(h.d, h.a, kitchen); got != 400 {
		t.Fatal(got)
	}
	bedroom := "slaapkamer"
	kitchen.Room = &bedroom
	kitchen.ID = token()
	for range 2 {
		if got := Apply(h.d, h.a, kitchen); got != 200 {
			t.Fatal(got)
		}
	}
	kitchen.ID = token()
	if got := Apply(h.d, h.b, kitchen); got != 409 {
		t.Fatal(got)
	}
	h.act(h.a, Action{Kind: "extra", Target: "T01"})
	general := ""
	kitchen.Room = &general
	kitchen.Version = 2
	h.act(h.b, kitchen)
	h.act(h.b, Action{Kind: "extra", Target: "T01"})
	standard := "standaard"
	kitchen.Room = &standard
	kitchen.Version = 3
	h.act(h.b, kitchen)
	h.act(h.b, Action{Kind: "extra", Target: "T01"})
	w := httptest.NewRecorder()
	snapshot(h.d)(w, httptest.NewRequest("GET", "/api/v1/snapshot", nil), Session{Actor: h.b}, "")
	var state struct {
		Tasks []struct {
			ID, Template string
			RoomIDs      []string
		}
	}
	if err := json.Unmarshal(w.Body.Bytes(), &state); err != nil || w.Code != 200 {
		t.Fatal(w.Code, err)
	}
	rooms := map[string]int{}
	for _, task := range state.Tasks {
		if task.Template != "T01" || task.ID == "start" {
			continue
		}
		switch len(task.RoomIDs) {
		case 0:
			rooms["algemeen"]++
		case 1:
			rooms[task.RoomIDs[0]]++
		default:
			t.Fatal(task)
		}
	}
	if rooms["keuken"] != 2 || rooms["slaapkamer"] != 1 || rooms["algemeen"] != 1 {
		t.Fatal(rooms)
	}
}

func TestTaskRoomRestoresSchema17(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "extra", Target: "T01"})
	if _, err := h.d.Exec(dropLayoutForUpgradeFixture + "alter table task drop column room; pragma user_version=17"); err != nil {
		t.Fatal(err)
	}
	backup := filepath.Join(t.TempDir(), "schema17.db")
	if _, err := h.d.Exec("vacuum into ?", backup); err != nil {
		t.Fatal(err)
	}
	target := filepath.Join(t.TempDir(), "restored.db")
	if err := Copy(backup, target, true); err != nil {
		t.Fatal(err)
	}
	d, err := Open(target)
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	var legacy bool
	if err := d.QueryRow("select room is null from task where id='T01'").Scan(&legacy); err != nil || !legacy {
		t.Fatal(legacy, err)
	}
	var count int
	if err := d.QueryRow("select count(*) from occurrence where schedule_id='T01'").Scan(&count); err != nil || count < 1 {
		t.Fatal(count, err)
	}
}

func TestPlannedRoomSnapshotOnClockChange(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec(`update task set enabled=id='T02',room='badkamer' where id='T02' or enabled=1;
 update schedule set starts='2027-03-28',rule='{"kind":"daily","slots":["08:00"]}' where id='T02'`); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2027, 3, 28, 12, 0, 0, 0, zone)
	if err := Plan(h.d, now); err != nil {
		t.Fatal(err)
	}
	if _, err := h.d.Exec("update task set room='keuken' where id='T02'"); err != nil {
		t.Fatal(err)
	}
	var room string
	var due int64
	if err := h.d.QueryRow("select snapshot->>'room',due_at from occurrence where schedule_id='T02' and original_day='2027-03-28'").Scan(&room, &due); err != nil || room != "badkamer" || time.UnixMilli(due).In(zone).Hour() != 8 {
		t.Fatal(room, due, err)
	}
}

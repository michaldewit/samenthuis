package home

import (
	"fmt"
	"path/filepath"
	"testing"
	"time"
)

func TestCollectionUnlockPropagationAndDisplay(t *testing.T) {
	h := household(t)
	a := Action{Kind: "bookCutting", Target: "self", Version: 1, Title: "graslelie", Epoch: h.epoch, ID: token()}
	if Apply(h.d, h.a, a) != 409 {
		t.Fatal("locked")
	}
	for i := range 10 {
		id := fmt.Sprintf("garden%d", i)
		h.add(id, 21)
		h.act(h.a, Action{Kind: "done", Target: id})
	}
	h.act(h.a, Action{Kind: "bookNext", Target: "self", Title: "graslelie"})
	h.act(h.a, Action{Kind: "bookCutting", Target: "self", Title: "graslelie"})
	a.ID = token()
	if Apply(h.d, h.a, a) != 409 {
		t.Fatal("second propagation")
	}
	b, err := plantBook(h.d, 1)
	if err != nil || len(b.Plants) != 4 || len(b.FreeCuttings) != 0 {
		t.Fatal(b, err)
	}
	var id string
	for _, plant := range b.Plants {
		if plant.Source == "stekje" {
			id = plant.ID
			if plant.Displayed {
				t.Fatal("automatically placed")
			}
		}
	}
	h.act(h.a, Action{Kind: "bookName", Target: id, Title: "Een eigen graslelie"})
	a = Action{Kind: "bookDisplay", Target: id, Version: 2, Title: "vensterbank", Epoch: h.epoch, ID: token()}
	if Apply(h.d, h.b, a) != 409 {
		t.Fatal("other person's placement")
	}
	h.act(h.a, a)
	var path string
	h.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&path)
	target := filepath.Join(t.TempDir(), "backup")
	if err = Copy(path, target, false); err != nil {
		t.Fatal(err)
	}
	d, err := Open(target)
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	b, err = plantBook(d, 2)
	if err != nil {
		t.Fatal(err)
	}
	for _, plant := range b.Plants {
		if plant.ID == id && plant.Displayed && plant.Name == "Een eigen graslelie" {
			return
		}
	}
	t.Fatal(b)
}

func TestCollectionAnniversary(t *testing.T) {
	h := household(t)
	start := time.Date(2024, 2, 29, 10, 0, 0, 0, zone)
	if _, err := h.d.Exec("update collection_clock set since=?", start.UnixMilli()); err != nil {
		t.Fatal(err)
	}
	for i, now := range []time.Time{start.AddDate(0, 11, 0), start.AddDate(1, 0, 0), start.AddDate(1, 1, 0)} {
		tx, err := h.d.Begin()
		if err != nil {
			t.Fatal(err)
		}
		_, err = unlockPlants(tx, now)
		if err != nil {
			tx.Rollback()
			t.Fatal(err)
		}
		if err = tx.Commit(); err != nil {
			t.Fatal(err)
		}
		var n int
		if h.d.QueryRow("select count(*) from species_unlock where species='bonsai'").Scan(&n) != nil || (n == 1) != (i > 0) {
			t.Fatal(i, n)
		}
	}
}

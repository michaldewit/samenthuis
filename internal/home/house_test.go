package home

import (
	"testing"
	"time"
)

func TestHouseSwapUndoAndGate(t *testing.T) {
	h := household(t)
	a := Action{Kind: "homeMove", Target: "starter-1", Title: "aanrecht", Version: 1, ID: token(), Epoch: h.epoch}
	if Apply(h.d, h.a, a) != 409 {
		t.Fatal("locked")
	}
	a.Title = "raam-2"
	a.ID = token()
	if Apply(h.d, h.a, a) != 200 {
		t.Fatal("swap")
	}
	var place string
	h.d.QueryRow("select slot from house_placement where item='starter-2'").Scan(&place)
	if place != "raam-1" {
		t.Fatal(place)
	}
	stale := Action{Kind: "homeMove", Target: "starter-2", Title: "opslag", Version: 1, ID: token(), Epoch: h.epoch}
	if Apply(h.d, h.b, stale) != 409 {
		t.Fatal("stale write")
	}
	pair, err := readHouse(h.d, 1, h.a, time.Now())
	if err != nil || pair.Undo != a.ID {
		t.Fatal(pair, err)
	}
	h.act(h.a, Action{Kind: "homeUndo", Target: a.ID, Version: 2})
	h.d.QueryRow("select slot from house_placement where item='starter-2'").Scan(&place)
	if place != "raam-2" {
		t.Fatal(place)
	}
	h.act(h.b, Action{Kind: "homeMove", Target: "starter-2", Title: "opslag", Version: 3})
	var n int
	h.d.QueryRow("select count(*) from house_placement where item='starter-2'").Scan(&n)
	if n != 0 {
		t.Fatal("storage")
	}
}

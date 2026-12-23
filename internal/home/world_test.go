package home

import (
	"fmt"
	"testing"
	"time"
)

func TestWorldUnlockPlacementAndCorrection(t *testing.T) {
	h := household(t)
	now := time.Now()
	if worldError != nil {
		t.Fatal(worldError)
	}
	h.at(h.a, now, Action{Kind: "homeMove", Target: "starter-1", Title: "hoek-laag"}, 409)
	for i := range 16 {
		id := fmt.Sprintf("sample-%d", i)
		h.add(id, 30)
		h.at(h.a, now, Action{Kind: "done", Target: id}, 200)
	}
	house, err := readHouse(h.d, 1, h.a, now)
	if err != nil || !house.Chapters[1].Unlocked || house.Chapters[2].Unlocked {
		t.Fatal(house, err)
	}
	h.at(h.a, now, Action{Kind: "homeMove", Target: "starter-1", Title: "hoek-laag", Version: house.Version}, 200)
	h.at(h.a, now, Action{Kind: "undo", Target: "sample-15", Version: 2}, 200)
	other, err := readHouse(h.d, 2, h.b, now)
	if err != nil || !other.Chapters[1].Unlocked {
		t.Fatal(other, err)
	}
	for _, object := range other.Objects {
		if object.ID == "starter-1" && object.Slot == "hoek-laag" {
			return
		}
	}
	t.Fatal("andere bewoner mist verplaatsing")
}

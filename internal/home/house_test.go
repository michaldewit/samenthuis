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

func TestFacadeRevision(t *testing.T) {
	h := household(t)
	read := func() *House {
		v, err := readHouse(h.d, 1, h.a, time.Now())
		if err != nil {
			t.Fatal(err)
		}
		return v
	}
	first := read()
	if first.Facade != "gracht.blauw.inkt.open.groen" {
		t.Fatal(first.Facade)
	}
	a := Action{ID: token(), Epoch: h.epoch, Kind: "facade", Target: "home", Version: 1, Quantity: "dertig.steen.den.linnen.bloei"}
	for range 2 {
		if Apply(h.d, h.a, a) != 200 {
			t.Fatal("replay")
		}
	}
	a.ID = token()
	if Apply(h.d, h.b, a) != 409 {
		t.Fatal("stale")
	}
	a.ID = token()
	a.Version = 2
	a.Quantity = "rij.ongeldig.inkt.open.groen"
	if Apply(h.d, h.a, a) != 400 {
		t.Fatal("invalid")
	}
	got := read()
	if got.Facade != "dertig.steen.den.linnen.bloei" || got.FacadeVersion != 2 || got.Version != first.Version || len(first.Objects) != len(got.Objects) {
		t.Fatal(got)
	}
}

func TestInteriorPreservesPlacementAndLegacyPaint(t *testing.T) {
	h := household(t)
	first, err := readHouse(h.d, 1, h.a, time.Now())
	if err != nil {
		t.Fatal(err)
	}
	edit := func(value string, version int, want int) {
		a := Action{ID: token(), Epoch: h.epoch, Kind: "facade", Target: "home", Version: version, Quantity: value}
		if got := Apply(h.d, h.a, a); got != want {
			t.Fatalf("%s: %d", value, got)
		}
	}
	edit(first.Facade+".retro", 1, 200)
	edit(first.Facade+".flora", 1, 409)
	edit(first.Facade+".fout", 2, 400)
	edit("land.zand.den.open.vrij", 2, 200)
	second, err := readHouse(h.d, 1, h.b, time.Now())
	if err != nil || second.Facade != "land.zand.den.open.vrij.retro" || second.Version != first.Version || len(second.Objects) != len(first.Objects) {
		t.Fatal(second, err)
	}
	edit(first.Facade+".basis", 3, 200)
}

func TestHouseCompetingMovesAndOwnership(t *testing.T) {
	h := household(t)
	move := Action{Kind: "homeMove", Target: "starter-1", Title: "raam-0", Version: 1, ID: token(), Epoch: h.epoch}
	if code := Apply(h.d, h.b, move); code != 403 {
		t.Fatalf("move of other resident's plant: %d", code)
	}
	move.ID = token()
	other := move
	other.ID, other.Target = token(), "starter-2"
	results := make(chan int, 2)
	go func() { results <- Apply(h.d, h.a, move) }()
	go func() { results <- Apply(h.d, h.b, other) }()
	first, second := <-results, <-results
	if !((first == 200 && second == 409) || (first == 409 && second == 200)) {
		t.Fatalf("competing moves: %d, %d", first, second)
	}
	var changes int
	if err := h.d.QueryRow("select count(*) from house_move").Scan(&changes); err != nil || changes != 1 {
		t.Fatalf("house moves: %d, %v", changes, err)
	}
}

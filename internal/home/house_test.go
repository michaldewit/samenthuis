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

func TestHouseFurnitureRequiresFloorOnBothSidesOfSwap(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec(`insert into decoration values('chair-fixture','chair',2,0);
 insert into house_placement values('chair-fixture','terras')`); err != nil {
		t.Fatal(err)
	}
	move := Action{Kind: "homeMove", Target: "starter-1", Title: "terras", Version: 1, ID: token(), Epoch: h.epoch}
	for range 2 {
		if got := Apply(h.d, h.a, move); got != 409 {
			t.Fatalf("swap would move partner's chair to the windowsill: %d", got)
		}
	}
	var version int
	var plant, chair string
	if err := h.d.QueryRow(`select version,
 (select slot from house_placement where item='starter-1'),
 (select slot from house_placement where item='chair-fixture') from house_state`).Scan(&version, &plant, &chair); err != nil || version != 1 || plant != "raam-1" || chair != "terras" {
		t.Fatalf("positions: %d %s %s %v", version, plant, chair, err)
	}
	// An older household may already have put furniture on a shelf.
	if _, err := h.d.Exec("update house_placement set slot='slaap-venster' where item='chair-fixture'"); err != nil {
		t.Fatal(err)
	}
	move = Action{Kind: "homeMove", Target: "chair-fixture", Title: "raam-1", Version: 1, ID: token(), Epoch: h.epoch}
	if got := Apply(h.d, h.b, move); got != 409 {
		t.Fatalf("direct move to windowsill: %d", got)
	}
	move.Title, move.ID = "terras", token()
	if got := Apply(h.d, h.b, move); got != 200 {
		t.Fatalf("move onto floor: %d", got)
	}
	h.act(h.b, Action{Kind: "homeUndo", Target: move.ID, Version: 2})
	if err := h.d.QueryRow("select slot from house_placement where item='chair-fixture'").Scan(&chair); err != nil || chair != "slaap-venster" {
		t.Fatalf("undo must restore legacy position: %s %v", chair, err)
	}
	move.Version, move.ID = 3, token()
	if got := Apply(h.d, h.b, move); got != 200 {
		t.Fatalf("redo onto floor: %d", got)
	}

}

func TestPhysicalWindowArchivePreservesObjectPlacement(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "homeMove", Target: "starter-1", Title: "v:legacy-keuken", Version: 1})
	layout := &layoutChange{Dwelling: "rij-compact", Levels: 2, Counts: map[string]int{
		"woonkamer": 1, "badkamer": 1, "slaapkamer": 1, "balkon": 1, "tuin": 1,
	}}
	move := Action{Kind: "layoutSave", Target: "home", ID: token(), Epoch: h.epoch, Version: 1, Layout: layout}
	if code := Apply(h.d, h.b, move); code != 409 {
		t.Fatal("archive without confirmation", code)
	}
	move.ID = token()
	layout.ConfirmArchive = true
	if code := Apply(h.d, h.b, move); code != 200 {
		t.Fatal(code)
	}
	live := func() HouseObject {
		t.Helper()
		garden := h.garden(h.a)
		for _, object := range garden.House.Objects {
			if object.ID == "starter-1" {
				return object
			}
		}
		t.Fatal("plant missing")
		return HouseObject{}
	}
	if plant := live(); plant.Slot != "" || plant.ArchivedSlot != "v:legacy-keuken" {
		t.Fatal(plant)
	}
	bad := Action{Kind: "homeMove", Target: "starter-0", Title: "v:legacy-keuken", Version: h.garden(h.a).House.Version, ID: token(), Epoch: h.epoch}
	if code := Apply(h.d, h.a, bad); code != 409 {
		t.Fatal("cannot place in archived room", code)
	}
	h.act(h.b, Action{Kind: "layoutRestore", Target: "legacy-keuken", Version: 2})
	if plant := live(); plant.Slot != "v:legacy-keuken" || plant.ArchivedSlot != "" {
		t.Fatal(plant)
	}
}

func TestNamedPhysicalPlacesPreserveCompatibilityAndPositionalHistory(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec("insert into decoration values('chair-fixture','chair',0,0)"); err != nil {
		t.Fatal(err)
	}
	shelf := "v:legacy-woonkamer:kamerplank"
	floor := "v:legacy-woonkamer:boekenkasthoek"
	act := func(actor, target, slot string, version, want int) Action {
		t.Helper()
		a := Action{Kind: "homeMove", Target: target, Title: slot, Version: version, ID: token(), Epoch: h.epoch}
		if got := Apply(h.d, actor, a); got != want {
			t.Fatalf("%s to %s version %d: %d, want %d", target, slot, version, got, want)
		}
		return a
	}
	act(h.a, "starter-1", "v:legacy-keuken:kamerplank", 1, 409)
	act(h.a, "chair-fixture", shelf, 1, 409)
	act(h.a, "starter-1", shelf, 1, 200)
	act(h.b, "chair-fixture", floor, 1, 409)
	a := act(h.b, "chair-fixture", floor, 2, 200)
	if got := Apply(h.d, h.b, a); got != 200 {
		t.Fatalf("replay: %d", got)
	}
	act(h.a, "starter-1", floor, 3, 409)
	h.act(h.b, Action{Kind: "homeUndo", Target: a.ID, Version: 3})
	act(h.b, "chair-fixture", floor, 4, 200)
	h.act(h.b, Action{Kind: "layoutSave", Target: "home", Version: 1, Layout: &layoutChange{
		Dwelling: "rij-compact", Levels: 2, ConfirmArchive: true,
		Counts: map[string]int{"keuken": 1, "badkamer": 1, "slaapkamer": 1, "balkon": 1, "tuin": 1},
	}})
	check := func(archived bool) {
		t.Helper()
		garden := h.garden(h.a)
		expected := map[string]string{"starter-1": shelf, "chair-fixture": floor}
		for _, item := range garden.House.Objects {
			value, ok := expected[item.ID]
			if ok {
				if archived && (item.ArchivedSlot != value || item.Slot != "") ||
					!archived && (item.Slot != value || item.ArchivedSlot != "") {
					t.Fatal(item)
				}
				delete(expected, item.ID)
			}
		}
		if len(expected) != 0 {
			t.Fatalf("missing placement: %v", expected)
		}
	}
	check(true)
	act(h.a, "starter-1", "raam-2", 5, 409)
	act(h.b, "starter-2", floor, 5, 409)
	h.act(h.b, Action{Kind: "layoutRestore", Target: "legacy-woonkamer", Version: 2})
	check(false)
}

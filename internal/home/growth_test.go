package home

import (
	"database/sql"
	"fmt"
	"github.com/michaldewit/samenthuis/db"
	"testing"
	"time"
)

type family struct {
	t           *testing.T
	d           *sql.DB
	a, b, epoch string
}

func household(t *testing.T) *family {
	h := &family{t: t, d: fixture(t)}
	h.d.QueryRow("select member.id,epoch from member,home where seat=1").Scan(&h.a, &h.epoch)
	h.d.QueryRow("select id from member where seat=2").Scan(&h.b)
	return h
}
func (h *family) act(actor string, a Action) {
	h.t.Helper()
	a.ID = token()
	a.Epoch = h.epoch
	if a.Version == 0 {
		a.Version = 1
	}
	for range 2 {
		if code := Apply(h.d, actor, a); code != 200 {
			h.t.Fatal(a.Kind, a.Target, code)
		}
	}
}
func (h *family) garden(actor string) Garden {
	h.t.Helper()
	g, e := windowsill(h.d, actor)
	if e != nil {
		h.t.Fatal(e)
	}
	return g
}
func (h *family) add(id string, minutes int) {
	h.t.Helper()
	if _, e := h.d.Exec("insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,'T01',?,?,?,json_object('minutes',?))", id, day(time.Now()), "scheduled-"+id, time.Now().UnixMilli(), minutes); e != nil {
		h.t.Fatal(e)
	}
}
func TestWindow(t *testing.T) {
	h := household(t)
	for i, n := range []int{0, 10, 11, 20, 21, 30, 31, 45, 46} {
		if drops(n) != []int{5, 5, 10, 10, 15, 15, 20, 20, 30}[i] {
			t.Fatal(n)
		}
	}
	h.act(h.a, Action{Kind: "done", Target: "start"})
	for _, user := range []string{h.a, h.b} {
		g := h.garden(user)
		if g.Plants[1].Total != 5 || g.SunToday || len(g.Plants[1].Pots) != 0 {
			t.Fatal(g)
		}
	}
	h.add("other", 30)
	m := 900
	h.act(h.b, Action{Kind: "done", Target: "other", Minutes: &m})
	if g := h.garden(h.a); g.Plants[0].Total != 20 || g.Plants[2].Total != 15 {
		t.Fatal(g)
	}
	h.act(h.b, Action{Kind: "undo", Target: "other", Version: 2})
	if g := h.garden(h.a); g.SunToday || g.Plants[2].Total != 0 {
		t.Fatal(g)
	}
	h.act(h.a, Action{Kind: "garden", Target: "self"})
	if h.garden(h.a).Plants != nil || !h.garden(h.b).Visible {
		t.Fatal("visibility")
	}
	today := day(time.Now())
	for _, id := range []string{h.b, h.a} {
		h.act(id, Action{Kind: "absence", Target: id, From: today, Through: today})
		if h.garden(h.b).SunToday != (id == h.b) {
			t.Fatal("absence")
		}
	}
}
func TestOverflow(t *testing.T) {
	h := household(t)
	for i := range 7 {
		id := fmt.Sprint(i)
		h.add(id, 60)
		h.act(h.a, Action{Kind: "done", Target: id})
	}
	h.act(h.a, Action{Kind: "pot", Target: "self", Title: "zee"})
	h.act(h.a, Action{Kind: "undo", Target: "6", Version: 2})
	if g := h.garden(h.b); g.Plants[1].Total != 180 || len(g.Plants[1].Pots) != 2 {
		t.Fatal(g)
	}
	h.act(h.a, Action{Kind: "done", Target: "6", Version: 3})
	p := h.garden(h.a).Plants[1]
	if p.Total != 210 || len(p.Pots) != 2 || p.Pots[0] != "zee" || p.Pots[1] != "glas" {
		t.Fatal(p)
	}
	var path string
	h.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&path)
	dest := t.TempDir() + "/copy"
	if e := Copy(path, dest, false); e != nil {
		t.Fatal(e)
	}
	if e := Copy(dest, dest+"2", true); e != nil {
		t.Fatal(e)
	}
	d, e := Open(dest + "2")
	if e != nil {
		t.Fatal(e)
	}
	defer d.Close()
	g, e := windowsill(d, h.a)
	if e != nil || g.Plants[1].Total != 210 || g.Plants[1].Pots[0] != "zee" {
		t.Fatal(g, e)
	}
}
func TestSharedWater(t *testing.T) {
	h := household(t)
	other := 10
	h.act(h.a, Action{Kind: "done", Target: "start", Other: &other, At: time.Now().Add(-48 * time.Hour).UnixMilli()})
	g := h.garden(h.b)
	if g.Plants[1].Total+g.Plants[2].Total != 5 || g.Plants[0].Total != 20 || g.SunToday {
		t.Fatal(g)
	}
	for _, s := range []string{"2026-03-29T01:03:00Z", "2026-10-25T01:03:00Z", "2026-03-28T23:03:00Z"} {
		d, _ := time.Parse(time.RFC3339, s)
		if day(d) != "2026-03-29" && day(d) != "2026-10-25" {
			t.Fatal(s)
		}
	}
}
func TestGrowthUpgrade(t *testing.T) {
	path := t.TempDir() + "/legacy"
	d, e := sql.Open("sqlite3", path)
	if e != nil {
		t.Fatal(e)
	}
	for _, s := range []string{db.Core, db.Sessions, db.Push, db.Physical} {
		if _, e = d.Exec(s); e != nil {
			t.Fatal(e)
		}
	}
	d.Close()
	if e = Copy(path, path+"-new", true); e != nil {
		t.Fatal(e)
	}
	d, e = Open(path)
	if e != nil {
		t.Fatal(e)
	}
	defer d.Close()
	var n int
	if d.QueryRow("select count(*) from growth_credit").Scan(&n) != nil || n != 0 {
		t.Fatal(n)
	}
}

func TestDiscretionaryDailyAllowance(t *testing.T) {
	h := household(t)
	now := time.Now()
	add := func(id string, extra bool) {
		slot := "gepland-" + id
		if extra {
			slot = id
		}
		if _, err := h.d.Exec("insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,'T01',?,?,?,json_object('minutes',5))", id, day(now), slot, now.UnixMilli()); err != nil {
			t.Fatal(err)
		}
	}
	read := func(id string, want int) {
		t.Helper()
		var got int
		if err := h.d.QueryRow("select coalesce(sum(units),0) from growth_credit where source=? and seat>0", id).Scan(&got); err != nil || got != want {
			t.Fatalf("%s = %d, want %d, error %v", id, got, want, err)
		}
	}
	for i, want := range []int{5, 2, 2, 0, 0, 0, 0, 0} {
		id := fmt.Sprintf("extra-%d", i)
		add(id, true)
		h.act(h.a, Action{Kind: "done", Target: id})
		read(id, want)
	}
	shared := func(want int) {
		t.Helper()
		w, err := wallet(h.d, 0)
		if err != nil || w.Earned != want {
			t.Fatalf("shared seeds = %d, want %d, error %v", w.Earned, want, err)
		}
	}
	add("extra-samen", true)
	other := 10
	h.act(h.a, Action{Kind: "done", Target: "extra-samen", Other: &other})
	read("extra-samen", 0)
	shared(0)
	add("gepland-zonder-aandeel", false)
	zero := 0
	h.act(h.a, Action{Kind: "done", Target: "gepland-zonder-aandeel", Other: &zero})
	read("gepland-zonder-aandeel", 5)
	shared(0)
	add("gepland-samen", false)
	h.act(h.a, Action{Kind: "done", Target: "gepland-samen", Other: &other})
	read("gepland-samen", 5)
	shared(seedsPerSun)
	h.act(h.a, Action{Kind: "undo", Target: "extra-0", Version: 2})
	h.at(h.b, now.AddDate(0, 0, 1), Action{Kind: "done", Target: "extra-0", Version: 3}, 200)
	read("extra-0", 5)
	h.act(h.a, Action{Kind: "undo", Target: "extra-3", Version: 2})
	h.at(h.b, now.AddDate(0, 0, 1), Action{Kind: "done", Target: "extra-3", Version: 3}, 200)
	read("extra-3", 0)
	add("extra-opnieuw", true)
	h.act(h.b, Action{Kind: "done", Target: "extra-opnieuw"})
	read("extra-opnieuw", 0)
	add("gepland", false)
	h.act(h.b, Action{Kind: "done", Target: "gepland"})
	read("gepland", 5)
}

func TestDiscretionaryAllowancePreservesLegacyCredit(t *testing.T) {
	h := household(t)
	at := time.Now()
	for i := 0; i < 5; i++ {
		id := fmt.Sprintf("legacy-extra-%d", i)
		if _, err := h.d.Exec("insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,'T01',?,?,?,json_object('minutes',5))", id, day(at), id, at.UnixMilli()); err != nil {
			t.Fatal(err)
		}
		h.at(h.a, at, Action{Kind: "done", Target: id, Version: 1}, 200)
		if i < 4 {
			if _, err := h.d.Exec("update growth_source set discretionary=1,base=5 where completion_id=(select id from completion where occurrence_id=?)", id); err != nil {
				t.Fatal(err)
			}
		}
	}
	var total, extra int
	if err := h.d.QueryRow("select sum(units),sum(case when source='legacy-extra-4' then units else 0 end) from growth_credit where seat=1").Scan(&total, &extra); err != nil || total != 11 || extra != 0 {
		t.Fatalf("legacy and new credits = %d, %d, error %v", total, extra, err)
	}
}

func TestDiscretionaryAllowanceUsesOfflineAmsterdamDay(t *testing.T) {
	h := household(t)
	midnight := time.Date(2027, 3, 29, 0, 0, 0, 0, zone)
	received := midnight.Add(time.Hour)
	for i, item := range []struct {
		schedule string
		extra    bool
		at       time.Time
		want     int
	}{
		{"T01", true, midnight.Add(-time.Minute), 5},
		{"T01", true, midnight.Add(-time.Minute), 2},
		{"T01", true, midnight.Add(-time.Minute), 2},
		{"T01", true, midnight.Add(-time.Minute), 0},
		{"T01", true, midnight.Add(time.Minute), 5},
		{"T39", false, midnight.Add(time.Minute), 5},
		{"T39", false, midnight.Add(time.Minute), 5},
	} {
		id := fmt.Sprintf("offline-%d", i)
		slot := id
		if !item.extra {
			slot = fmt.Sprintf("zorg-%d", i)
		}
		if _, err := h.d.Exec("insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,?,?,?,?,json_object('minutes',5))", id, item.schedule, day(item.at), slot, item.at.UnixMilli()); err != nil {
			t.Fatal(err)
		}
		action := Action{ID: token(), Epoch: h.epoch, Kind: "done", Target: id, Version: 1, At: item.at.UnixMilli()}
		for range 2 {
			if got := applyAt(h.d, h.a, action, received); got != 200 {
				t.Fatalf("%s: %d", id, got)
			}
		}
		var units int
		if err := h.d.QueryRow("select coalesce(sum(units),0) from growth_credit where source=? and seat>0", id).Scan(&units); err != nil || units != item.want {
			t.Fatalf("%s: %d druppels, verwacht %d, fout %v", id, units, item.want, err)
		}
	}
}

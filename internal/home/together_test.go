package home

import (
	"testing"
	"time"
)

func TestTogetherLaundryAndFlowers(t *testing.T) {
	h := household(t)
	complete := func(split bool) (string, string) {
		h.act(h.a, Action{Kind: "extra", Target: "T35"})
		var parent, middle, last string
		h.d.QueryRow("select id from occurrence where schedule_id='T35' order by rowid desc limit 1").Scan(&parent)
		h.act(h.a, Action{Kind: "done", Target: parent})
		h.d.QueryRow("select id from occurrence where parent_id=?", parent).Scan(&middle)
		h.act(h.a, Action{Kind: "done", Target: middle})
		h.d.QueryRow("select id from occurrence where parent_id=?", middle).Scan(&last)
		actor := h.a
		if split {
			actor = h.b
		}
		h.act(actor, Action{Kind: "done", Target: last})
		return parent, last
	}
	_, last := complete(false)
	view := func() Week { return h.garden(h.a).Together.Weeks[0] }
	if view().Chains != 0 {
		t.Fatal(view())
	}
	h.act(h.a, Action{Kind: "flower", Target: last, Title: "tulp", Quantity: "Dank je"})
	h.act(h.b, Action{Kind: "flower", Target: "partner", Title: "roos"})
	if len(h.garden(h.a).Together.Flowers) != 2 {
		t.Fatal(view())
	}
	parent, last := complete(true)
	if view().Chains != 1 {
		t.Fatal(view())
	}
	h.act(h.b, Action{Kind: "undo", Target: last, Version: 2})
	if view().Chains != 0 {
		t.Fatal(view())
	}
	h.act(h.b, Action{Kind: "done", Target: last, Version: 3})
	m, o := 2, 7
	h.act(h.a, Action{Kind: "correct", Target: parent, Version: 2, Minutes: &m, Other: &o})
	if view().Chains != 1 {
		t.Fatal(view())
	}
}

func TestWeekYearBoundary(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "done", Target: "start"})
	const date = "2026-12-28"
	for _, statement := range []string{"update growth_source set local_day=?", "update occurrence set original_day=? where id='start'"} {
		if _, err := h.d.Exec(statement, date); err != nil {
			t.Fatal(err)
		}
	}
	now := time.Date(2027, 1, 4, 0, 0, 0, 0, zone)
	for i := range 2 {
		tx, err := h.d.Begin()
		if err != nil {
			t.Fatal(err)
		}
		n, err := settleWeeks(tx, now)
		if err != nil || n != int64(1-i) {
			tx.Rollback()
			t.Fatal(n, err)
		}
		if err = tx.Commit(); err != nil {
			t.Fatal(err)
		}
	}
	view, err := togetherView(h.d, now)
	if err != nil || view.Weeks[1].Start != date || view.Weeks[1].Pot != "glas" || view.Weeks[0].Planned != 0 {
		t.Fatal(view, err)
	}
}

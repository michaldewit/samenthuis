package home

import (
	"encoding/json"
	"testing"
	"time"
)

func TestCatalog(t *testing.T) {
	d := fixture(t)
	var actor, other, epoch string
	var n int
	d.QueryRow("select member.id,epoch from member,home where seat=1").Scan(&actor, &epoch)
	d.QueryRow("select id from member where seat=2").Scan(&other)
	if e := d.QueryRow("select count(*) from task").Scan(&n); e != nil || n != 52 {
		t.Fatal(n, e)
	}
	for range 2 {
		if Apply(d, actor, Action{Kind: "extra", Target: "T35", Epoch: epoch, ID: token()}) != 200 {
			t.Fatal("was")
		}
	}
	for i, mins := range []int{25, 50, 15} {
		var id string
		if e := d.QueryRow("select id from occurrence where chain is not null and status='open' order by rowid").Scan(&id); e != nil {
			t.Fatal(e)
		}
		who := actor
		if i == 1 {
			who = other
		}
		a := Action{ID: token(), Target: id, Kind: "done", Epoch: epoch, Version: 1, Minutes: &mins}
		if i == 2 {
			shared := 20
			a.Other = &shared
		}
		if Apply(d, who, a) != 200 {
			t.Fatal(i)
		}
	}
	totals, e := balance(d, time.Now())
	var people []struct{ Actual int }
	if e != nil || json.Unmarshal([]byte(totals), &people) != nil || len(people) != 2 || people[0].Actual != 40 || people[1].Actual != 70 {
		t.Fatal(totals, e)
	}
	if e := d.QueryRow("select count(distinct chain) from occurrence where schedule_id='T09'").Scan(&n); e != nil || n != 2 {
		t.Fatal(n, e)
	}
}
func TestChainCorrection(t *testing.T) {
	d := fixture(t)
	var actor, epoch, parent, child string
	d.QueryRow("select id,epoch from member cross join (select epoch from home)").Scan(&actor, &epoch)
	act := func(kind, target string) {
		t.Helper()
		if Apply(d, actor, Action{ID: token(), Epoch: epoch, Kind: kind, Target: target, Version: 1}) != 200 {
			t.Fatal(kind)
		}
	}
	act("extra", "T35")
	d.QueryRow("select id from occurrence where schedule_id='T35'").Scan(&parent)
	act("done", parent)
	d.QueryRow("select id from occurrence where parent_id=?", parent).Scan(&child)
	act("done", child)
	a := Action{ID: token(), Epoch: epoch, Kind: "undo", Target: parent, Version: 2}
	if Apply(d, actor, a) != 409 {
		t.Fatal("unsafe undo")
	}
	me, other := 3, 7
	a.ID = token()
	a.Kind = "correct"
	a.Minutes = &me
	a.Other = &other
	for range 2 {
		if Apply(d, actor, a) != 200 {
			t.Fatal("correct")
		}
	}
	a.ID = token()
	if Apply(d, actor, a) != 409 {
		t.Fatal("stale")
	}
	var old, active, steps int
	d.QueryRow("select count(*) from completion where occurrence_id=? and undone_at is not null", parent).Scan(&old)
	d.QueryRow("select sum(minutes) from completion join effort on completion.id=completion_id where occurrence_id=? and undone_at is null", parent).Scan(&active)
	d.QueryRow("select count(*) from occurrence where chain is not null and (status='done' or parent_id=?)", child).Scan(&steps)
	if old != 1 || active != 10 || steps != 3 {
		t.Fatal(old, active, steps)
	}
}

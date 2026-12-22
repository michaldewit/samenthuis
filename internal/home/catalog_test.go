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

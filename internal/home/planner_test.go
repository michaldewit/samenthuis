package home

import (
	"testing"
	"time"
)

func TestCalendar(t *testing.T) {
	for month, hours := range map[time.Month]int{3: 23, 10: 25} {
		d := time.Date(2026, month, 28-3*(int(month)/10), 8, 0, 0, 0, zone)
		if month == 10 {
			d = d.AddDate(0, 0, -1)
		}
		if d.AddDate(0, 0, 1).Sub(d) != time.Duration(hours)*time.Hour {
			t.Fatal(d)
		}
	}
	monday := time.Date(2026, 3, 23, 8, 0, 0, 0, zone)
	saturday := monday.AddDate(0, 0, 5)
	if !matches(Rule{Kind: "weekly", Weekdays: []int{6}}, monday, monday, saturday) || matches(Rule{Kind: "after_done", Days: 7}, monday, monday, saturday) || !matches(Rule{Kind: "after_done", Days: 7}, monday, monday, monday.AddDate(0, 0, 7)) {
		t.Fatal("interval")
	}
}
func TestTemporary(t *testing.T) {
	d := fixture(t)
	var actor, epoch string
	d.QueryRow("select member.id,epoch from member,home where seat=2").Scan(&actor, &epoch)
	for i, k := range []string{"take", "later", "skip", "undo", "done", "undo", "done"} {
		if code := Apply(d, actor, Action{ID: token(), Epoch: epoch, Kind: k, Target: "start", Version: i + 1}); code != 200 {
			t.Fatal(k, code)
		}
	}
	for range 2 {
		if e := Plan(d, time.Now().AddDate(0, 0, 2)); e != nil {
			t.Fatal(e)
		}
	}
	var n int
	if e := d.QueryRow("select count(*) from occurrence where schedule_id='T01' and planned<>?", actor).Scan(&n); e != nil || n != 2 {
		t.Fatal(n, e)
	}
}

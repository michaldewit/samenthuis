package home

import (
	"testing"
	"time"
)

func TestCalendarChanges(t *testing.T) {
	d := fixture(t)
	var actor, other, epoch, id string
	d.QueryRow("select epoch,member.id from member,home where seat=1").Scan(&epoch, &actor)
	d.QueryRow("select id from member where seat=2").Scan(&other)
	now := time.Now().In(zone)
	today := day(now)
	tomorrow := day(now.AddDate(0, 0, 1))
	call := func(who, kind, target, from, through string, want int) {
		t.Helper()
		if code := Apply(d, who, Action{ID: token(), Kind: kind, Target: target, From: from, Through: through, Epoch: epoch}); code != want {
			t.Fatal(kind, code)
		}
	}
	check := func(want string) {
		t.Helper()
		var got string
		if e := d.QueryRow("select coalesce(assigned,'') from occurrence where id='start'").Scan(&got); e != nil || got != want {
			t.Fatal(got, e)
		}
	}
	call(actor, "absence", actor, today, today, 200)
	check(other)
	call(actor, "absence", actor, today, tomorrow, 409)
	d.QueryRow("select id from absence").Scan(&id)
	call(other, "cancelAbsence", id, "", "", 409)
	call(other, "absence", other, today, tomorrow, 200)
	check("")
	call(actor, "editAbsence", id, tomorrow, tomorrow, 200)
	check(actor)
	call(actor, "cancelAbsence", id, "", "", 409)
	d.QueryRow("select id from absence where member_id=?", other).Scan(&id)
	call(other, "cancelAbsence", id, "", "", 200)
	check(actor)
}

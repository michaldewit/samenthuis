package home

import (
	"testing"
	"time"
)

func TestSlotClock(t *testing.T) {
	for date, expected := range map[string]string{"2026-03-29": "03:00 +0200", "2026-10-25": "02:30 +0200"} {
		d, _ := time.ParseInLocation(time.DateOnly, date, zone)
		if got := slotTime(d, "02:30").Format("15:04 -0700"); got != expected {
			t.Fatal(got)
		}
	}
}
func TestDatedCare(t *testing.T) {
	d := fixture(t)
	now := time.Now().In(zone)
	if e := Plan(d, now); e != nil {
		t.Fatal(e)
	}
	var a Action
	var actor string
	d.QueryRow("select epoch,member.id from home,member").Scan(&a.Epoch, &actor)
	a.ID = token()
	a.Target = "T39"
	a.Kind = "schedule"
	a.Version = 1
	a.From = day(now.AddDate(0, 0, 1))
	a.Rule = &Rule{Kind: "daily", Slots: []string{"07:30", "19:30"}}
	if Apply(d, actor, a) != 200 {
		t.Fatal("save")
	}
	a.ID = token()
	if Apply(d, actor, a) != 409 {
		t.Fatal("stale")
	}
	plans, e := schedules(d, now)
	if e != nil {
		t.Fatal(e)
	}
	count := 0
	for _, p := range plans {
		if p.Task == "T39" {
			count += len(p.Preview)
		}
	}
	if count != 14 {
		t.Fatal(count)
	}
	for range 2 {
		if e = Plan(d, now.AddDate(0, 0, 1)); e != nil {
			t.Fatal(e)
		}
	}
	var old, fresh int
	if e = d.QueryRow(`select count(*) filter(where status='review' and slot in ('ochtend','avond')),count(*) filter(where status='open' and slot in ('07:30','19:30')) from occurrence where schedule_id in(select id from schedule where task_id='T39')`).Scan(&old, &fresh); e != nil || old != 2 || fresh != 2 {
		t.Fatal(e, old, fresh)
	}
}

func TestRotationUsesHouseholdDate(t *testing.T) {
	// Sunday evening in UTC is already Monday at home, after the DST change.
	at := time.Date(2026, 3, 29, 22, 15, 0, 0, time.UTC)
	for _, tc := range []struct {
		end  string
		live bool
	}{{"2026-03-30", false}, {"2026-03-31", true}} {
		t.Run(tc.end, func(t *testing.T) {
			h := household(t)
			if _, err := h.d.Exec("update schedule set starts='2026-03-01',ends_exclusive=?,rotation='alternate',next_person=? where id='T01'", tc.end, h.a); err != nil {
				t.Fatal(err)
			}
			h.add("midnight", 5)
			h.at(h.a, at, Action{Kind: "done", Target: "midnight", Version: 1}, 200)
			want := h.a
			if tc.live {
				want = h.b
			}
			var got string
			if err := h.d.QueryRow("select next_person from schedule where id='T01'").Scan(&got); err != nil || got != want {
				t.Fatalf("next resident = %q, want %q, error %v", got, want, err)
			}
		})
	}
}

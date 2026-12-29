package home

import (
	"testing"
	"time"
)

func TestTimelyWorkEarnsMoreThanDeliberateDelay(t *testing.T) {
	start := time.Date(2027, 1, 1, 0, 0, 0, 0, zone)
	for _, template := range []string{"T01", "T18"} {
		t.Run(template, func(t *testing.T) {
			type result struct{ turns, drops, seeds, catchup int }
			run := func(delayed bool) result {
				h := household(t)
				if _, err := h.d.Exec("delete from occurrence where id='start'"); err != nil {
					t.Fatal(err)
				}
				if _, err := h.d.Exec("update task set enabled=id=?", template); err != nil {
					t.Fatal(err)
				}
				if _, err := h.d.Exec("update schedule set starts=?", day(start)); err != nil {
					t.Fatal(err)
				}
				seen := result{}
				for i := range 63 {
					now := start.AddDate(0, 0, i).Add(22 * time.Hour)
					if err := Plan(h.d, now); err != nil {
						t.Fatal(err)
					}
					age := 0
					if delayed {
						age = 12
					}
					var id string
					var version int
					err := h.d.QueryRow(`select coalesce(max(id),''),coalesce(max(version),0) from occurrence
       where schedule_id=? and status='open' and original_day<=?`, template, day(now.AddDate(0, 0, -age))).Scan(&id, &version)
					if err != nil {
						t.Fatal(err)
					}
					if id != "" {
						h.at(h.a, now, Action{Kind: "done", Target: id, Version: version}, 200)
						seen.turns++
					}
				}
				if err := h.d.QueryRow(`select (select coalesce(sum(units),0) from growth_credit where seat=1),
       (select count(*) from growth_source where boost='inhaal')`).Scan(&seen.drops, &seen.catchup); err != nil {
					t.Fatal(err)
				}
				w, err := wallet(h.d, 1)
				if err != nil {
					t.Fatal(err)
				}
				seen.seeds = w.Earned
				return seen
			}
			timely, delayed := run(false), run(true)
			t.Logf("op tijd %+v, uitgesteld %+v", timely, delayed)
			if delayed.catchup == 0 || delayed.turns >= timely.turns || delayed.drops >= timely.drops || delayed.seeds >= timely.seeds {
				t.Fatal(timely, delayed)
			}
		})
	}
}

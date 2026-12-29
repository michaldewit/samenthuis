//go:build !race

package home

import (
	"testing"
	"time"
)

type economyTurn struct {
	id, actor string
	version   int
}

func TestHouseholdEconomyYear(t *testing.T) {
	start := time.Date(2027, 1, 1, 0, 0, 0, 0, zone)
	for _, rhythm := range []struct {
		name   string
		perDay int
		quiet  bool
	}{
		{"rustig", 2, true}, {"gewoon", 2, false}, {"druk", 4, false},
	} {
		t.Run(rhythm.name, func(t *testing.T) {
			h := household(t)
			var size int
			if err := h.d.QueryRow("select count(*) from task").Scan(&size); err != nil || size != 52 {
				t.Fatal(size, err)
			}
			if _, err := h.d.Exec("delete from occurrence where id='start'; update task set enabled=1"); err != nil {
				t.Fatal(err)
			}
			if _, err := h.d.Exec("update schedule set starts=?", day(start)); err != nil {
				t.Fatal(err)
			}
			if _, err := h.d.Exec("update collection_clock set since=?", start.UnixMilli()); err != nil {
				t.Fatal(err)
			}
			h.at(h.a, start, Action{Kind: "absence", Target: h.a, From: day(start.AddDate(0, 0, 90)), Through: day(start.AddDate(0, 0, 103))}, 200)
			for _, actor := range []string{h.a, h.b} {
				h.at(actor, start, Action{Kind: "absence", Target: actor, From: day(start.AddDate(0, 0, 200)), Through: day(start.AddDate(0, 0, 206))}, 200)
			}
			dates := map[string]int{}
			done, days := 0, 0
			var final time.Time
			for i := range 365 {
				now := start.AddDate(0, 0, i).Add(22 * time.Hour)
				final = now
				if err := Plan(h.d, now); err != nil {
					t.Fatal(i, err)
				}
				if i >= 200 && i <= 206 || rhythm.quiet && i%7 != 2 && i%7 != 5 {
					continue
				}
				rows, err := h.d.Query(`with due as (
      select o.id,coalesce(o.assigned,'') as assigned,o.version, s.task_id,
       row_number() over(partition by s.task_id order by o.due_at,o.rowid) as n
      from occurrence o join schedule s on s.id=o.schedule_id
      where o.status in ('open','review') and o.due_at<=?
    ) select id,assigned,version from due
    where n=1 order by (cast(substr(task_id,2) as integer)+?) % 52 limit ?`, now.UnixMilli(), i*17%52, rhythm.perDay)
				if err != nil {
					t.Fatal(i, err)
				}
				var turns []economyTurn
				for rows.Next() {
					var turn economyTurn
					if err := rows.Scan(&turn.id, &turn.actor, &turn.version); err != nil {
						rows.Close()
						t.Fatal(err)
					}
					turns = append(turns, turn)
				}
				if err := rows.Err(); err != nil {
					rows.Close()
					t.Fatal(err)
				}
				rows.Close()
				if len(turns) > 0 {
					days++
				}
				for _, turn := range turns {
					actor := turn.actor
					if actor == "" {
						actor = []string{h.a, h.b}[done%2]
					}
					if i >= 90 && i <= 103 {
						actor = h.b
					}
					h.at(actor, now, Action{Kind: "done", Target: turn.id, Version: turn.version}, 200)
					done++
				}
				if i%7 == 5 || i == 364 {
					available := map[string]int{}
					shared, err := wallet(h.d, 0)
					if err != nil {
						t.Fatal(err)
					}
					a, err := wallet(h.d, 1)
					if err != nil {
						t.Fatal(err)
					}
					b, err := wallet(h.d, 2)
					if err != nil {
						t.Fatal(err)
					}
					available["personal"] = min(a.Available, b.Available)
					available["shared"] = shared.Available
					rewards, err := h.d.Query("select id,wallet_scope,cost from reward where state='active'")
					if err != nil {
						t.Fatal(err)
					}
					for rewards.Next() {
						var id, scope string
						var price int
						if err := rewards.Scan(&id, &scope, &price); err != nil {
							rewards.Close()
							t.Fatal(err)
						}
						if dates[id] == 0 && available[scope] >= price {
							dates[id] = i + 1
						}
					}
					if err := rewards.Err(); err != nil {
						rewards.Close()
						t.Fatal(err)
					}
					rewards.Close()
				}
			}
			var sun, weeks, late, excused int
			err := h.d.QueryRow(`select
     (select count(*) from growth_credit where seat=0 and rule=1),
     (select count(*) from week_cutting),
     (select count(*) from growth_source where boost='inhaal'),
     (select count(*) from completion where performer=? and received_at>=? and received_at<?)`, h.a, start.AddDate(0, 0, 90).UnixMilli(), start.AddDate(0, 0, 104).UnixMilli()).Scan(&sun, &weeks, &late, &excused)
			if err != nil || excused != 0 {
				t.Fatal(excused, err)
			}
			shared, err := wallet(h.d, 0)
			if err != nil {
				t.Fatal(err)
			}
			a, err := wallet(h.d, 1)
			if err != nil {
				t.Fatal(err)
			}
			b, err := wallet(h.d, 2)
			if err != nil {
				t.Fatal(err)
			}
			if done == 0 || a.Earned+b.Earned == 0 || shared.Earned < sun*seedsPerSun {
				t.Fatal(done, a, b, shared)
			}
			if rhythm.quiet && (weeks >= 52 || a.Earned+b.Earned == 0) {
				t.Fatal("partial work must earn seeds")
			}
			t.Logf("365 dagen: %d taken, %d actieve dagen, %d zon, %d weekstekjes, %d inhaalboosts, zaden Ada/Bo/samen %d/%d/%d, eerste betaalbare meetdagen %v", done, days, sun, weeks, late, a.Earned, b.Earned, shared.Earned, dates)
			if a.Available >= 10 {
				h.at(h.a, final, Action{Kind: "redeem", Target: "film", Version: 1}, 200)
				after, err := wallet(h.d, 1)
				if err != nil || after.Spent != a.Spent+10 {
					t.Fatal(after, err)
				}
			}
			if shared.Available >= 50 {
				order := Action{Kind: "redeem", Target: "eten", Version: 1, ID: token(), Epoch: h.epoch}
				for range 2 {
					if code := applyAt(h.d, h.a, order, final); code != 200 {
						t.Fatal(code)
					}
				}
				var id string
				if err := h.d.QueryRow("select id from redemption where reward='eten' and state='pending'").Scan(&id); err != nil {
					t.Fatal(err)
				}
				held, err := wallet(h.d, 0)
				if err != nil || held.Reserved != 50 || held.Spent != shared.Spent {
					t.Fatal(held, err)
				}
				h.at(h.b, final, Action{Kind: "redemption", Target: id, Title: "accepted", Version: 1}, 200)
				after, err := wallet(h.d, 0)
				if err != nil || after.Spent != 50 || after.Reserved != 0 {
					t.Fatal(after, err)
				}
			} else {
				h.at(h.a, final, Action{Kind: "redeem", Target: "eten", Version: 1}, 409)
			}
			var last economyTurn
			var occurred int64
			err = h.d.QueryRow(`select o.id,c.performer,o.version,c.done_at from completion c join occurrence o on o.id=c.occurrence_id
    where o.chain is null and c.undone_at is null and not exists(select 1 from occurrence newer where newer.schedule_id=o.schedule_id and newer.original_day>o.original_day)
    order by c.received_at desc,c.rowid desc limit 1`).Scan(&last.id, &last.actor, &last.version, &occurred)
			if err != nil {
				t.Fatal(err)
			}
			h.at(last.actor, final, Action{Kind: "undo", Target: last.id, Version: last.version}, 200)
			h.at(last.actor, final, Action{Kind: "done", Target: last.id, Version: last.version + 1, At: occurred}, 200)
			var active int
			if err := h.d.QueryRow("select count(*) from completion where occurrence_id=? and undone_at is null", last.id).Scan(&active); err != nil || active != 1 {
				t.Fatal(active, err)
			}
			h.at(h.a, final, Action{Kind: "extra", Target: "T35"}, 200)
			var wash string
			var version int
			if err := h.d.QueryRow("select id,version from occurrence where schedule_id='T35' and status='open' order by rowid desc limit 1").Scan(&wash, &version); err != nil {
				t.Fatal(err)
			}
			h.at(h.a, final, Action{Kind: "done", Target: wash, Version: version}, 200)
			beforeCorrection, err := wallet(h.d, 1)
			if err != nil {
				t.Fatal(err)
			}
			one, zero := 1, 0
			h.at(h.a, final, Action{Kind: "correct", Target: wash, Version: version + 1, Minutes: &one, Other: &zero}, 200)
			afterCorrection, err := wallet(h.d, 1)
			if err != nil || afterCorrection != beforeCorrection {
				t.Fatal(beforeCorrection, afterCorrection, err)
			}

		})
	}
}

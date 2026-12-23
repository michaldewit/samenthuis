//go:build !race

package home

import (
	"testing"
	"time"
)

func TestVitalityCalendarSimulation(t *testing.T) {
	start := time.Date(2027, 1, 1, 0, 0, 0, 0, zone)
	for _, pattern := range []string{"regelmatig", "inhaalritme", "afwezig"} {
		t.Run(pattern, func(t *testing.T) {
			h := household(t)
			if _, err := h.d.Exec("delete from occurrence where id='start'"); err != nil {
				t.Fatal(err)
			}
			if _, err := h.d.Exec("update task set enabled=(id in ('T01','T05','T19'))"); err != nil {
				t.Fatal(err)
			}
			if _, err := h.d.Exec("update schedule set starts=?", day(start)); err != nil {
				t.Fatal(err)
			}
			if _, err := h.d.Exec("update collection_clock set since=?", start.UnixMilli()); err != nil {
				t.Fatal(err)
			}
			for _, who := range []string{h.a, h.b} {
				h.at(who, start, Action{Kind: "growthPreference", Target: "personal", Enabled: true}, 200)
				h.at(who, start, Action{Kind: "growthPreference", Target: "shared", Enabled: true}, 200)
				if pattern == "afwezig" {
					h.at(who, start, Action{Kind: "absence", Target: who, From: day(start), Through: day(start.AddDate(0, 0, 364))}, 200)
				}
			}
			minimum, confirmed := 100, 0
			unlocked := map[string]int{}
			for i := range 365 {
				now := start.AddDate(0, 0, i).Add(22 * time.Hour)
				if err := Plan(h.d, now); err != nil {
					t.Fatal(i, err)
				}
				if pattern == "regelmatig" || pattern == "inhaalritme" && i%6 == 5 {
					rows, err := h.d.Query("select id,assigned,version from occurrence where status in ('open','review') and due_at<=? and assigned is not null", now.UnixMilli())
					if err != nil {
						t.Fatal(err)
					}
					type work struct {
						id, who string
						version int
					}
					var open []work
					for rows.Next() {
						var w work
						if err = rows.Scan(&w.id, &w.who, &w.version); err != nil {
							rows.Close()
							t.Fatal(err)
						}
						open = append(open, w)
					}
					rows.Close()
					for _, w := range open {
						h.at(w.who, now, Action{Kind: "done", Target: w.id, Version: w.version}, 200)
						confirmed++
					}
				}
				v, err := plantVitality(h.d, 0, start.UnixMilli(), now)
				if err != nil || v.Score < 0 || v.Score > 100 || v.State == "dead" {
					t.Fatal(i, v, err)
				}
				minimum = min(minimum, v.Score)
				var mature int
				if err := h.d.QueryRow("select (select count(*) from cutting)+(select count(*) from week_cutting)").Scan(&mature); err != nil {
					t.Fatal(err)
				}
				chapters, err := worldProgress(h.d, mature)
				if err != nil {
					t.Fatal(err)
				}
				for _, chapter := range chapters {
					if chapter.Unlocked && unlocked[chapter.ID] == 0 {
						unlocked[chapter.ID] = i + 1
					} else if !chapter.Unlocked && unlocked[chapter.ID] > 0 {
						t.Fatal("hoofdstuk opnieuw vergrendeld", chapter.ID)
					}
				}
				if i == 364 {
					t.Logf("hoofdstukdagen %v, volgroeid %d", unlocked, mature)
					t.Logf("365 dagen, %d bevestigingen, laagste %d, slot %d", confirmed, minimum, v.Score)
				}
			}
			if pattern == "regelmatig" && (unlocked["daktuin"] < 275 || unlocked["daktuin"] > 365) ||
				pattern == "afwezig" && len(unlocked) != 1 {
				t.Fatal("hoofdstuktempo", unlocked)
			}
			if pattern == "regelmatig" && (minimum != 100 || confirmed == 0) || pattern == "afwezig" && (minimum != 100 || confirmed != 0) || pattern == "inhaalritme" && (minimum == 100 || confirmed == 0) {
				t.Fatalf("%s: %d bevestigingen, minimum %d", pattern, confirmed, minimum)
			}
		})
	}
}

package home

import (
	"database/sql"
	"fmt"
	"path/filepath"
	"testing"
	"time"
)

func (h *family) at(actor string, clock time.Time, action Action, want int) {
	h.t.Helper()
	action.Epoch = h.epoch
	if action.ID == "" {
		action.ID = token()
	}
	if action.Version == 0 {
		action.Version = 1
	}
	for range 2 {
		if code := applyAt(h.d, actor, action, clock); code != want {
			h.t.Fatalf("%s: response %d, want %d", action.Kind, code, want)
		}
	}
}

func (h *family) duty(who, id string, due time.Time) {
	h.t.Helper()
	if _, err := h.d.Exec(`insert into occurrence
 (id,schedule_id,original_day,slot,due_at,planned,assigned,snapshot) values
 (?,'T01',?,?,?, ?,?, '{"minutes":8}')`,
		id, day(due), id+"-slot", due.UnixMilli(), who, who); err != nil {
		h.t.Fatal(err)
	}
}

func TestVitalityOptInAndReconciliation(t *testing.T) {
	h := household(t)
	start := time.Date(2027, 3, 26, 8, 0, 0, 0, zone)
	due := start.Add(time.Hour)
	late := due.Add(vitalityGrace + time.Hour)
	h.duty(h.a, "due-a", due)
	h.duty(h.a, "due-b", due.Add(time.Hour))
	climate, err := readGrowthClimate(h.d, 1, true, late)
	if err != nil || climate.Personal != nil || climate.Shared != nil || climate.Cat != nil {
		t.Fatal(climate, err)
	}
	h.at(h.a, start, Action{Kind: "growthPreference", Target: "personal", Enabled: true}, 200)
	h.at(h.a, start, Action{Kind: "growthPreference", Target: "shared", Enabled: true}, 200)
	climate, err = readGrowthClimate(h.d, 1, true, late)
	if err != nil || climate.Shared != nil || climate.Personal.Score != 88 {
		t.Fatal(climate, err)
	}
	h.at(h.b, start, Action{Kind: "growthPreference", Target: "shared", Enabled: true}, 200)
	climate, err = readGrowthClimate(h.d, 2, true, late)
	if err != nil || climate.Shared.Score != 88 || climate.Personal != nil {
		t.Fatal(climate, err)
	}

	// An action confirmed after the deadline but done offline before grace.
	h.at(h.a, late, Action{Kind: "done", Target: "due-a", At: due.UnixMilli()}, 200)
	h.at(h.a, late, Action{Kind: "done", Target: "due-b", At: due.Add(time.Hour).UnixMilli()}, 200)
	healthy, err := plantVitality(h.d, 1, start.UnixMilli(), late)
	if err != nil || healthy.Score != 100 {
		t.Fatal(healthy, err)
	}
	h.at(h.a, late, Action{Kind: "undo", Target: "due-a", Version: 2}, 200)
	worse, err := plantVitality(h.d, 1, start.UnixMilli(), late)
	if err != nil || worse.Score != 88 {
		t.Fatal(worse, err)
	}
	h.at(h.a, late, Action{Kind: "done", Target: "due-a", Version: 3}, 200)
	healthy, err = plantVitality(h.d, 1, start.UnixMilli(), late)
	if err != nil || healthy.Score != 100 {
		t.Fatal(healthy, err)
	}
	h.at(h.b, late, Action{Kind: "growthPreference", Target: "shared"}, 200)
	climate, err = readGrowthClimate(h.d, 1, true, late)
	if err != nil || climate.Shared != nil || !climate.PersonalOptIn {
		t.Fatal(climate, err)
	}
}

func TestVitalityReassignmentAbsenceAndGrace(t *testing.T) {
	h := household(t)
	start := time.Date(2027, 10, 29, 8, 0, 0, 0, zone)
	due := start.Add(time.Hour)
	now := due.Add(45 * time.Hour)
	for _, id := range []string{"taken", "later", "away"} {
		h.duty(h.a, id, due)
	}
	h.at(h.b, due.Add(time.Hour), Action{Kind: "take", Target: "taken"}, 200)
	h.at(h.a, due.Add(time.Hour), Action{Kind: "later", Target: "later"}, 200)
	h.at(h.a, start, Action{Kind: "absence", Target: h.a, From: day(due.Add(vitalityGrace)), Through: day(now)}, 200)
	for _, seat := range []int{0, 1, 2} {
		p, err := plantVitality(h.d, seat, start.UnixMilli(), now)
		if err != nil || p.Score != 100 {
			t.Fatal(seat, p, err)
		}
	}
}

func TestVitalityCriticalAndNoInactivityDamage(t *testing.T) {
	start := time.Date(2027, 3, 24, 8, 0, 0, 0, zone)
	var events []vitalityEvent
	for i := range 10 {
		at := start.AddDate(0, 0, i).UnixMilli()
		events = append(events, vitalityEvent{at, -12}, vitalityEvent{at + 300_000, -12})
	}
	p := scoreVitality(events)
	if p.Score != 0 || p.State != "critical" || p.RecoverUntil-p.CriticalSince != vitalityWarning.Milliseconds() {
		t.Fatal(p)
	}
	if quiet := scoreVitality(nil); quiet.Score != 100 || quiet.State != "healthy" {
		t.Fatal(quiet)
	}
}

func TestVitalityRestoreFromTen(t *testing.T) {
	h := household(t)
	var source string
	h.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&source)
	if _, err := h.d.Exec("drop table growth_preference; pragma user_version=10"); err != nil {
		t.Fatal(err)
	}
	target := filepath.Join(t.TempDir(), "legacy.db")
	if err := Copy(source, target, false); err != nil {
		t.Fatal(err)
	}
	d, err := Open(target)
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	v, err := readGrowthClimate(d, 1, true, time.Now())
	if err != nil || v.Personal != nil || v.Shared != nil || v.Cat != nil {
		t.Fatal(v, err)
	}
}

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
			for _, who := range []string{h.a, h.b} {
				h.at(who, start, Action{Kind: "growthPreference", Target: "personal", Enabled: true}, 200)
				h.at(who, start, Action{Kind: "growthPreference", Target: "shared", Enabled: true}, 200)
				if pattern == "afwezig" {
					h.at(who, start, Action{Kind: "absence", Target: who, From: day(start), Through: day(start.AddDate(0, 0, 364))}, 200)
				}
			}
			minimum, confirmed := 100, 0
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
				if i == 364 {
					t.Logf("365 dagen, %d bevestigingen, laagste %d, slot %d", confirmed, minimum, v.Score)
				}
			}
			if pattern == "regelmatig" && (minimum != 100 || confirmed == 0) || pattern == "afwezig" && (minimum != 100 || confirmed != 0) || pattern == "inhaalritme" && (minimum == 100 || confirmed == 0) {
				t.Fatal(fmt.Sprint(pattern, confirmed, minimum))
			}
		})
	}
}

func TestCatCatalogueAndPreferences(t *testing.T) {
	if catCatalogueError != nil {
		t.Fatal(catCatalogueError)
	}
	var count int
	for _, r := range catRules {
		count += len(r.Lines)
	}
	if count != 98 {
		t.Fatal(count)
	}
	if _, err := loadCatCatalogue(`{"version":1,"rules":[]}`); err == nil {
		t.Fatal("lege catalogus")
	}
	h := household(t)
	now := time.Date(2027, 7, 10, 12, 0, 0, 0, zone)
	h.at(h.a, now, Action{Kind: "growthPreference", Target: "cat", Quantity: "droog"}, 200)
	a, err := readGrowthClimate(h.d, 1, true, now)
	if err != nil || a.Cat == nil || a.Cat.Pose != "sleeping" || a.Personal != nil {
		t.Fatal(a, err)
	}
	b, err := readGrowthClimate(h.d, 2, true, now)
	if err != nil || b.Cat != nil {
		t.Fatal(b, err)
	}
	hits := map[string]int64{"quiet": now.UnixMilli(), "done": now.UnixMilli(), "together": now.UnixMilli(), "critical": now.UnixMilli()}
	x := selectCat("mild", hits, now)
	y := selectCat("mild", hits, now.Add(time.Minute))
	if x == nil || x.Pose != "dramatic" || y == nil || *x != *y || selectCat("uit", hits, now) != nil {
		t.Fatal(x, y)
	}
	if err = h.d.QueryRow("select 1 where exists(select 1 from growth_preference where seat=2)").Scan(new(int)); err != sql.ErrNoRows {
		t.Fatal(err)
	}
}

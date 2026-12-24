package home

import (
	"encoding/json"
	"os"
	"testing"
	"time"
)

func TestCloudReplayAndCarry(t *testing.T) {
	h := household(t)
	original := time.Date(2027, 3, 28, 0, 0, 0, 0, zone)
	for cloudOn(original).ID != "stapel" {
		original = original.AddDate(0, 0, 1)
	}
	insert := func(id string, shift time.Duration) {
		t.Helper()
		_, err := h.d.Exec(`insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,'T01',?,'08:00',?,json_object('minutes',8))`, id, day(original), slotTime(original, "08:00").Add(shift).UnixMilli())
		if err != nil {
			t.Fatal(err)
		}
	}
	insert("wolken", 0)
	at := original.Add(13 * time.Hour)
	forecast, err := occurrenceCloud(h.d, "wolken", at)
	if err != nil || forecast.ID != "stapel" || boosted(5, forecast) != 6 {
		t.Fatal(forecast, err)
	}
	a := Action{ID: token(), Epoch: h.epoch, Version: 1, Target: "wolken", Kind: "done"}
	for range 2 {
		if code := applyAt(h.d, h.a, a, at); code != 200 {
			t.Fatal(code)
		}
	}
	if got := h.garden(h.a).Plants[1].Total; got != 6 {
		t.Fatal(got)
	}
	if code := applyAt(h.d, h.a, Action{ID: token(), Epoch: h.epoch, Kind: "undo", Version: 2, Target: "wolken"}, at.Add(time.Minute)); code != 200 {
		t.Fatal(code)
	}
	a.ID = token()
	a.Version = 3
	if code := applyAt(h.d, h.a, a, at.AddDate(0, 0, 10)); code != 200 {
		t.Fatal(code)
	}
	if got := h.garden(h.a).Plants[1].Total; got != 6 {
		t.Fatal(got)
	}

	if _, err = h.d.Exec("update occurrence set due_at=due_at+86400000 where id='wolken'"); err != nil {
		t.Fatal(err)
	}
	saved, err := occurrenceCloud(h.d, "wolken", at.AddDate(0, 0, 10))
	if err != nil || saved.ID != "stapel" {
		t.Fatal(saved, err)
	}
	if _, err = h.d.Exec(`insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot)
 values('uitgesteld','T01',?,'09:00',?,json_object('minutes',8))`, day(original), slotTime(original, "09:00").AddDate(0, 0, 1).UnixMilli()); err != nil {
		t.Fatal(err)
	}
	postponed, err := occurrenceCloud(h.d, "uitgesteld", at.AddDate(0, 0, 10))
	if err != nil || postponed.ID != "" {
		t.Fatal(postponed, err)
	}
}

func TestCaughtUpAfterAbsence(t *testing.T) {
	h := household(t)
	original := time.Date(2027, 10, 31, 0, 0, 0, 0, zone)
	for cloudFor(original, "Keuken", 20).ID != "" {
		original = original.AddDate(0, 0, 1)
	}
	at := original.AddDate(0, 0, 10)
	if _, err := h.d.Exec(`insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot)
 values('inhalen','T01',?,'02:30',?,json_object('minutes',20))`, day(original), slotTime(original, "02:30").UnixMilli()); err != nil {
		t.Fatal(err)
	}
	late, err := occurrenceCloud(h.d, "inhalen", at)
	if err != nil || late.ID != "inhaal" || boosted(10, late) != 12 {
		t.Fatalf("id=%q percent=%d drops=%d err=%v", late.ID, late.Percent, boosted(10, late), err)
	}
	if _, err := h.d.Exec("insert into absence values('vakantie',?,?,?)", h.a, day(original), day(original.AddDate(0, 0, 1))); err != nil {
		t.Fatal(err)
	}
	late, err = occurrenceCloud(h.d, "inhalen", at)
	if err != nil || late.ID != "" {
		t.Fatal(late, err)
	}
	if cloudOn(original).ID != cloudOn(original.Add(4*time.Hour)).ID {
		t.Fatal("Amsterdamse dag veranderde bij klokwissel")
	}
	if _, err = h.d.Exec("delete from absence where id='vakantie'"); err != nil {
		t.Fatal(err)
	}
	a := Action{ID: token(), Epoch: h.epoch, Version: 1, Kind: "done", Target: "inhalen"}
	if code := applyAt(h.d, h.a, a, at); code != 200 {
		t.Fatal(code)
	}
	if got := h.garden(h.a).Plants[1].Total; got != 12 {
		t.Fatalf("confirmed catch-up = %d", got)
	}

}

func TestCloudCatalogueYear(t *testing.T) {
	var catalogue struct {
		Tasks []struct {
			Category string
			Minutes  int
			Rule     Rule
		}
	}
	raw, err := os.ReadFile("../../data/taken.nl.json")
	if err != nil {
		t.Fatal(err)
	}
	if err = json.Unmarshal(raw, &catalogue); err != nil {
		t.Fatal(err)
	}
	start := time.Date(2026, 1, 1, 0, 0, 0, 0, zone)
	totals := map[string]int{}
	for _, cadence := range []int{1, 2, 4} {
		base, total := 0, 0
		for i := range 365 {
			date := start.AddDate(0, 0, i)
			totals[cloudOn(date).ID]++
			for _, task := range catalogue.Tasks {
				if i%cadence != 0 || !matches(task.Rule, start, date.AddDate(0, 0, -cadence), date) {
					continue
				}
				n := drops(task.Minutes)
				b := boosted(n, cloudFor(date, task.Category, task.Minutes))
				if b >= 2*n || 4*b > 5*n {
					t.Fatal(n, b)
				}
				base += n
				total += b
			}
		}
		if base == 0 || 100*(total-base) > 15*base {
			t.Fatal(cadence, base, total)
		}
		t.Logf("365 dagen, ritme %d: %d → %d druppels, %d → %d zaden met 20 druppels per zaad", cadence, base, total, base/20, total/20)
	}
	if len(totals) != 5 {
		t.Fatal(totals)
	}
	for i, p := range map[int]int{2: 0, 4: 110, 6: 115, 8: 120, 90: 120} {
		e := catchup(Rule{Kind: "daily"}, start, start, start.AddDate(0, 0, i), "")
		if e.Percent != p {
			t.Fatal(i, e)
		}
	}
	if e := catchup(Rule{Kind: "daily"}, start, start, start.AddDate(0, 0, 30), day(start.AddDate(0, 0, 1))); e.ID != "" {
		t.Fatal(e)
	}
}

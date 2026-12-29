package home

import (
	"encoding/json"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"
)

func TestConcurrent(t *testing.T) {
	d := fixture(t)
	var a Action
	var x, y string
	if e := d.QueryRow("select epoch,(select id from member where seat=1),(select id from member where seat=2) from home").Scan(&a.Epoch, &x, &y); e != nil {
		t.Fatal(e)
	}
	a.ID = "a"
	a.Target = "start"
	a.Kind = "done"
	a.Version = 1
	if _, e := d.Exec("create trigger fail before insert on receipt begin select raise(abort,'test');end"); e != nil {
		t.Fatal(e)
	}
	if Apply(d, x, a) != 503 {
		t.Fatal("rollback")
	}
	d.Exec("drop trigger fail")
	ch := make(chan int, 2)
	for _, who := range []string{x, y} {
		go func() {
			code := Apply(d, who, a)
			if Apply(d, who, a) != code {
				t.Error("replay")
			}
			ch <- code
		}()
	}
	if (<-ch)+(<-ch) != 609 {
		t.Fatal("conflict")
	}
	var mins, rev int
	if e := d.QueryRow("select sum(minutes),rev from effort,home").Scan(&mins, &rev); e != nil || mins != 8 || rev != 1 {
		t.Fatal(e, mins, rev)
	}
	a.Version++
	if Apply(d, x, a) != 409 {
		t.Fatal("hergebruik")
	}
}
func TestShopping(t *testing.T) {
	d := fixture(t)
	var actor, epoch string
	d.QueryRow("select member.id,epoch from member,home").Scan(&actor, &epoch)
	add := Action{ID: token(), Kind: "add", Epoch: epoch, Target: "Melk", Quantity: "1"}
	if Apply(d, actor, add) != 200 {
		t.Fatal("add")
	}
	other := add
	other.Quantity = "2"
	other.ID = token()
	if Apply(d, actor, other) != 409 {
		t.Fatal("hoeveelheid")
	}
	buy := Action{ID: token(), Kind: "buy", Version: 1, Epoch: epoch}
	d.QueryRow("select id from grocery").Scan(&buy.Target)
	if Apply(d, actor, buy) != 200 {
		t.Fatal("buy")
	}
	other.ID = token()
	buy.ID = token()
	if Apply(d, actor, other) != 200 || Apply(d, actor, buy) != 409 {
		t.Fatal("oude aankoop")
	}
	other.Epoch = "oud"
	if Apply(d, actor, other) != 409 {
		t.Fatal("epoch")
	}
}

func TestShoppingSurvivesBrokenGrowthProjection(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec("drop table week_cutting"); err != nil {
		t.Fatal(err)
	}
	h.act(h.a, Action{Kind: "add", Target: "Havermelk", Quantity: "1"})
	var id string
	var version int
	if err := h.d.QueryRow("select id,version from grocery where label='Havermelk'").Scan(&id, &version); err != nil {
		t.Fatal(err)
	}
	h.act(h.b, Action{Kind: "buy", Target: id, Version: version})
}

func TestCoreSnapshotSurvivesBrokenGrowthProjection(t *testing.T) {
	h := household(t)
	h.add("room-fixture", 5)
	if _, err := h.d.Exec("drop table week_cutting; drop table growth_credit"); err != nil {
		t.Fatal(err)
	}
	w := httptest.NewRecorder()
	snapshot(h.d)(w, httptest.NewRequest("GET", "/api/v1/snapshot", nil), Session{Actor: h.a}, "")
	var result struct {
		Garden            *Garden
		GrowthUnavailable bool
		Tasks             []struct {
			ID      string
			RoomIDs []string
		}
		Session Session
	}
	if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &result) != nil ||
		result.Garden != nil || !result.GrowthUnavailable || len(result.Tasks) == 0 || result.Session.Epoch != h.epoch {
		t.Fatalf("core snapshot after optional failure: %d", w.Code)
	}
	for _, task := range result.Tasks {
		if task.ID == "room-fixture" && len(task.RoomIDs) == 1 && task.RoomIDs[0] == "keuken" {
			return
		}
	}
	t.Fatal("missing semantic room ID in the core snapshot")

}

func BenchmarkHouseholdSnapshot(b *testing.B) {
	d := fixture(b)
	var actor string
	if err := d.QueryRow("select id from member where seat=1").Scan(&actor); err != nil {
		b.Fatal(err)
	}
	if _, err := d.Exec(`with recursive days(n) as (select 1 union all select n+1 from days where n<600)
insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot)
select 'bench-'||n,'T01',date('now','-'||n||' days'),'12:00',unixepoch(date('now','-'||n||' days')||' 12:00')*1000,json_object('minutes',5)
from days`); err != nil {
		b.Fatal(err)
	}
	req := httptest.NewRequest("GET", "/api/v1/snapshot", nil)
	handler := snapshot(d)
	for _, mode := range []struct {
		name    string
		visible bool
	}{{"enabled", true}, {"disabled", false}} {
		b.Run(mode.name, func(b *testing.B) {
			if _, err := d.Exec("update plant set visible=?", mode.visible); err != nil {
				b.Fatal(err)
			}
			b.ResetTimer()
			for range b.N {
				recorder := httptest.NewRecorder()
				handler(recorder, req, Session{Actor: actor}, "")
				if recorder.Code != 200 {
					b.Fatalf("snapshot: %d", recorder.Code)
				}
			}
		})
	}
}

func TestCompletionSurvivesBrokenMilestoneProjection(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec("alter table week_cutting rename to saved_week_cutting"); err != nil {
		t.Fatal(err)
	}
	now := time.Date(2027, 4, 5, 12, 0, 0, 0, zone)
	old := now.AddDate(0, 0, -7)
	if _, err := h.d.Exec("update schedule set starts=?,ends_exclusive=null,rule=json_object('kind','manual')", day(now)); err != nil {
		t.Fatal(err)
	}
	if _, err := h.d.Exec("update occurrence set original_day=?,slot='12:00',planned=? where id='start'", day(old), h.a); err != nil {
		t.Fatal(err)
	}
	action := Action{ID: token(), Epoch: h.epoch, Version: 1, Kind: "done", Target: "start", At: old.UnixMilli()}
	for range 2 {
		if got := applyAt(h.d, h.a, action, now); got != 200 {
			t.Fatalf("completion and replay: %d", got)
		}
	}
	var count, units int
	if err := h.d.QueryRow("select count(*) from completion where occurrence_id='start'").Scan(&count); err != nil || count != 1 {
		t.Fatalf("confirmed completion = %d, error %v", count, err)
	}
	if err := h.d.QueryRow("select units from growth_credit where source='start' and seat=1").Scan(&units); err != nil || units != 5 {
		t.Fatalf("direct growth = %d, error %v", units, err)
	}
	if _, err := h.d.Exec("alter table saved_week_cutting rename to week_cutting"); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := Plan(h.d, now); err != nil {
			t.Fatal(err)
		}
	}
	if err := h.d.QueryRow("select count(*) from week_cutting where week=?", day(old)).Scan(&count); err != nil || count != 1 {
		t.Fatalf("recovered week cutting = %d, error %v", count, err)
	}
}

func TestPlantSettingsSurviveBrokenArchive(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec("alter table plant_archive_warning rename to saved_archive_warning"); err != nil {
		t.Fatal(err)
	}
	name := Action{ID: token(), Epoch: h.epoch, Kind: "renamePlant", Target: "self", Title: "Kleine Pilea", Version: 1}
	for range 2 {
		if got := Apply(h.d, h.a, name); got != 200 {
			t.Fatalf("rename and replay: %d", got)
		}
	}
	var title string
	var version int
	if err := h.d.QueryRow("select name,version from plant where seat=1").Scan(&title, &version); err != nil || title != name.Title || version != 2 {
		t.Fatalf("plant = %q, version %d, error %v", title, version, err)
	}
}

func TestCompletionSurvivesBrokenGrowthCredit(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec(`create trigger broken_credit before insert on growth_credit begin select raise(abort,'fixture'); end`); err != nil {
		t.Fatal(err)
	}
	a := Action{ID: token(), Epoch: h.epoch, Kind: "done", Target: "start", Version: 1}
	for range 2 {
		if got := Apply(h.d, h.a, a); got != 200 {
			t.Fatalf("completion and replay: %d", got)
		}
	}
	if _, err := wallet(h.d, 1); err != errGrowthPending {
		t.Fatalf("wallet safety during repair: %v", err)
	}
	undo := Action{ID: token(), Epoch: h.epoch, Kind: "undo", Target: "start", Version: 2}
	if got := Apply(h.d, h.a, undo); got != 200 {
		t.Fatalf("undo before projection: %d", got)
	}
	a.ID, a.Version = token(), 3
	if got := Apply(h.d, h.a, a); got != 200 {
		t.Fatalf("redo before projection: %d", got)
	}
	var minutes int
	if err := h.d.QueryRow("select sum(e.minutes) from effort e join completion c on c.id=e.completion_id where c.undone_at is null").Scan(&minutes); err != nil || minutes != 8 {
		t.Fatalf("effort: %d %v", minutes, err)
	}
	backup := filepath.Join(t.TempDir(), "pending.db")
	if _, err := h.d.Exec("vacuum into ?", backup); err != nil {
		t.Fatal(err)
	}
	restored := filepath.Join(t.TempDir(), "restored.db")
	if err := Copy(backup, restored, true); err != nil {
		t.Fatal(err)
	}
	d, err := Open(restored)
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	if err := checkGrowthCurrent(d); err != errGrowthPending {
		t.Fatalf("pending after restore: %v", err)
	}
	if _, err := d.Exec("drop trigger broken_credit"); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := Plan(d, time.Now()); err != nil {
			t.Fatal(err)
		}
	}
	var count, drops int
	if err := d.QueryRow("select count(*),sum(units) from growth_credit where source='start'").Scan(&count, &drops); err != nil || count != 1 || drops != 5 {
		t.Fatalf("credits: %d %d %v", count, drops, err)
	}
}

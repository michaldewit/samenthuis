package home

import (
	"database/sql"
	"path/filepath"
	"testing"
	"time"
)

func assertConfirmedEffectSource(t *testing.T, d *sql.DB, a Action) {
	t.Helper()
	var count int
	err := d.QueryRow(`select count(*) from receipt r
 join completion c on c.occurrence_id=? and c.undone_at is null
 join effort e on e.completion_id=c.id join growth_source g on g.completion_id=c.id
 where r.action_id=? and r.http_code=200 and e.minutes>0`, a.Target, a.ID).Scan(&count)
	if err != nil || count != 1 {
		t.Fatalf("receipt, effort and stable source: %d %v", count, err)
	}
}

func restoreEffectFixture(t *testing.T, d *sql.DB) *sql.DB {
	t.Helper()
	var source string
	if err := d.QueryRow("select file from pragma_database_list where name='main'").Scan(&source); err != nil {
		t.Fatal(err)
	}
	backup := filepath.Join(t.TempDir(), "backup.db")
	if err := Copy(source, backup, false); err != nil {
		t.Fatal(err)
	}
	target := filepath.Join(t.TempDir(), "restored.db")
	if err := Copy(backup, target, true); err != nil {
		t.Fatal(err)
	}
	restored, err := Open(target)
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { restored.Close() })
	return restored
}

func TestCompletionSurvivesBrokenProjectAward(t *testing.T) {
	h := household(t)
	h.add("project-pending", 10)
	h.act(h.a, Action{Kind: "project", Target: "new", Title: "Keuken opruimen", Targets: []string{"start", "project-pending"}})
	h.act(h.a, Action{Kind: "done", Target: "start"})
	if _, err := h.d.Exec(`create trigger fail_optional before insert on decoration
 when new.item like 'project-%' begin select raise(abort,'fixture'); end`); err != nil {
		t.Fatal(err)
	}
	a := Action{Kind: "done", Target: "project-pending", Version: 1, ID: token(), Epoch: h.epoch}
	for range 2 {
		if code := Apply(h.d, h.b, a); code != 200 {
			t.Fatal("completion and replay:", code)
		}
	}
	assertConfirmedEffectSource(t, h.d, a)
	var count int
	if err := h.d.QueryRow("select count(*) from garden_project where awarded is not null").Scan(&count); err != nil || count != 0 {
		t.Fatal(count, err)
	}
	restored := restoreEffectFixture(t, h.d)
	if _, err := restored.Exec("drop trigger fail_optional"); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := Plan(restored, time.Now()); err != nil {
			t.Fatal(err)
		}
	}
	assertConfirmedEffectSource(t, restored, a)
	if err := restored.QueryRow("select count(*) from decoration where item like 'project-%'").Scan(&count); err != nil || count != 1 {
		t.Fatal(count, err)
	}
}

func TestCompletionSurvivesBrokenArchiveReconciliation(t *testing.T) {
	f := archiveHouse(t)
	f.action(f.a, "personal", "preference", true, 200)
	f.action(f.a, "personal", "warning", false, 200)
	f.now = f.now.Add(48 * time.Hour)
	f.report(f.a, "empty")
	f.report(f.b, "empty")
	f.action(f.a, "personal", "confirm", false, 200)
	f.archived(1, true)
	f.exec(`create trigger fail_optional before update on active_plant_archive begin select raise(abort,'fixture'); end`)
	a := Action{Kind: "done", Target: "archive0", Version: 1, ID: token(), Epoch: f.epoch, At: f.firstDue.UnixMilli()}
	for range 2 {
		if code := applyAt(f.d, f.a, a, f.now); code != 200 {
			t.Fatal("completion and replay:", code)
		}
	}
	assertConfirmedEffectSource(t, f.d, a)
	f.archived(1, true)
	restored := restoreEffectFixture(t, f.d)
	if _, err := restored.Exec("drop trigger fail_optional"); err != nil {
		t.Fatal(err)
	}
	for range 2 {
		if err := Plan(restored, f.now); err != nil {
			t.Fatal(err)
		}
	}
	var reason string
	if err := restored.QueryRow("select restore_reason from active_plant_archive").Scan(&reason); err != nil || reason != "recovery" {
		t.Fatal(reason, err)
	}
	assertConfirmedEffectSource(t, restored, a)
}

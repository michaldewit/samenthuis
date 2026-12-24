package home

import (
	"fmt"
	"path/filepath"
	"testing"
	"time"
)

type archiveFixture struct {
	*family
	now, firstDue time.Time
}

func archiveHouse(t *testing.T) archiveFixture {
	h := household(t)
	start := time.Date(2027, 1, 3, 9, 0, 0, 0, zone)
	f := archiveFixture{h, start.AddDate(0, 0, 12), start.Add(time.Hour)}
	for _, actor := range []string{h.a, h.b} {
		f.exec("insert into session values(?,?,?,?,?)", actor, actor, "synthetic", f.now.AddDate(0, 1, 0).Unix(), f.now.Unix())
		for _, target := range []string{"personal", "shared"} {
			h.at(actor, start, Action{Kind: "growthPreference", Target: target, Enabled: true}, 200)
		}
	}
	for i := range 9 {
		h.duty(h.a, fmt.Sprintf("archive%d", i), f.firstDue.AddDate(0, 0, i))
	}
	f.report(h.a, "empty")
	f.report(h.b, "empty")
	return f
}

func (f archiveFixture) exec(query string, args ...any) {
	f.t.Helper()
	if _, err := f.d.Exec(query, args...); err != nil {
		f.t.Fatal(err)
	}
}

func (f archiveFixture) report(actor, state string) {
	f.t.Helper()
	f.exec(`insert into sync_device select ?,?, ?,epoch,rev,? from home where true
	  on conflict(actor,device) do update set seen_at=excluded.seen_at, epoch=excluded.epoch,
	  revision=excluded.revision,queue_state=excluded.queue_state`, actor, actor, f.now.Unix(), state)
	f.exec("insert or ignore into sync_session values(?,?,?)", actor, actor, actor)
}

func (f archiveFixture) action(actor, target, operation string, enabled bool, want int) Action {
	f.t.Helper()
	var rev int
	if err := f.d.QueryRow("select rev from home").Scan(&rev); err != nil {
		f.t.Fatal(err)
	}
	a := Action{Kind: "vitalityArchive", Target: target, Version: rev + 1, Quantity: operation,
		Enabled: enabled, ID: token(), Epoch: f.epoch}
	for range 2 {
		if got := applySession(f.d, actor, a, f.now, actor); got != want {
			f.t.Fatalf("%s %s = %d, want %d at %s", target, operation, got, want, f.now)
		}
	}
	return a
}

func (f archiveFixture) archived(seat int, want bool) {
	f.t.Helper()
	var actual bool
	err := f.d.QueryRow(`select exists(select 1 from active_plant_archive where seat=? and restored_at is null)`, seat).Scan(&actual)
	if err != nil || actual != want {
		f.t.Fatal("archived", seat, actual, want, err)
	}
}

func TestActiveArchiveRecoversAfterLateSync(t *testing.T) {
	f := archiveHouse(t)
	f.action(f.a, "personal", "warning", false, 409)
	f.action(f.a, "personal", "preference", true, 200)
	f.action(f.a, "personal", "warning", false, 200)
	f.now = f.now.Add(48*time.Hour - time.Millisecond)
	f.report(f.a, "empty")
	f.report(f.b, "empty")
	f.action(f.a, "personal", "confirm", false, 409)
	f.now = f.now.Add(time.Millisecond)
	f.report(f.b, "conflict")
	f.action(f.a, "personal", "confirm", false, 409)
	f.report(f.b, "empty")
	f.exec("insert into session values('legacy',?,'synthetic',?,?)", f.a, f.now.Add(time.Hour).Unix(), f.now.Unix())
	f.action(f.a, "personal", "confirm", false, 409)
	f.exec("delete from session where token='legacy'")
	f.now = f.now.Add(time.Minute)
	f.action(f.a, "personal", "confirm", false, 409)
	f.report(f.a, "empty")
	f.report(f.b, "empty")
	f.action(f.a, "personal", "confirm", false, 200)
	f.archived(1, true)

	var source string
	if err := f.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&source); err != nil {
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
	db, err := Open(target)
	if err != nil {
		t.Fatal(err)
	}
	defer db.Close()
	var count int
	if err = db.QueryRow("select count(*) from active_plant_archive where restored_at is null").Scan(&count); err != nil || count != 1 {
		t.Fatal(count, err)
	}
	if ready, err := archiveSyncReady(db, f.now, ""); err != nil || ready {
		t.Fatal(ready, err)
	}

	f.at(f.a, f.now, Action{Kind: "done", Target: "archive0", At: f.firstDue.UnixMilli()}, 200)
	f.archived(1, false)
	var reason string
	if err = f.d.QueryRow("select restore_reason from active_plant_archive").Scan(&reason); err != nil || reason != "recovery" {
		t.Fatal(reason, err)
	}
	var warnings int
	if err = f.d.QueryRow("select count(*) from plant_archive_warning").Scan(&warnings); err != nil || warnings != 0 {
		t.Fatal(warnings, err)
	}
}

func TestActiveArchiveSharedConsentIsRevisionBound(t *testing.T) {
	f := archiveHouse(t)
	f.action(f.a, "shared", "preference", true, 200)
	f.action(f.a, "shared", "warning", false, 409)
	f.action(f.b, "shared", "preference", true, 200)
	f.action(f.a, "shared", "warning", false, 200)
	f.action(f.b, "shared", "warning", false, 200)
	f.now = f.now.Add(48 * time.Hour)
	report := func() { f.report(f.a, "empty"); f.report(f.b, "empty") }
	report()
	old := f.action(f.a, "shared", "confirm", false, 200)
	f.archived(0, false)
	f.at(f.b, f.now, Action{Kind: "growthPreference", Target: "cat", Quantity: "mild"}, 200)
	report()
	if got := applySession(f.d, f.a, old, f.now, f.a); got != 200 {
		t.Fatal(got)
	}
	f.action(f.b, "shared", "confirm", false, 200)
	f.archived(0, false)
	report()
	f.action(f.a, "shared", "confirm", false, 200)
	f.archived(0, true)
	f.action(f.b, "shared", "restore", false, 200)
	f.archived(0, false)
	condition, err := vitalityAfterReset(f.d, 0, f.firstDue.UnixMilli()-1, f.now)
	if err != nil || condition.Score != 100 {
		t.Fatal(condition, err)
	}
	f.action(f.b, "shared", "preference", false, 200)
	f.action(f.a, "shared", "warning", false, 409)
}

func TestArchiveBlockedByAbsenceAndUnknownLogout(t *testing.T) {
	f := archiveHouse(t)
	f.action(f.a, "personal", "preference", true, 200)
	f.action(f.a, "personal", "warning", false, 200)
	f.now = f.now.Add(48 * time.Hour)
	f.at(f.a, f.now, Action{Kind: "absence", Target: f.a, From: day(f.now), Through: day(f.now)}, 200)
	f.report(f.a, "empty")
	f.report(f.b, "empty")
	f.action(f.a, "personal", "confirm", false, 409)
	f.exec("insert into session values('legacy',?,'synthetic',?,?)", f.a, f.now.Add(time.Hour).Unix(), f.now.Unix())
	if err := closeSyncSession(f.d, "legacy"); err != nil {
		t.Fatal(err)
	}
	var unknown string
	err := f.d.QueryRow("select token from sync_unknown_session").Scan(&unknown)
	if err != nil || unknown != "legacy" {
		t.Fatal(unknown, err)
	}
	if ready, err := archiveSyncReady(f.d, f.now, ""); err != nil || ready {
		t.Fatal(ready, err)
	}
}

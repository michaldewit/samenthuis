package home

import (
	"testing"
)

func TestRestore(t *testing.T) {
	d := fixture(t)
	var source, epoch, actor string
	var seq int
	var name string
	if e := d.QueryRow("pragma database_list").Scan(&seq, &name, &source); e != nil {
		t.Fatal(e)
	}
	if _, e := login(d, "Ada", "synthetisch-Ada!"); e != nil {
		t.Fatal(e)
	}
	d.QueryRow("select epoch,member.id from home,member").Scan(&epoch, &actor)
	dir := t.TempDir()
	backup := dir + "/backup.db"
	dest := dir + "/new.db"
	if e := Copy(source, backup, false); e != nil {
		t.Fatal(e)
	}
	if Copy(source, backup, false) == nil {
		t.Fatal("overschreven")
	}
	if e := Copy(backup, dest, true); e != nil {
		t.Fatal(e)
	}
	restored, e := Open(dest)
	if e != nil {
		t.Fatal(e)
	}
	defer restored.Close()
	if e = restored.QueryRow("select count(*) from session").Scan(&seq); e != nil || seq != 0 {
		t.Fatal(seq, e)
	}
	if Apply(restored, actor, Action{ID: token(), Target: "start", Kind: "done", Epoch: epoch, Version: 1}) != 409 {
		t.Fatal("oude wachtrij")
	}
}

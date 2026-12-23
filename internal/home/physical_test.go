package home

import (
	"database/sql"
	"github.com/michaldewit/samenthuis/db"
	"testing"
)

func TestEffortSnapshot(t *testing.T) {
	d := fixture(t)
	var actor string
	a := Action{ID: token(), Kind: "edit", Target: "T01", Version: 1, Enabled: true, Title: "Test", Load: "hoog", Physical: "licht"}
	n := 6
	a.Minutes = &n
	if e := d.QueryRow("select member.id,epoch from member,home where seat=1").Scan(&actor, &a.Epoch); e != nil {
		t.Fatal(e)
	}
	if Apply(d, actor, a) != 200 || Apply(d, actor, a) != 200 {
		t.Fatal("edit/replay")
	}
	if Apply(d, actor, Action{ID: token(), Kind: "extra", Target: "T01", Epoch: a.Epoch}) != 200 {
		t.Fatal("extra")
	}
	a.ID = token()
	a.Version++
	a.Physical = ""
	if Apply(d, actor, a) != 200 {
		t.Fatal("oude client")
	}
	var count int
	if e := d.QueryRow("select count(*) from occurrence o,task t where t.id='T01' and t.physical='licht' and ((o.id='start' and snapshot->>'physical' is null) or (snapshot->>'physical'='licht' and snapshot->>'load'='hoog'))").Scan(&count); e != nil || count != 2 {
		t.Fatal(count, e)
	}
}

func TestOldBackup(t *testing.T) {
	path := t.TempDir() + "/old.db"
	d, e := sql.Open("sqlite3", path)
	if e != nil {
		t.Fatal(e)
	}
	for _, ddl := range []string{db.Core, db.Sessions, db.Push} {
		if _, e = d.Exec(ddl); e != nil {
			t.Fatal(e)
		}
	}
	d.Close()
	if e = Copy(path, path+".restored", true); e != nil {
		t.Fatal(e)
	}
	for _, file := range []string{path, path + ".restored"} {
		up, e := Open(file)
		if e != nil {
			t.Fatal(e)
		}
		up.Close()
	}
}

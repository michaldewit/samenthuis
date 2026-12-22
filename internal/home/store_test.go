package home

import (
	"database/sql"
	"testing"
)

func fixture(t *testing.T) *sql.DB {
	t.Helper()
	d, e := Open(t.TempDir() + "/test.db")
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { d.Close() })
	for _, n := range []string{"Ada", "Bo"} {
		if e = Add(d, n, "synthetisch-"+n+"!"); e != nil {
			t.Fatal(e)
		}
	}
	return d
}
func TestAccounts(t *testing.T) {
	d := fixture(t)
	if Add(d, "C", "synthetisch-derde") == nil {
		t.Fatal("derde")
	}
	if _, e := login(d, "Ada", "fout"); e == nil {
		t.Fatal("login")
	}
	if _, e := login(d, "Ada", "synthetisch-Ada!"); e != nil {
		t.Fatal(e)
	}
}

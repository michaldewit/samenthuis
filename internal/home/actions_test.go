package home

import (
	"testing"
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

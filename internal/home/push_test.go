package home

import (
	push "github.com/SherClockHolmes/webpush-go"
	"testing"
	"time"
)

func TestDaily(t *testing.T) {
	for _, url := range []string{"http://fcm.googleapis.com/x", "https://127.0.0.1/x", "https://web.push.apple.com@localhost/x", "https://web.push.apple.com.example.org/x"} {
		if allowed(url) {
			t.Fatal(url)
		}
	}
	d := fixture(t)
	if _, e := d.Exec(`insert into subscription select 'device',id,'{"endpoint":"https://web.push.apple.com/test"}' from member limit 1`); e != nil {
		t.Fatal(e)
	}
	calls := 0
	now := time.Now()
	for range 2 {
		daily(d, now, func(*push.Subscription) int { calls++; return 201 })
	}
	if calls != 1 {
		t.Fatal(calls)
	}
}

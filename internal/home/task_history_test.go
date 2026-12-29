package home

import (
	"database/sql"
	"encoding/json"
	"net/http/httptest"
	"net/url"
	"strconv"
	"testing"
	"time"
)

func seedHistory(t testing.TB, d *sql.DB, actor string) {
	t.Helper()
	statements := []struct {
		sql  string
		args []any
	}{
		{`with recursive days(n) as (select 1 union all select n+1 from days where n<730)
 insert into occurrence(id,schedule_id,original_day,slot,due_at,status,snapshot)
 select 'history-'||n,'T01',date(?,'-'||n||' days'),'12:00',unixepoch(date(?,'-'||n||' days')||' 12:00')*1000,
 case when n%7=0 then 'open' else 'done' end,json_object('minutes',5) from days`, []any{day(time.Now()), day(time.Now())}},
		{"insert into completion select 'completed-'||id,id,?,?,due_at,due_at,null,null from occurrence where id like 'history-%' and status='done'", []any{actor, actor}},
		{"insert into effort select id,?,5,1 from completion where id like 'completed-history-%'", []any{actor}},
	}
	for _, row := range statements {
		if _, err := d.Exec(row.sql, row.args...); err != nil {
			t.Fatal(err)
		}
	}
}

func TestHistoryPagination(t *testing.T) {
	h := household(t)
	seedHistory(t, h.d, h.a)
	takeSnapshot := func(compact bool) *httptest.ResponseRecorder {
		req := httptest.NewRequest("GET", "/api/v1/snapshot", nil)
		if compact {
			req.Header.Set("X-SamenThuis-Snapshot", "compact")
		}
		w := httptest.NewRecorder()
		snapshot(h.d)(w, req, Session{Actor: h.a}, "")
		if w.Code != 200 {
			t.Fatal(w.Code, w.Body.String())
		}
		return w
	}
	type task struct{ ID, Day, Status string }
	type data struct {
		Tasks         []task
		HistoryBefore string
		OlderHistory  bool
		Session       Session
		Balance       json.RawMessage
	}
	var full, compact data
	all, short := takeSnapshot(false), takeSnapshot(true)
	if err := json.Unmarshal(all.Body.Bytes(), &full); err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal(short.Body.Bytes(), &compact); err != nil {
		t.Fatal(err)
	}
	if !compact.OlderHistory || len(compact.Tasks) >= len(full.Tasks) || string(full.Balance) != string(compact.Balance) {
		t.Fatal("compact snapshot lost history entry point or changed balance")
	}
	ids := map[string]bool{}
	for _, row := range compact.Tasks {
		ids[row.ID] = true
	}
	for _, row := range full.Tasks {
		if (row.Status == "open" || row.Status == "review") && !ids[row.ID] {
			t.Fatal("lost active task", row.ID)
		}
	}
	var older int
	for _, row := range full.Tasks {
		if row.Day < compact.HistoryBefore && row.Status == "done" {
			older++
		}
	}
	query := url.Values{"before": {compact.HistoryBefore}, "epoch": {h.epoch}, "rev": {strconv.Itoa(compact.Session.Rev)}}
	getPage := func() *httptest.ResponseRecorder {
		w := httptest.NewRecorder()
		taskHistory(h.d)(w, httptest.NewRequest("GET", "/api/v1/history?"+query.Encode(), nil), Session{Actor: h.a}, "")
		return w
	}
	seen := map[string]bool{}
	cursor := historyCursor{Day: compact.HistoryBefore}
	for {
		w := getPage()
		var result struct {
			Actor string
			Tasks []task
			Next  *historyCursor
		}
		if w.Code != 200 {
			t.Fatal(w.Code)
		}
		if err := json.Unmarshal(w.Body.Bytes(), &result); err != nil {
			t.Fatal(err)
		}
		if result.Actor != h.a || len(result.Tasks) > historyPageSize {
			t.Fatal("bad page")
		}
		for _, row := range result.Tasks {
			if seen[row.ID] || row.Day > cursor.Day || (row.Day == cursor.Day && row.ID >= cursor.ID) || row.Status != "done" {
				t.Fatal("bad cursor boundary", cursor, row)
			}
			seen[row.ID] = true
			cursor = historyCursor{Day: row.Day, ID: row.ID}
		}
		if result.Next == nil {
			break
		}
		if len(result.Tasks) != historyPageSize || *result.Next != cursor {
			t.Fatal("next cursor mismatch")
		}
		query.Set("before", result.Next.Day)
		query.Set("id", result.Next.ID)
	}
	if len(seen) != older {
		t.Fatalf("got %d of %d older tasks", len(seen), older)
	}
	// A concurrent household mutation invalidates the cursor, never a partial page.
	codes := make(chan int, 2)
	for _, actor := range []string{h.a, h.b} {
		go func() {
			codes <- Apply(h.d, actor, Action{ID: token(), Epoch: h.epoch, Kind: "done", Target: "start", Version: 1})
		}()
	}
	if first, second := <-codes, <-codes; first+second != 200+409 {
		t.Fatalf("concurrent completion statuses: %d, %d", first, second)
	}
	if got := getPage().Code; got != 409 {
		t.Fatalf("stale page status %d", got)
	}
	h.act(h.b, Action{Kind: "undo", Target: "start", Version: 2})
	t.Logf("raw JSON: %d full, %d compact", all.Body.Len(), short.Body.Len())
}

func BenchmarkSnapshotWithHistory(b *testing.B) {
	d := fixture(b)
	var actor string
	if err := d.QueryRow("select id from member where seat=1").Scan(&actor); err != nil {
		b.Fatal(err)
	}
	seedHistory(b, d, actor)
	for _, compact := range []bool{false, true} {
		b.Run("compact="+strconv.FormatBool(compact), func(b *testing.B) {
			req := httptest.NewRequest("GET", "/api/v1/snapshot", nil)
			if compact {
				req.Header.Set("X-SamenThuis-Snapshot", "compact")
			}
			handler := snapshot(d)
			b.ResetTimer()
			for range b.N {
				w := httptest.NewRecorder()
				handler(w, req, Session{Actor: actor}, "")
				if w.Code != 200 {
					b.Fatal(w.Code)
				}
			}
		})
	}
}

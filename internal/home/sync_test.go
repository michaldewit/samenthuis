package home

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

func TestSyncObservation(t *testing.T) {
	h := household(t)
	cookie, err := login(h.d, "Ada", "synthetisch-Ada!")
	if err != nil {
		t.Fatal(err)
	}
	mux := http.NewServeMux()
	API(mux, h.d, "http://test")
	var csrf string
	var rev int
	if err = h.d.QueryRow("select csrf,rev from session cross join home where token=?", digest(cookie)).Scan(&csrf, &rev); err != nil {
		t.Fatal(err)
	}
	post := func(device, state string, revision int, want int) {
		t.Helper()
		body, _ := json.Marshal(map[string]any{"Device": device, "Epoch": h.epoch, "State": state, "Revision": revision})
		req := httptest.NewRequest("POST", "/api/v1/sync-observation", bytes.NewReader(body))
		req.Header.Set("Origin", "http://test")
		req.Header.Set("X-CSRF", csrf)
		req.AddCookie(&http.Cookie{Name: "local-st", Value: cookie})
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, req)
		if w.Code != want {
			t.Fatalf("%s at %d: got %d, want %d", state, revision, w.Code, want)
		}
	}
	id := "ffff1111-2222-4333-8444-555555555555"
	post(id, "empty", rev, 204)
	post(id, "conflict", rev, 204)
	post(id, "empty", rev+1, 409)
	post("00001111-2222-4333-8444-555555555555", "empty", rev, 409)
	var got string
	if err = h.d.QueryRow("select queue_state from sync_device where actor=? and device=?", h.a, id).Scan(&got); err != nil || got != "conflict" {
		t.Fatal(got, err)
	}
	backup := filepath.Join(t.TempDir(), "backup.sqlite")
	var source string
	if err = h.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&source); err != nil {
		t.Fatal(err)
	}
	if err = Copy(source, backup, false); err != nil {
		t.Fatal(err)
	}
	restored := filepath.Join(t.TempDir(), "restored.sqlite")
	if err = Copy(backup, restored, true); err != nil {
		t.Fatal(err)
	}
	target, err := Open(restored)
	if err != nil {
		t.Fatal(err)
	}
	defer target.Close()
	var devices, bindings int
	var sameEpoch bool
	err = target.QueryRow("select (select count(*) from sync_device),(select count(*) from sync_session),epoch=? from home", h.epoch).Scan(&devices, &bindings, &sameEpoch)
	if err != nil || devices != 1 || bindings != 0 || sameEpoch {
		t.Fatal(devices, bindings, sameEpoch, err)
	}
}

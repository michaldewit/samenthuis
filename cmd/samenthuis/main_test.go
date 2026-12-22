package main

import (
	"github.com/michaldewit/samenthuis/internal/home"
	"net/http/httptest"
	"testing"
)

func TestRoutes(t *testing.T) {
	d, e := home.Open(t.TempDir() + "/test.db")
	if e != nil {
		t.Fatal(e)
	}
	defer d.Close()
	h := routes(d, "http://localhost")
	for path, status := range map[string]int{"/": 200, "/healthz": 200, "/readyz": 200, "/data/home.db": 404, "/api/v1/session": 401} {
		w := httptest.NewRecorder()
		h.ServeHTTP(w, httptest.NewRequest("GET", path, nil))
		if w.Code != status || (status == 200 && w.Header().Get("Cache-Control") != "no-store") {
			t.Errorf("%s: %d", path, w.Code)
		}
	}
	w := httptest.NewRecorder()
	h.ServeHTTP(w, httptest.NewRequest("POST", "/readyz", nil))
	if w.Code != 405 {
		t.Errorf("POST: %d", w.Code)
	}
}

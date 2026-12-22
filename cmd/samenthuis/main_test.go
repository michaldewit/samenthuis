package main

import (
	"github.com/michaldewit/samenthuis/internal/home"
	"net/http"
	"net/http/httptest"
	"strings"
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

func TestPrivate(t *testing.T) {
	d, e := home.Open(t.TempDir() + "/test.db")
	if e != nil {
		t.Fatal(e)
	}
	defer d.Close()
	if e = home.Add(d, "Ada", "synthetisch-Ada!"); e != nil {
		t.Fatal(e)
	}
	const origin = "https://home.example"
	h := routes(d, origin)
	request := func(path, site, token string, c *http.Cookie) *httptest.ResponseRecorder {
		r := httptest.NewRequest("POST", "/api/v1/"+path, strings.NewReader(`{"Name":"Ada","Password":"synthetisch-Ada!"}`))
		r.Header.Set("Origin", site)
		r.Header.Set("X-CSRF", token)
		if c != nil {
			r.AddCookie(c)
		}
		w := httptest.NewRecorder()
		h.ServeHTTP(w, r)
		return w
	}
	if request("session", "https://other.example", "", nil).Code != 403 {
		t.Fatal("origin")
	}
	login := request("session", origin, "", nil)
	if login.Code != 200 {
		t.Fatal(login.Code)
	}
	c := login.Result().Cookies()[0]
	if c.Name != "__Host-st" || !c.Secure || !c.HttpOnly || c.Domain != "" || c.Path != "/" || c.SameSite != http.SameSiteLaxMode {
		t.Fatal("cookie")
	}
	var csrf string
	if e = d.QueryRow("select csrf from session").Scan(&csrf); e != nil {
		t.Fatal(e)
	}
	if request("actions", origin, "", c).Code != 403 || request("actions", "https://other.example", csrf, c).Code != 403 {
		t.Fatal("csrf")
	}
	if request("logout", origin, csrf, c).Code != 200 || request("actions", origin, csrf, c).Code != 401 {
		t.Fatal("intrekken")
	}
}

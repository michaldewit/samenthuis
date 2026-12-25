package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"

	"github.com/michaldewit/samenthuis/internal/home"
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

func TestLocalAccountSetup(t *testing.T) {
	t.Setenv("ST_SETUP", "on")
	d, err := home.Open(t.TempDir() + "/setup.db")
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()

	h := routes(d, "http://localhost")
	getSetup := httptest.NewRequest("GET", "/api/v1/setup", nil)
	getSetup.RemoteAddr = "127.0.0.1:1234"
	available := httptest.NewRecorder()
	h.ServeHTTP(available, getSetup)
	var status struct {
		Available bool `json:"available"`
	}
	if err := json.Unmarshal(available.Body.Bytes(), &status); err != nil || available.Code != http.StatusOK || !status.Available {
		t.Fatalf("setup status=%d available=%v err=%v", available.Code, status.Available, err)
	}

	body := `{"Name":"Ada","Password":"synthetisch-Ada!","PartnerName":"Bo","PartnerPassword":"synthetisch-Bo!"}`
	setup := httptest.NewRequest("POST", "/api/v1/setup", strings.NewReader(body))
	setup.Header.Set("Origin", "http://localhost")
	setup.RemoteAddr = "127.0.0.1:1234"
	created := httptest.NewRecorder()
	h.ServeHTTP(created, setup)
	if created.Code != http.StatusCreated {
		t.Fatalf("setup=%d body=%s", created.Code, created.Body.String())
	}

	login := httptest.NewRequest("POST", "/api/v1/session", strings.NewReader(`{"Name":"Ada","Password":"synthetisch-Ada!"}`))
	login.Header.Set("Origin", "http://localhost")
	login.RemoteAddr = "127.0.0.1:1234"
	loggedIn := httptest.NewRecorder()
	h.ServeHTTP(loggedIn, login)
	if loggedIn.Code != http.StatusOK {
		t.Fatalf("login after setup=%d", loggedIn.Code)
	}

	getSetup = httptest.NewRequest("GET", "/api/v1/setup", nil)
	getSetup.RemoteAddr = "127.0.0.1:1234"
	available = httptest.NewRecorder()
	h.ServeHTTP(available, getSetup)
	if err := json.Unmarshal(available.Body.Bytes(), &status); err != nil || status.Available {
		t.Fatalf("setup remained available=%v err=%v", status.Available, err)
	}
}

func TestAccountSetupRequiresExplicitLoopbackOptIn(t *testing.T) {
	t.Setenv("ST_SETUP", "on")
	d, err := home.Open(t.TempDir() + "/remote-setup.db")
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	h := routes(d, "http://localhost")

	getSetup := httptest.NewRequest("GET", "/api/v1/setup", nil)
	getSetup.RemoteAddr = "192.0.2.1:1234"
	available := httptest.NewRecorder()
	h.ServeHTTP(available, getSetup)
	var status struct {
		Available bool `json:"available"`
	}
	if err := json.Unmarshal(available.Body.Bytes(), &status); err != nil || status.Available {
		t.Fatalf("remote setup available=%v err=%v", status.Available, err)
	}

	setup := httptest.NewRequest("POST", "/api/v1/setup", strings.NewReader(`{}`))
	setup.Header.Set("Origin", "http://localhost")
	setup.RemoteAddr = "192.0.2.1:1234"
	rejected := httptest.NewRecorder()
	h.ServeHTTP(rejected, setup)
	if rejected.Code != http.StatusNotFound {
		t.Fatalf("remote setup=%d", rejected.Code)
	}

	t.Setenv("ST_SETUP", "off")
	setup.RemoteAddr = "127.0.0.1:1234"
	rejected = httptest.NewRecorder()
	h.ServeHTTP(rejected, setup)
	if rejected.Code != http.StatusNotFound {
		t.Fatalf("setup without opt-in=%d", rejected.Code)
	}
}

package home

import (
	"bytes"
	"fmt"
	"image"
	"image/color"
	"image/png"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"
)

func TestShopApprovalsAndRefund(t *testing.T) {
	h := household(t)
	if _, err := h.d.Exec(`with recursive days(n) as (values(1) union all select n+1 from days where n<26)
 insert into growth_credit select 1,'sun-'||n,0,date('2027-01-01','+'||n||' days'),20 from days`); err != nil {
		t.Fatal(err)
	}
	request := func(id string) int {
		return Apply(h.d, h.a, Action{Kind: "redeem", Version: 1, Target: "eten", ID: id, Epoch: h.epoch})
	}
	codes := make(chan int, 2)
	for _, id := range []string{token(), token()} {
		go func() { codes <- request(id) }()
	}
	a, b := <-codes, <-codes
	if a+b != 609 {
		t.Fatal(a, b)
	}
	var order string
	h.d.QueryRow("select id from redemption where reward='eten'").Scan(&order)
	price := 90
	h.act(h.a, Action{Kind: "rewardSave", Target: "eten", Title: "Samen koken", Minutes: &price, Quantity: "shared"})
	h.act(h.b, Action{Kind: "redemption", Target: order, Title: "accepted"})
	w, err := wallet(h.d, 0)
	if err != nil || w.Spent != 50 || w.Available != 2 {
		t.Fatal(w, err)
	}
	if _, err = h.d.Exec("delete from growth_credit where seat=0 and source='sun-1' or source='sun-2'"); err != nil {
		t.Fatal(err)
	}
	w, err = wallet(h.d, 0)
	if err != nil || w.Correction != 2 || w.Available != 0 {
		t.Fatal(w, err)
	}
	h.act(h.a, Action{Kind: "redemption", Target: order, Version: 2, Title: "cancelled"})
	w, err = wallet(h.d, 0)
	if err != nil || w.Spent != 0 || w.Available != 48 {
		t.Fatal(w, err)
	}
	h.act(h.b, Action{Kind: "rewardState", Target: "eten", Version: 2, Title: "archived"})
	if Apply(h.d, h.a, Action{Kind: "redeem", Target: "eten", ID: token(), Epoch: h.epoch, Version: 3}) != 409 {
		t.Fatal("archived")
	}
}

func TestPhotoSessionBoundsAndRestore(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "realPlant", Target: "new", Title: "Plant", Quantity: "Stekje van thuis", From: day(time.Now())})
	var id, source string
	h.d.QueryRow("select id from real_plant").Scan(&id)
	h.d.QueryRow("select file from pragma_database_list where name='main'").Scan(&source)
	mux := http.NewServeMux()
	API(mux, h.d, "http://test")
	cookie, err := login(h.d, "Ada", "synthetisch-Ada!")
	if err != nil {
		t.Fatal(err)
	}
	var csrf string
	h.d.QueryRow("select csrf from session where actor=?", h.a).Scan(&csrf)
	invoke := func(method, path string, payload []byte, auth bool) *httptest.ResponseRecorder {
		req := httptest.NewRequest(method, "http://test/api/v1/plant-photo/"+id+path, bytes.NewReader(payload))
		if auth {
			req.AddCookie(&http.Cookie{Name: "local-st", Value: cookie})
			req.Header.Set("Origin", "http://test")
			req.Header.Set("X-CSRF", csrf)
		}
		w := httptest.NewRecorder()
		mux.ServeHTTP(w, req)
		return w
	}
	if w := invoke("GET", "", nil, false); w.Code != 401 {
		t.Fatal(w.Code)
	}
	if w := invoke("POST", "?version=1", []byte("bad"), true); w.Code != 400 {
		t.Fatal(w.Code)
	}
	if w := invoke("POST", "?version=1", make([]byte, photoLimit+1), true); w.Code != 413 {
		t.Fatal(w.Code)
	}
	var raw bytes.Buffer
	picture := image.NewRGBA(image.Rect(0, 0, 25, 31))
	picture.Set(0, 0, color.White)
	if err = png.Encode(&raw, picture); err != nil {
		t.Fatal(err)
	}
	raw.WriteString("testmetadata")
	if w := invoke("POST", "?version=1", raw.Bytes(), true); w.Code != 204 {
		t.Fatal(w.Code)
	}
	if w := invoke("GET", "", nil, true); w.Code != 200 || w.Header().Get("Cache-Control") != "private, no-store" || bytes.Contains(w.Body.Bytes(), []byte("testmetadata")) {
		t.Fatal(w.Code)
	}
	backup := fmt.Sprintf("%s/photo.db", t.TempDir())
	if err = Copy(source, backup, false); err != nil {
		t.Fatal(err)
	}
	restored, err := Open(backup)
	if err != nil {
		t.Fatal(err)
	}
	defer restored.Close()
	var size int
	if restored.QueryRow("select length(photo) from real_plant").Scan(&size) != nil || size == 0 {
		t.Fatal(size)
	}
	if w := invoke("POST", "?delete=1&version=2", nil, true); w.Code != 204 {
		t.Fatal(w.Code)
	}
	if w := invoke("GET", "", nil, true); w.Code != 404 {
		t.Fatal(w.Code)
	}
}

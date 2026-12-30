package home

import "testing"

func TestLayoutKeepsCompatibleSkinPerDwelling(t *testing.T) {
	h := household(t)
	counts := map[string]int{"keuken": 1, "woonkamer": 1, "slaapkamer": 2}
	a := Action{Kind: "layoutSave", Target: "home", ID: token(), Epoch: h.epoch, Version: 1,
		Layout: &layoutChange{Dwelling: "studio", Levels: 1, Skin: "landelijk", Counts: counts, ConfirmArchive: true}}
	if code := Apply(h.d, h.a, a); code != 400 {
		t.Fatal("incompatible skin", code)
	}
	a.ID = token()
	a.Layout.Skin = "scandi"
	if code := Apply(h.d, h.a, a); code != 200 {
		t.Fatal("studio", code)
	}
	a.ID, a.Version = token(), 2
	a.Layout.Dwelling, a.Layout.Skin, a.Layout.Levels = "hoekwoning", "klok", 3
	if code := Apply(h.d, h.b, a); code != 200 {
		t.Fatal("hoekwoning", code)
	}
	a.ID, a.Version = token(), 3
	a.Layout.Dwelling, a.Layout.Skin, a.Layout.Levels = "studio", "", 1
	if code := Apply(h.d, h.a, a); code != 200 {
		t.Fatal("restore style", code)
	}
	view, err := householdLayout(h.d)
	if err != nil || view.Dwelling != "studio" || view.Skins["studio"] != "scandi" ||
		view.Skins["hoekwoning"] != "klok" || len(view.activeRooms()) != 4 {
		t.Fatal(view, err)
	}
}

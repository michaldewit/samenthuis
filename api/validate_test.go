package api

import (
	"os"
	"strings"
	"testing"
)

func TestActionContract(t *testing.T) {
	raw, e := os.ReadFile("voorbeeld.json")
	if e != nil {
		t.Fatal(e)
	}
	var obj map[string]any
	if !Decode(strings.NewReader(string(raw)), &obj) {
		t.Fatal("voorbeeld")
	}
	for _, suffix := range []string{`"Minutes":8,"Other":1441}`, `"Version":3}`, `"extra":1}`, `"Minutes":-1}`, `"Minutes":0}{}`, `"Minutes":null}`} {
		if Decode(strings.NewReader(`{"ID":"a","Epoch":"e","Target":"start","Version":1,"Kind":"done",`+suffix), &obj) {
			t.Fatal(suffix)
		}
	}
}

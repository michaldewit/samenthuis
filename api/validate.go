// Package api embeds the public contract used by the HTTP write path.
package api

import (
	"bytes"
	_ "embed"
	"encoding/json"
	schema "github.com/santhosh-tekuri/jsonschema/v6"
	"io"
	"unicode/utf8"
)

//go:embed action.schema.json
var source []byte

var contract = compile()

func compile() *schema.Schema {
	c := schema.NewCompiler()
	c.AssertFormat()
	doc, e := schema.UnmarshalJSON(bytes.NewReader(source))
	if e != nil {
		panic(e)
	}
	const id = "https://samenthuis.invalid/action.schema.json"
	if e = c.AddResource(id, doc); e != nil {
		panic(e)
	}
	s, e := c.Compile(id)
	if e != nil {
		panic(e)
	}
	return s
}

// Reject duplicate object keys before the standard decoder collapses them.
func unique(d *json.Decoder, depth int) bool {
	if depth > 5 {
		return false
	}
	t, e := d.Token()
	if e != nil {
		return false
	}
	if t != json.Delim('{') && t != json.Delim('[') {
		return true
	}
	keys := map[string]bool{}
	for d.More() {
		if t == json.Delim('{') {
			k, e := d.Token()
			name, ok := k.(string)
			if e != nil || !ok || keys[name] {
				return false
			}
			keys[name] = true
		}
		if !unique(d, depth+1) {
			return false
		}
	}
	_, e = d.Token()
	return e == nil
}
func Decode(r io.Reader, target any) bool {
	b, e := io.ReadAll(r)
	if e != nil || !utf8.Valid(b) || !unique(json.NewDecoder(bytes.NewReader(b)), 0) {
		return false
	}
	doc, e := schema.UnmarshalJSON(bytes.NewReader(b))
	return e == nil && contract.Validate(doc) == nil && json.Unmarshal(b, target) == nil
}

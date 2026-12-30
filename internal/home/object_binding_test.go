package home

import (
	"encoding/json"
	"testing"
)

func TestObjectBindingKeepsBeurtIdentity(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "extra", Target: "T01"})
	var old string
	h.d.QueryRow("select snapshot from occurrence where id<>'start' and schedule_id='T01' limit 1").Scan(&old)
	if _, err := h.d.Exec("update task set enabled=1 where id='T47'; insert into household_room(id,floor_id,kind,name,position) values('keuken-twee','begane-grond','keuken','Tweede keuken',5)"); err != nil {
		t.Fatal(err)
	}
	a := Action{ID: token(), Epoch: h.epoch, Kind: "bindObject", Target: "T01", Version: 1,
		Binding: &objectBinding{RoomID: "keuken-twee", Kind: "vaatwasser"}}
	if got := Apply(h.d, h.a, a); got != 200 {
		t.Fatal(got)
	}
	if got := Apply(h.d, h.a, a); got != 200 {
		t.Fatal("replay", got)
	}
	a.ID = token()
	if got := Apply(h.d, h.b, a); got != 409 {
		t.Fatal("stale", got)
	}
	a.Version = 2
	a.ID = token()
	a.Binding.Kind = "zitbank"
	if got := Apply(h.d, h.b, a); got != 400 {
		t.Fatal("incompatible kind", got)
	}
	h.act(h.a, Action{Kind: "extra", Target: "T01"})

	var unchanged, bound int
	if err := h.d.QueryRow(`select sum(snapshot=?),sum(coalesce(snapshot->'binding'->>'roomId'='keuken-twee',0))
		from occurrence where id<>'start' and schedule_id='T01'`, old).Scan(&unchanged, &bound); err != nil || unchanged != 1 || bound != 1 {
		t.Fatal(unchanged, bound, err)
	}

	// Configuring a primary outdoor object only changes future snapshots.
	a = Action{Kind: "bindObject", Target: "T47", Version: 1,
		Binding: &objectBinding{RoomID: "legacy-tuin", Kind: "buitenruimte"}}
	h.act(h.a, a)
	h.act(h.a, Action{Kind: "extra", Target: "T47"})
	var id, raw string
	if err := h.d.QueryRow("select id,snapshot->'binding' from occurrence where schedule_id='T47'").Scan(&id, &raw); err != nil {
		t.Fatal(err)
	}
	var binding objectBinding
	if err := json.Unmarshal([]byte(raw), &binding); err != nil || binding.RoomID != "legacy-tuin" || binding.ObjectID == "" {
		t.Fatal(binding, err)
	}
	done := Action{Kind: "done", Target: id, ID: token(), Epoch: h.epoch, Version: 1}
	for range 2 {
		if got := Apply(h.d, h.a, done); got != 200 {
			t.Fatal("completion replay", got)
		}
	}
	done.ID = token()
	if got := Apply(h.d, h.b, done); got != 409 {
		t.Fatal("second completion", got)
	}
	var count int
	if err := h.d.QueryRow("select count(*) from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id=?", id).Scan(&count); err != nil || count != 1 {
		t.Fatal(count, err)
	}
}

func TestCustomObjectSharedWithinOnlyOneRoom(t *testing.T) {
	h := household(t)
	for _, task := range []string{"T01", "T21"} {
		h.act(h.a, Action{Kind: "bindObject", Target: task, Version: 1,
			Binding: &objectBinding{RoomID: "legacy-keuken", Kind: "custom", Label: "  Servieskast  "}})
	}
	var objects, bindings int
	if err := h.d.QueryRow(`select count(distinct b.object_id),count(*) from task_object_binding b
		join household_object o on o.id=b.object_id where o.label='Servieskast'`).Scan(&objects, &bindings); err != nil || objects != 1 || bindings != 2 {
		t.Fatal(objects, bindings, err)
	}
}

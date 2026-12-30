package home

import (
	"encoding/json"
	"net/http/httptest"
	"path/filepath"
	"testing"
)

const dropLayoutForUpgradeFixture = "drop table layout_skin; drop table task_object_binding; drop table household_object; drop table household_room; drop table household_floor; drop table household_layout; "

func TestPhysicalRoomIdentityAndLegacyRestore(t *testing.T) {
	h := household(t)
	h.act(h.a, Action{Kind: "done", Target: "start"})
	if _, err := h.d.Exec(dropLayoutForUpgradeFixture + "pragma user_version=19"); err != nil {
		t.Fatal(err)
	}
	from := filepath.Join(t.TempDir(), "19.db")
	if _, err := h.d.Exec("vacuum into ?", from); err != nil {
		t.Fatal(err)
	}
	to := filepath.Join(t.TempDir(), "restored.db")
	if err := Copy(from, to, true); err != nil {
		t.Fatal(err)
	}
	restored, err := Open(to)
	if err != nil {
		t.Fatal(err)
	}
	defer restored.Close()
	if _, err := restored.Exec(`update household_room set name='Slaapkamer tuinzijde' where legacy_key='slaapkamer';
	  insert into household_room (id,floor_id,kind,name,position) values('tweede','verdieping','slaapkamer','Slaapkamer straatzijde',3);
	  update household_room set archived=1 where legacy_key='tuin';`); err != nil {
		t.Fatal(err)
	}
	response := httptest.NewRecorder()
	snapshot(restored)(response, httptest.NewRequest("GET", "/api/v1/snapshot", nil), Session{Actor: h.a}, "")
	var state struct {
		PhysicalRooms []physicalRoom
		Tasks         []struct{ ID, Status string }
	}
	if err := json.Unmarshal(response.Body.Bytes(), &state); err != nil || response.Code != 200 {
		t.Fatal(response.Code, err)
	}
	found := map[string]physicalRoom{}
	for _, room := range state.PhysicalRooms {
		found[room.ID] = room
	}
	if found["legacy-slaapkamer"].Name != "Slaapkamer tuinzijde" || found["legacy-slaapkamer"].LegacyID != "slaapkamer" ||
		found["tweede"].Kind != "slaapkamer" || found["tweede"].LegacyID != "" || found["legacy-tuin"].ID != "" {
		t.Fatal(found)
	}
	confirmed := false
	for _, task := range state.Tasks {
		if task.ID == "start" && task.Status == "done" {
			confirmed = true
		}
	}
	if !confirmed {
		t.Fatal("schema upgrade lost the confirmed task")
	}
}

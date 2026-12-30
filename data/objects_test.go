package data

import (
	"encoding/json"
	"testing"
)

func TestObjectCatalogueCoversTaskTemplates(t *testing.T) {
	var tasks struct{ Tasks []struct{ ID string } }
	var catalogue struct {
		Version   int
		RoomTypes []struct{ ID, Label string }
		Objects   []struct {
			ID, Label    string
			Rooms, Words []string
		}
		Templates map[string]*string
	}
	if err := json.Unmarshal([]byte(Catalog), &tasks); err != nil {
		t.Fatal(err)
	}
	if err := json.Unmarshal([]byte(TaskObjects), &catalogue); err != nil {
		t.Fatal(err)
	}
	if catalogue.Version != 2 || len(catalogue.Templates) != len(tasks.Tasks) {
		t.Fatal("catalogue version or task coverage")
	}
	rooms := map[string]bool{}
	for _, room := range catalogue.RoomTypes {
		if room.ID == "" || room.Label == "" || rooms[room.ID] {
			t.Fatal(room)
		}
		rooms[room.ID] = true
	}
	objects := map[string]bool{}
	for _, object := range catalogue.Objects {
		if object.ID == "" || object.Label == "" || len(object.Words) == 0 || len(object.Rooms) == 0 || objects[object.ID] {
			t.Fatal(object)
		}
		objects[object.ID] = true
		for _, room := range object.Rooms {
			if !rooms[room] {
				t.Fatal(object.ID, room)
			}
		}
	}
	for _, task := range tasks.Tasks {
		object, known := catalogue.Templates[task.ID]
		if !known || object != nil && !objects[*object] {
			t.Fatal(task.ID, object)
		}
	}
}

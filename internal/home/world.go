package home

import (
	"encoding/json"
	"fmt"
	"regexp"
	"slices"

	"github.com/michaldewit/samenthuis/data"
)

type ChapterSlot struct {
	ID, Label string
	X, Y      int
	Floor     bool
}

type Chapter struct {
	ID, Name, Room, Scene, Cat string
	Completed, Mature          int
	Slots                      []ChapterSlot
	Unlocked                   bool
}

var chapterID = regexp.MustCompile(`^[a-z][a-z0-9-]+$`)

func parseWorld(raw string) ([]Chapter, error) {
	var world struct {
		Version  int
		Chapters []Chapter
	}
	if err := json.Unmarshal([]byte(raw), &world); err != nil {
		return nil, err
	}
	if world.Version != 1 || len(world.Chapters) != 7 {
		return nil, fmt.Errorf("wereldcatalogus: onverwachte structuur")
	}
	chapterIDs, slotIDs := map[string]bool{}, map[string]bool{}
	for _, slot := range slots {
		slotIDs[slot.ID] = true
	}
	previous := Chapter{}
	for index, c := range world.Chapters {
		if !chapterID.MatchString(c.ID) || chapterIDs[c.ID] || c.Name == "" ||
			!slices.Contains([]string{"Woonkamer", "Keuken", "Balkon", "Tuin"}, c.Room) ||
			!slices.Contains([]string{"window", "shelf", "sofa", "counter", "balcony", "garden", "roof"}, c.Scene) ||
			!slices.Contains([]string{"sleeping", "satisfied", "judging", "disappointed", "dramatic", "impressed", "curious"}, c.Cat) ||
			(index == 0 && (c.ID != "vensterbank" || c.Completed != 0 || c.Mature != 0)) ||
			(index > 0 && (c.Completed <= previous.Completed || c.Mature <= previous.Mature)) {
			return nil, fmt.Errorf("wereldcatalogus: ongeldig hoofdstuk %q", c.ID)
		}
		chapterIDs[c.ID] = true
		for _, slot := range c.Slots {
			if !chapterID.MatchString(slot.ID) || slotIDs[slot.ID] || slot.Label == "" ||
				slot.X < 8 || slot.X > 92 || slot.Y < 25 || slot.Y > 90 {
				return nil, fmt.Errorf("wereldcatalogus: ongeldige plek %q", slot.ID)
			}
			slotIDs[slot.ID] = true
		}
		previous = c
	}
	return world.Chapters, nil
}

var worldChapters, worldError = parseWorld(data.World)

func worldProgress(d reader, mature int) ([]Chapter, error) {
	if worldError != nil {
		return nil, worldError
	}
	var completed int
	// Count each historically confirmed occurrence once, starting at activation.
	// Undo does not revoke lifetime access and redo does not add another count.
	err := d.QueryRow(`select count(distinct occurrence_id) from completion
	  where occurrence_id<>'start' and received_at >= (select since from collection_clock)`).Scan(&completed)
	if err != nil {
		return nil, err
	}
	progress := slices.Clone(worldChapters)
	for i, c := range progress {
		progress[i].Unlocked = completed >= c.Completed && mature >= c.Mature
	}
	return progress, nil
}

func chapterSlot(chapters []Chapter, id string) (known, allowed bool) {
	for _, c := range chapters {
		if slices.ContainsFunc(c.Slots, func(slot ChapterSlot) bool { return slot.ID == id }) {
			return true, c.Unlocked
		}
	}
	return false, false
}

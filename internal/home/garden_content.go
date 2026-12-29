package home

import (
	"encoding/json"
	"fmt"
	"slices"

	"github.com/michaldewit/samenthuis/data"
)

type gardenContent struct {
	FloorFurniture []string
	Version        int
	Plants         []Species
	Items          []Item
	Seasons        map[string][]Item
}

func parseGardenContent(raw string) (gardenContent, error) {
	var content gardenContent
	if err := json.Unmarshal([]byte(raw), &content); err != nil {
		return content, err
	}
	if content.Version != 1 || len(content.Seasons) != 4 {
		return content, fmt.Errorf("plantencatalogus: onverwachte versie of seizoenen")
	}
	plantIDs := map[string]bool{}
	for _, plant := range content.Plants {
		if !chapterID.MatchString(plant.ID) || plantIDs[plant.ID] || plant.Name == "" ||
			plant.Botanical == "" || plant.Description == "" || plant.Hint == "" || plant.Fit == "" ||
			!slices.Contains([]string{"Gewoon", "Bijzonder", "Zeldzaam", "Uitzonderlijk"}, plant.Rarity) {
			return content, fmt.Errorf("plantencatalogus: ongeldige soort %q", plant.ID)
		}
		plantIDs[plant.ID] = true
	}
	for _, id := range []string{"pilea", "calathea", "monstera", "graslelie", "sansevieria", "erwtenplant", "alocasia", "orchidee", "albo", "bonsai", "varen", "bergpalm"} {
		if !plantIDs[id] {
			return content, fmt.Errorf("plantencatalogus: bestaande soort %q ontbreekt", id)
		}
	}
	items := slices.Clone(content.Items)
	for _, season := range []string{"lente", "zomer", "herfst", "winter"} {
		if len(content.Seasons[season]) == 0 {
			return content, fmt.Errorf("winkelcatalogus: seizoen %q is leeg", season)
		}
		items = append(items, content.Seasons[season]...)
	}
	itemIDs := map[string]bool{}
	for _, item := range items {
		if !chapterID.MatchString(item.ID) || itemIDs[item.ID] || item.Name == "" || item.Fit == "" || item.Cost < 0 {
			return content, fmt.Errorf("winkelcatalogus: ongeldig voorwerp %q", item.ID)
		}
		itemIDs[item.ID] = true
	}
	for _, id := range content.FloorFurniture {
		if !itemIDs[id] {
			return content, fmt.Errorf("onbekend vloermeubel %q", id)
		}
	}
	return content, nil
}

var gardenCatalogue, gardenContentError = parseGardenContent(data.GardenContent)
var species, shopItems, seasonal = gardenCatalogue.Plants, gardenCatalogue.Items, gardenCatalogue.Seasons

var decorNames = func() map[string]string {
	names := map[string]string{}
	for _, item := range shopItems {
		names[item.ID] = item.Name
	}
	for _, season := range seasonal {
		for _, item := range season {
			names[item.ID] = item.Name
		}
	}
	return names
}()

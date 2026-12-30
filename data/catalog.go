package data

import _ "embed"

//go:embed taken.nl.json
var Catalog string

//go:embed kat.json
var Cat string

//go:embed wereld.json
var World string

//go:embed planten-en-decor.json
var GardenContent string

//go:embed ruimtes.json
var Rooms string

//go:embed taakobjecten.json
var TaskObjects string

//go:embed woningvormen.json
var DwellingArt string

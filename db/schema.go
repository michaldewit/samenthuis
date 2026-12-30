package db

import _ "embed"

//go:embed 001_core.sql
var Core string

//go:embed 002_sessions.sql
var Sessions string

//go:embed 003_push.sql
var Push string

//go:embed 004_physical.sql
var Physical string

//go:embed 005_growth.sql
var Growth string

//go:embed 006_together.sql
var Together string

//go:embed 007_collection.sql
var Collection string

//go:embed 008_shop.sql
var Shop string

//go:embed 009_house.sql
var House string

//go:embed 010_garden.sql
var Garden string

//go:embed 011_vitality.sql
var Vitality string

//go:embed 012_devices_and_archive.sql
var DevicesAndArchive string

//go:embed 013_active_archive.sql
var ActiveArchive string

//go:embed 014_clouds.sql
var Clouds string

//go:embed 015_sun.sql
var Sun string

//go:embed 016_facade.sql
var Facade string

//go:embed 017_growth_days.sql
var GrowthDays string

//go:embed 018_task_room.sql
var TaskRoom string

//go:embed 019_optional_effects.sql
var OptionalEffects string

//go:embed 020_layout.sql
var Layout string

//go:embed 021_task_object.sql
var TaskObject string

//go:embed 022_layout_levels.sql
var LayoutLevels string

//go:embed 023_layout_skin.sql
var LayoutSkin string

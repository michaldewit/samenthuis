package db

import _ "embed"

//go:embed 001_core.sql
var Core string

//go:embed 002_sessions.sql
var Sessions string

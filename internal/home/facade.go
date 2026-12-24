package home

import (
	"database/sql"
	"encoding/json"
	"strings"

	"github.com/michaldewit/samenthuis/web"
)

var facadeCatalogue = func() []map[string]string {
	var catalog struct {
		Version   int
		Interiors map[string]struct{ Name string }
		Fields    []struct{ Choices map[string]string }
	}
	if json.Unmarshal(web.Facades, &catalog) != nil || catalog.Version != 2 || len(catalog.Fields) != 5 {
		panic("ongeldige gevelcatalogus")
	}
	var fields []map[string]string
	for _, field := range catalog.Fields {
		fields = append(fields, field.Choices)
	}
	styles := make(map[string]string)
	for id, style := range catalog.Interiors {
		styles[id] = style.Name
	}
	return append(fields, styles)
}()

// Separate revision so a repaint cannot invalidate a placement or its undo.
func changeFacade(tx *sql.Tx, a Action) int {
	parts := strings.Split(a.Quantity, ".")
	// Older queued edits describe only the outside. Keep the saved interior.
	if len(parts) == 5 {
		var current string
		if err := tx.QueryRow("select facade from house_state").Scan(&current); err != nil {
			return 503
		}
		if saved := strings.Split(current, "."); len(saved) == 6 {
			parts = append(parts, saved[5])
		} else {
			parts = append(parts, "basis")
		}
	}
	if a.Target != "home" || len(parts) != len(facadeCatalogue) {
		return 400
	}
	for i, key := range parts {
		if facadeCatalogue[i][key] == "" {
			return 400
		}
	}
	if parts[5] == "basis" {
		parts = parts[:5]
	}
	result, err := tx.Exec("update house_state set facade=?,facade_version=facade_version+1 where facade_version=?", strings.Join(parts, "."), a.Version)
	if err != nil {
		return 503
	}
	if n, _ := result.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

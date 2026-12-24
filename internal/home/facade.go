package home

import (
	"database/sql"
	"encoding/json"
	"strings"

	"github.com/michaldewit/samenthuis/web"
)

var facadeCatalogue = func() []map[string]string {
	var catalog struct {
		Version int
		Fields  []struct{ Choices map[string]string }
	}
	if json.Unmarshal(web.Facades, &catalog) != nil || catalog.Version != 1 || len(catalog.Fields) != 5 {
		panic("ongeldige gevelcatalogus")
	}
	var fields []map[string]string
	for _, field := range catalog.Fields {
		fields = append(fields, field.Choices)
	}
	return fields
}()

// Separate revision so a repaint cannot invalidate a placement or its undo.
func changeFacade(tx *sql.Tx, a Action) int {
	parts := strings.Split(a.Quantity, ".")
	if a.Target != "home" || len(parts) != len(facadeCatalogue) {
		return 400
	}
	for i, key := range parts {
		if facadeCatalogue[i][key] == "" {
			return 400
		}
	}
	result, err := tx.Exec("update house_state set facade=?,facade_version=facade_version+1 where facade_version=?", a.Quantity, a.Version)
	if err != nil {
		return 503
	}
	if n, _ := result.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

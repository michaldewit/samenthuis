package home

import (
	"database/sql"
	"errors"
	"github.com/michaldewit/samenthuis/db"
	"os"
	"path/filepath"
	"strings"
)

// Copy publishes a checked standalone database without replacing existing files.
// Restore accepts only a standalone backup, never a live database with a WAL.
func Copy(source, target string, restore bool) error {
	for _, path := range []string{source, target} {
		if strings.ContainsAny(path, "?#%") {
			return errors.New("ongeldig pad")
		}
	}
	for _, suffix := range []string{"", "-wal", "-shm", "-journal"} {
		if _, e := os.Lstat(target + suffix); !os.IsNotExist(e) {
			return errors.New("doel niet leeg")
		}
		if restore && suffix != "" {
			if _, e := os.Lstat(source + suffix); !os.IsNotExist(e) {
				return errors.New("gebruik een losse back-up")
			}
		}
	}
	mode := "ro"
	if restore {
		mode += "&immutable=1"
	}
	src, e := sql.Open("sqlite3", "file:"+source+"?mode="+mode)
	if e != nil {
		return e
	}
	defer src.Close()
	var version int
	if e = src.QueryRow("pragma user_version").Scan(&version); e != nil {
		return e
	}
	if version < 3 || version > 22 {
		if e = Ready(src); e != nil {
			return e
		}
	}
	tmp, e := os.MkdirTemp(filepath.Dir(target), ".controle-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(tmp)
	file := filepath.Join(tmp, "kopie.db")
	if _, e = src.Exec("VACUUM INTO ?", file); e != nil {
		return e
	}
	if e = os.Chmod(file, 0600); e != nil {
		return e
	}
	check, e := sql.Open("sqlite3", "file:"+file+"?mode=rw")
	if e != nil {
		return e
	}
	defer check.Close()
	if version == 3 {
		if _, e = check.Exec(db.Physical); e != nil {
			return e
		}
	}
	if version <= 4 {
		if _, e = check.Exec(db.Growth); e != nil {
			return e
		}
	}
	if version <= 5 {
		if _, e = check.Exec(db.Together); e != nil {
			return e
		}
	}
	if version <= 6 {
		if _, e = check.Exec(db.Collection); e != nil {
			return e
		}
	}
	if version <= 7 {
		if _, e = check.Exec(db.Shop); e != nil {
			return e
		}
	}
	if version <= 8 {
		if _, e = check.Exec(db.House); e != nil {
			return e
		}
	}
	if version <= 9 {
		if _, e = check.Exec(db.Garden); e != nil {
			return e
		}
	}
	if version <= 10 {
		if _, e = check.Exec(db.Vitality); e != nil {
			return e
		}
	}
	if version <= 11 {
		if _, e = check.Exec(db.DevicesAndArchive); e != nil {
			return e
		}
	}
	if version <= 12 {
		if _, e = check.Exec(db.ActiveArchive); e != nil {
			return e
		}
	}
	if version <= 13 {
		if _, e = check.Exec(db.Clouds); e != nil {
			return e
		}
	}
	if version <= 14 {
		if _, e = check.Exec(db.Sun); e != nil {
			return e
		}
	}
	if version <= 15 {
		if _, e = check.Exec(db.Facade); e != nil {
			return e
		}
	}
	if version <= 16 {
		if _, e = check.Exec(db.GrowthDays); e != nil {
			return e
		}
	}
	if version <= 17 {
		if _, e = check.Exec(db.TaskRoom); e != nil {
			return e
		}
	}
	if version <= 18 {
		if _, e = check.Exec(db.OptionalEffects); e != nil {
			return e
		}
	}
	if version <= 19 {
		if e = migrateLayout(check); e != nil {
			return e
		}
	}
	if version <= 20 {
		if _, e = check.Exec(db.TaskObject); e != nil {
			return e
		}
	}
	if version <= 21 {
		if _, e = check.Exec(db.LayoutLevels); e != nil {
			return e
		}
	}
	if version <= 22 {
		if _, e = check.Exec(db.LayoutSkin); e != nil {
			return e
		}
	}
	if restore {
		if _, e = check.Exec(`begin immediate;
		  insert or ignore into sync_unknown_session select token from session where token not in (select token from sync_session);
		  update plant_archive_warning set consent_revision=null,consent_at=null;
		  delete from sync_session;delete from session;delete from subscription;update home set epoch=lower(hex(randomblob(16))),rev=rev+1;commit`); e != nil {
			return e
		}
	}
	var status string
	if e = check.QueryRow("pragma integrity_check").Scan(&status); e != nil || status != "ok" {
		return errors.New("integriteit mislukt")
	}
	var n int
	if e = check.QueryRow("select count(*) from pragma_foreign_key_check").Scan(&n); e != nil || n != 0 {
		return errors.New("verwijzingen ongeldig")
	}
	if e = Ready(check); e != nil {
		return e
	}
	if e = check.Close(); e != nil {
		return e
	}
	return os.Link(file, target)
}

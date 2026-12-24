package home

import (
	"database/sql"
	"encoding/json"
	"net/http"
	"regexp"
)

var deviceID = regexp.MustCompile(`^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$`)

// Observations describe the last contact. They cannot attest to a device
// staying online, a legacy client having no queue, or no future local writes.
func syncObservation(d *sql.DB) func(http.ResponseWriter, *http.Request, Session, string) {
	return func(w http.ResponseWriter, r *http.Request, s Session, token string) {
		var observation struct {
			Device, Epoch, State string
			Revision             int
		}
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 512)).Decode(&observation) != nil ||
			!deviceID.MatchString(observation.Device) || observation.Revision < 0 {
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		switch observation.State {
		case "empty", "pending", "conflict", "unknown":
		default:
			w.WriteHeader(http.StatusBadRequest)
			return
		}
		tx, err := d.BeginTx(r.Context(), nil)
		if err != nil {
			w.WriteHeader(http.StatusServiceUnavailable)
			return
		}
		defer tx.Rollback()
		var revision int
		var epoch string
		if err = tx.QueryRow("select rev, epoch from home join session on token=? and actor=? and expires>unixepoch()", token, s.Actor).Scan(&revision, &epoch); err != nil {
			w.WriteHeader(http.StatusConflict)
			return
		}
		if epoch != observation.Epoch || revision != observation.Revision {
			w.WriteHeader(http.StatusConflict)
			return
		}
		// A session can bind to only one browser identity. A lost local ID
		// requires a fresh login and leaves the prior observation intact.
		var bound string
		err = tx.QueryRow("select device from sync_session where token=?", token).Scan(&bound)
		if err != nil && err != sql.ErrNoRows || bound != "" && bound != observation.Device {
			w.WriteHeader(http.StatusConflict)
			return
		}
		_, err = tx.Exec(`insert into sync_device values(?,?,unixepoch(),?,?,?)
		  on conflict(actor,device) do update set seen_at=excluded.seen_at,
		  epoch=excluded.epoch,revision=excluded.revision,queue_state=excluded.queue_state`,
			s.Actor, observation.Device, epoch, revision, observation.State)
		if err == nil {
			_, err = tx.Exec("insert or ignore into sync_session values(?,?,?)", token, s.Actor, observation.Device)
		}
		if err == nil && (observation.State != "empty" || bound == "") {
			_, err = tx.Exec("update plant_archive_warning set consent_revision=null,consent_at=null where consent_revision is not null")
		}
		if err == nil {
			err = tx.Commit()
		}
		if err != nil {
			w.WriteHeader(http.StatusServiceUnavailable)
			return
		}
		w.WriteHeader(http.StatusNoContent)
	}
}

func closeSyncSession(d *sql.DB, token string) error {
	tx, err := d.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	if _, err = tx.Exec(`insert or ignore into sync_unknown_session
	  select token from session where token=? and token not in (select token from sync_session)`, token); err != nil {
		return err
	}
	if _, err = tx.Exec("delete from sync_session where token=?", token); err != nil {
		return err
	}
	if _, err = tx.Exec("delete from session where token=?", token); err != nil {
		return err
	}
	if _, err = tx.Exec("update plant_archive_warning set consent_revision=null,consent_at=null where consent_revision is not null"); err != nil {
		return err
	}
	return tx.Commit()
}

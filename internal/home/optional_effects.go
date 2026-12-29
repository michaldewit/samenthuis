package home

import (
	"database/sql"
	"log"
	"time"
)

func archivePending(d reader) (bool, error) {
	var pending bool
	err := d.QueryRow("select exists(select 1 from growth_pending_effect where kind='archive')").Scan(&pending)
	return pending, err
}

// Reconciliation reads confirmed domain records and is safe to repeat. The
// marker is written outside the savepoint so a failed projection survives restart.
func reconcileOptionalEffect(tx *sql.Tx, kind string, now time.Time, required bool) (bool, error) {
	if _, err := tx.Exec("savepoint optional_effect"); err != nil {
		return false, err
	}
	var err error
	if kind == "project" {
		err = awardProjects(tx, now.UnixMilli())
	} else {
		err = reconcileArchives(tx, now)
	}
	if err != nil {
		if required {
			return false, err
		} // The entire explicit archive action must roll back.
		if _, rollbackErr := tx.Exec("rollback to optional_effect"); rollbackErr != nil {
			return false, rollbackErr
		}
		if _, releaseErr := tx.Exec("release optional_effect"); releaseErr != nil {
			return false, releaseErr
		}
		log.Printf("optionele groeiprojectie uitgesteld: %s", kind)
		_, markerErr := tx.Exec("insert or ignore into growth_pending_effect values(?)", kind)
		return false, markerErr
	}
	if _, err = tx.Exec("delete from growth_pending_effect where kind=?", kind); err != nil {
		return false, err
	}
	_, err = tx.Exec("release optional_effect")
	return err == nil, err
}

func recoverOptionalEffects(tx *sql.Tx, now time.Time) (bool, error) {
	recovered := false
	for _, kind := range []string{"project", "archive"} {
		var pending string
		err := tx.QueryRow("select kind from growth_pending_effect where kind=?", kind).Scan(&pending)
		if err == sql.ErrNoRows {
			continue
		}
		if err != nil {
			return false, err
		}
		ok, err := reconcileOptionalEffect(tx, pending, now, false)
		if err != nil {
			return false, err
		}
		recovered = recovered || ok
	}
	return recovered, nil
}

package home

import (
	"database/sql"
	"errors"
	"log"
	"time"
)

var errGrowthPending = errors.New("groeiboeking wacht op herstel")

func markGrowthDay(tx *sql.Tx, date string) error {
	_, err := tx.Exec("insert or ignore into growth_pending_day values(?)", date)
	return err
}

func checkGrowthCurrent(d reader) error {
	var pending bool
	if err := d.QueryRow("select exists(select 1 from growth_pending_day)").Scan(&pending); err != nil {
		return err
	}
	if pending {
		return errGrowthPending
	}
	return nil
}

func flushGrowthDays(tx *sql.Tx, now time.Time) (bool, error) {
	rows, err := tx.Query("select local_day from growth_pending_day order by local_day")
	if err != nil {
		return false, err
	}
	var days []string
	for rows.Next() {
		var day string
		if err := rows.Scan(&day); err != nil {
			rows.Close()
			return false, err
		}
		days = append(days, day)
	}
	rows.Close()
	if err := rows.Err(); err != nil || len(days) == 0 {
		return false, err
	}
	if _, err := tx.Exec("savepoint growth_days"); err != nil {
		return false, err
	}
	var failed error
	for _, day := range days {
		if failed = rebuildGrowthDay(tx, day); failed != nil {
			break
		}
	}
	// Derive permanent cuttings only after all dirty days are consistent.
	if failed == nil {
		failed = finishGrowth(tx, now.UnixMilli())
	}
	if failed == nil {
		_, failed = tx.Exec("delete from growth_pending_day")
	}
	if failed != nil {
		if _, err := tx.Exec("rollback to growth_days"); err != nil {
			return false, err
		}
		log.Print("groeiboeking uitgesteld: projectie niet beschikbaar")
	}
	_, err = tx.Exec("release growth_days")
	return failed == nil && err == nil, err
}

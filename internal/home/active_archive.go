package home

import (
	"database/sql"
	"time"
)

const archiveFresh = 45 * time.Second
const archiveConsentLife = 5 * time.Minute

type ArchiveView struct {
	Enabled, CanWarn, Ready, Confirmed, Archived bool
	Acknowledged, Until                          int64
	Revision                                     int
}

func archiveEnabled(d reader, actor string, seat int) (bool, error) {
	var enabled bool
	err := d.QueryRow("select exists(select 1 from plant_archive_preference where actor=? and seat=?)", actor, seat).Scan(&enabled)
	return enabled, err
}

// Require the current revision on every registered browser, no unidentified
// sessions, and a live session for each browser. This is recent evidence,
// not a guarantee about work created locally after the report.
func archiveSyncReady(d reader, now time.Time, session string) (bool, error) {
	var ready bool
	err := d.QueryRow(`select
	  exists(select 1 from sync_device)
	  and not exists(select 1 from sync_unknown_session)
	  and not exists(select 1 from session s left join sync_session x using(token) where x.token is null)
	  and not exists(select 1 from sync_device d cross join home h where
	    d.epoch<>h.epoch or d.revision<>h.rev or d.queue_state<>'empty' or d.seen_at<? or d.seen_at>?
	    or not exists(select 1 from sync_session x join session s using(token)
	      where x.actor=d.actor and x.device=d.device and s.expires>? and s.touched>?-1209600))
	  and (?='' or exists(select 1 from sync_session where token=?))`,
		now.Add(-archiveFresh).Unix(), now.Unix(), now.Unix(), now.Unix(), session, session).Scan(&ready)
	return ready, err
}

func archiveSince(d reader, seat int) (since int64, err error) {
	required := 1
	if seat == 0 {
		required = 2
	}
	err = d.QueryRow(`select case when count(*)=? and count(*)=count(nullif(
	  case when ?=0 then p.shared_since else p.personal_since end,0))
	  then max(case when ?=0 then p.shared_since else p.personal_since end)
	  else 0 end
	  from plant_archive_preference a join member m on m.id=a.actor and not m.disabled
	  join growth_preference p on p.seat=m.seat
	  where a.seat=? and (?=0 or m.seat=?)`, required, seat, seat, seat, seat, seat).Scan(&since)
	return
}

func vitalityAfterReset(d reader, seat int, since int64, now time.Time) (*Vitality, error) {
	var reset int64
	err := d.QueryRow(`select coalesce(max(restored_at),0) from active_plant_archive
	  where seat=? and restore_reason='manual'`, seat).Scan(&reset)
	if err != nil {
		return nil, err
	}
	return plantVitality(d, seat, max(since, reset), now)
}

func archiveView(d reader, actor string, seat int, condition *Vitality, now time.Time) (*ArchiveView, error) {
	view := &ArchiveView{}
	var err error
	view.Enabled, err = archiveEnabled(d, actor, seat)
	if err != nil || condition == nil || condition.State != "critical" {
		return view, err
	}
	err = d.QueryRow(`select rev,exists(select 1 from active_plant_archive where seat=? and restored_at is null),
	 coalesce(w.acknowledged_at,0),coalesce(w.consent_revision=rev and w.consent_at>=?,0)
	 from home left join plant_archive_warning w on w.actor=? and w.seat=? and w.critical_since=?`,
		seat, now.Add(-archiveConsentLife).UnixMilli(), actor, seat, condition.CriticalSince).
		Scan(&view.Revision, &view.Archived, &view.Acknowledged, &view.Confirmed)
	if err != nil || view.Archived || !view.Enabled {
		return view, err
	}
	since, err := archiveSince(d, seat)
	if err != nil || since == 0 {
		return view, err
	}
	view.CanWarn = true
	if view.Acknowledged == 0 {
		return view, nil
	}
	view.Until = view.Acknowledged + vitalityWarning.Milliseconds()
	if now.UnixMilli() < view.Until {
		return view, nil
	}
	view.Ready, err = archiveSyncReady(d, now, "")
	return view, err
}

func archiveAction(tx *sql.Tx, actor string, a Action, now time.Time, session string) int {
	if a.Quantity == "warning" || a.Quantity == "confirm" {
		pending, err := archivePending(tx)
		if err != nil || pending {
			return 503
		}
	}

	var resident, revision int
	if session == "" {
		return 403
	}
	if err := tx.QueryRow(`select m.seat,h.rev from session s join member m on m.id=s.actor cross join home h
	  where s.token=? and s.actor=? and not m.disabled and s.expires>?`,
		session, actor, now.Unix()).Scan(&resident, &revision); err != nil {
		return 403
	}
	seat := resident
	switch a.Target {
	case "shared":
		seat = 0
	case "personal":
	default:
		return 400
	}

	if a.Quantity == "preference" {
		if a.Enabled {
			_, err := tx.Exec("insert or ignore into plant_archive_preference values(?,?)", actor, seat)
			return archiveWrite(err)
		}
		_, err := tx.Exec("delete from plant_archive_preference where actor=? and seat=?", actor, seat)
		return archiveWrite(err)
	}
	if a.Version != revision+1 {
		return 409
	}
	if a.Quantity == "restore" {
		result, err := tx.Exec(`update active_plant_archive set restored_at=?,restore_reason='manual'
		  where seat=? and restored_at is null`, now.UnixMilli(), seat)
		if err != nil {
			return 503
		}
		n, err := result.RowsAffected()
		if n != 1 || err != nil {
			return 409
		}
		_, err = tx.Exec("delete from plant_archive_warning where seat=?", seat)
		return archiveWrite(err)
	}

	enabled, err := archiveEnabled(tx, actor, seat)
	if err != nil {
		return 503
	}
	since, err := archiveSince(tx, seat)
	if err != nil {
		return 503
	}
	if !enabled || since == 0 {
		return 409
	}
	condition, err := vitalityAfterReset(tx, seat, since, now)
	if err != nil {
		return 503
	}
	if condition.State != "critical" {
		return 409
	}
	view, err := archiveView(tx, actor, seat, condition, now)
	if err != nil {
		return 503
	}
	if view.Archived {
		return 409
	}
	if a.Quantity == "warning" {
		_, err = tx.Exec(`insert into plant_archive_warning(actor,seat,critical_since,acknowledged_at) values(?,?,?,?)
		  on conflict(actor,seat) do update set critical_since=excluded.critical_since,
		  acknowledged_at=excluded.acknowledged_at,consent_revision=null,consent_at=null
		  where plant_archive_warning.critical_since<>excluded.critical_since`, actor, seat, condition.CriticalSince, now.UnixMilli())
		return archiveWrite(err)
	}

	if a.Quantity != "confirm" {
		return 400
	}
	ready, err := archiveSyncReady(tx, now, session)
	if err != nil {
		return 503
	}
	// Freeze while any affected resident is on recorded leave.
	var away bool
	err = tx.QueryRow(`select exists(select 1 from absence a join member m on m.id=a.member_id
	  where (?=0 or m.seat=?) and ? between a.from_day and a.through_day)`, seat, seat, day(now)).Scan(&away)
	if err != nil {
		return 503
	}
	if away || !ready || !view.Ready || view.Confirmed {
		return 409
	}
	if seat == 0 {
		var partner bool
		err = tx.QueryRow(`select exists(select 1 from plant_archive_warning w join member m on m.id=w.actor and not m.disabled
		  where w.seat=0 and w.actor<>? and w.critical_since=? and w.acknowledged_at<=?
		  and w.consent_revision=? and w.consent_at>=? and w.consent_at<=?)`,
			actor, condition.CriticalSince, now.Add(-vitalityWarning).UnixMilli(), revision,
			now.Add(-archiveConsentLife).UnixMilli(), now.UnixMilli()).Scan(&partner)
		if err != nil {
			return 503
		}
		if !partner {
			_, err = tx.Exec(`update plant_archive_warning set consent_revision=?,consent_at=? where actor=? and seat=0`,
				revision+1, now.UnixMilli(), actor)
			return archiveWrite(err)
		}
	}
	_, err = tx.Exec("insert into active_plant_archive(id,seat,archived_at,critical_since,score) values(?,?,?,?,?)",
		a.ID, seat, now.UnixMilli(), condition.CriticalSince, condition.Score)
	return archiveWrite(err)
}

func archiveWrite(err error) int {
	if err != nil {
		return 503
	}
	return 200
}

// Re-evaluate after the domain action and its audit entry, in the same commit.
// Keep old archive rows for history and never mutate the plant/reward ledgers.
func reconcileArchives(tx *sql.Tx, now time.Time) error {
	rows, err := tx.Query(`select seat from plant_archive_warning
	  union select seat from active_plant_archive where restored_at is null`)
	if err != nil {
		return err
	}
	var seats []int
	for rows.Next() {
		var seat int
		if err = rows.Scan(&seat); err != nil {
			rows.Close()
			return err
		}
		seats = append(seats, seat)
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return err
	}
	for _, seat := range seats {
		if err := reconcileArchive(tx, seat, now); err != nil {
			return err
		}
	}
	return nil
}

func reconcileArchive(tx *sql.Tx, seat int, now time.Time) error {
	since, err := archiveSince(tx, seat)
	if err != nil {
		return err
	}
	reason := "opt-out"
	var critical int64
	if since > 0 {
		condition, err := vitalityAfterReset(tx, seat, since, now)
		if err != nil {
			return err
		}
		reason = "recovery"
		if condition.State == "critical" {
			critical = condition.CriticalSince
		}
		var archivedAt int64
		var previousScore int
		err = tx.QueryRow(`select archived_at,score from active_plant_archive where seat=? and restored_at is null`,
			seat).Scan(&archivedAt, &previousScore)
		if err != nil && err != sql.ErrNoRows {
			return err
		}
		if archivedAt > 0 {
			// A backdated correction may improve the old position even if
			// more missed duties would already have erased that improvement.
			historical, err := vitalityAfterReset(tx, seat, since, time.UnixMilli(archivedAt))
			if err != nil {
				return err
			}
			if condition.Score > previousScore || historical.Score > previousScore {
				critical = 0
			}
		}
	}
	if _, err := tx.Exec(`delete from plant_archive_warning where seat=? and critical_since<>?`, seat, critical); err != nil {
		return err
	}
	_, err = tx.Exec(`update active_plant_archive set restored_at=?,restore_reason=?
	  where seat=? and restored_at is null and critical_since<>?`, now.UnixMilli(), reason, seat, critical)
	return err
}

func readArchiveViews(d reader, actor string, seat int, climate *GrowthClimate, now time.Time) error {
	pending, err := archivePending(d)
	if err != nil {
		return err
	}
	if pending {
		return errGrowthPending
	}

	climate.PersonalArchive, err = archiveView(d, actor, seat, climate.Personal, now)
	if err != nil {
		return err
	}
	climate.SharedArchive, err = archiveView(d, actor, 0, climate.Shared, now)
	if err != nil {
		return err
	}
	if climate.PersonalArchive.Archived {
		climate.Personal.State = "dead"
	}
	if climate.SharedArchive.Archived {
		climate.Shared.State = "dead"
	}
	return nil
}

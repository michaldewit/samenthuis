package home

import (
	"database/sql"
	"encoding/json"
	"github.com/michaldewit/samenthuis/data"
	"strings"
	"time"
)

type Action struct {
	RoomEdit                          *roomEdit      `json:",omitempty"`
	Layout                            *layoutChange  `json:",omitempty"`
	Binding                           *objectBinding `json:",omitempty"`
	Targets                           []string       `json:",omitempty"`
	Room                              *string        `json:",omitempty"`
	Physical                          string         `json:",omitempty"`
	Rule                              *Rule          `json:",omitempty"`
	At                                int64
	Title, Load, From, Through        string
	Minutes, Other                    *int
	Enabled                           bool
	ID, Epoch, Kind, Target, Quantity string
	Version                           int
}

func Apply(d *sql.DB, actor string, a Action) int {
	return applyAt(d, actor, a, time.Now())
}

// applyAt is the same transactional path under a controlled test clock.
func applyAt(d *sql.DB, actor string, a Action, clock time.Time) int {
	return applySession(d, actor, a, clock, "")
}

func applySession(d *sql.DB, actor string, a Action, clock time.Time, session string) int {
	if a.ID == "" || a.Target == "" {
		return 400
	}
	tx, e := d.Begin()
	if e != nil {
		return 503
	}
	defer tx.Rollback()
	var epoch, prev string
	var code int
	if tx.QueryRow("select epoch from home").Scan(&epoch) != nil {
		return 503
	}
	if epoch != a.Epoch {
		return 409
	}
	b, _ := json.Marshal(a)
	key := digest(string(b))
	e = tx.QueryRow("select payload_hash,http_code from receipt where actor=? and action_id=?", actor, a.ID).Scan(&prev, &code)
	if e == nil {
		if prev != key {
			return 409
		}
		return code
	}
	if e != sql.ErrNoRows {
		return 503
	}
	now := clock.UnixMilli()
	if a.Kind == "vitalityArchive" {
		code = archiveAction(tx, actor, a, clock, session)
	} else {
		code = change(tx, actor, a, now)
	}
	if code >= 500 {
		return code
	}
	effects := growthEffects(a.Kind)
	if code == 200 {
		if effects&growthCredits != 0 {
			if err := grow(tx, a, now); err != nil {
				return 503
			}
			if _, err := flushGrowthDays(tx, clock); err != nil {
				return 503
			}
		}
		if effects&growthProjects != 0 {
			if _, err := reconcileOptionalEffect(tx, "project", clock, false); err != nil {
				return 503
			}
		}
		if effects&growthMilestones != 0 {
			if _, err := refreshMilestones(tx, clock); err != nil {
				return 503
			}
		}
		if _, e = tx.Exec("update home set rev=rev+1"); e != nil {
			return 503
		}
		if _, e = tx.Exec("insert into activity select rev,?,?,?,?,'{}' from home", actor, a.Target, a.Kind, now); e != nil {
			return 503
		}
		if effects&growthArchives != 0 {
			if _, err := reconcileOptionalEffect(tx, "archive", clock, a.Kind == "vitalityArchive"); err != nil {
				return 503
			}
		}
	}
	if _, e = tx.Exec("insert into receipt select ?,?,?,json_object('ID',?,'Rev',rev),?,? from home", actor, a.ID, key, a.ID, code, now); e != nil {
		return 503
	}
	if tx.Commit() != nil {
		return 503
	}
	return code
}

type growthEffect uint8

const (
	growthCredits growthEffect = 1 << iota
	growthProjects
	growthMilestones
	growthArchives
)

// Only changes to projection inputs need reconciliation. Wall-clock milestones
// are also checked by the planner, independently of interactive actions.
func growthEffects(kind string) growthEffect {
	switch kind {
	case "done", "correct":
		return growthCredits | growthProjects | growthMilestones | growthArchives
	case "undo", "absence", "editAbsence", "cancelAbsence":
		return growthCredits | growthMilestones | growthArchives
	case "skip", "schedule":
		return growthMilestones | growthArchives
	case "take", "later", "growthPreference", "vitalityArchive":
		return growthArchives
	case "project":
		return growthProjects
	default:
		return 0
	}
}

func change(tx *sql.Tx, actor string, a Action, now int64) int {
	switch a.Kind {
	case "layoutSave", "layoutRestore", "layoutRoomEdit":
		return changeLayout(tx, a)
	case "createCustomTask":
		return createCustomTask(tx, a, now)
	case "bindObject":
		return bindTaskObject(tx, a)
	case "growthPreference":
		return changeGrowthPreference(tx, actor, a, now)
	case "memoryStar":
		return starMemory(tx, actor, a)
	case "project":
		return createProject(tx, actor, a, now)
	case "facade":
		return changeFacade(tx, a)
	case "homeMove", "homeUndo", "homeLook":
		return changeHouse(tx, actor, a, now)
	case "bookDisplay":
		// The older book button uses the same placement transaction.
		return displayPlant(tx, actor, a, now)
	case "rewardSave", "rewardState", "redeem", "redemption", "decor", "realPlant":
		return shopAction(tx, actor, a, now)
	case "bookName", "bookNext", "bookCutting", "bookArchive":
		return collect(tx, actor, a, now)
	case "flower", "weekPot":
		return appreciate(tx, actor, a, now)
	case "garden", "renamePlant", "pot":
		return tend(tx, actor, a)
	}
	if a.Kind == "correct" {
		return correct(tx, actor, a, now)
	}
	if a.Kind == "schedule" {
		return reschedule(tx, a, time.UnixMilli(now))
	}
	if a.Kind == "extra" {
		return extra(tx, a.Target, nil, token())
	}
	if a.Kind == "absence" || a.Kind == "editAbsence" || a.Kind == "cancelAbsence" {
		return calendar(tx, actor, a, time.UnixMilli(now))
	}
	if a.Kind == "edit" {
		switch a.Physical {
		case "", "licht", "gemiddeld", "zwaar", "onbekend":
		default:
			return 400
		}
		if a.Minutes == nil || *a.Minutes < 0 || *a.Minutes > 1440 || strings.TrimSpace(a.Title) == "" || len(a.Title) > 160 || (a.Load != "laag" && a.Load != "gemiddeld" && a.Load != "hoog") {
			return 400
		}
		if a.Room != nil && *a.Room != "" && *a.Room != "standaard" {
			var known bool
			if err := tx.QueryRow("select exists(select 1 from json_each(?,'$.rooms') where value->>'id'=?)", data.Rooms, *a.Room).Scan(&known); err != nil {
				return 503
			}
			if !known {
				return 400
			}
		}
		res, e := tx.Exec("update task set title=?,minutes=?,load=?,physical=coalesce(nullif(?,''),physical),enabled=?,room=case when ? is null then room else nullif(?,'standaard') end,version=version+1 where id=? and version=?", a.Title, *a.Minutes, a.Load, a.Physical, a.Enabled, a.Room, a.Room, a.Target, a.Version)
		if e != nil {
			return 503
		}
		if n, _ := res.RowsAffected(); n != 1 {
			return 409
		}
		if a.Target == "T35" || a.Target == "T09" || a.Target == "T36" {
			if _, e = tx.Exec("update task set enabled=?,version=version+1 where id in ('T35','T09','T36')", a.Enabled); e != nil {
				return 503
			}
		}
		return 200
	}
	if a.Kind == "add" {
		label := strings.Join(strings.Fields(a.Target), " ")
		if label == "" || len(label) > 128 || len(a.Quantity) > 64 {
			return 400
		}
		key := strings.ToLower(label)
		var qty string
		e := tx.QueryRow("select quantity from grocery where normalized=? and state='open'", key).Scan(&qty)
		if e == nil {
			if qty == a.Quantity {
				return 200
			}
			return 409
		}
		if e != sql.ErrNoRows {
			return 503
		}
		if _, e = tx.Exec("insert into grocery values(?,?,?,?,'open',1,?,?)", token(), label, key, a.Quantity, actor, now); e != nil {
			return 503
		}
		return 200
	}
	if a.Kind != "done" {
		var result sql.Result
		var e error
		switch a.Kind {
		case "buy":
			result, e = tx.Exec("update grocery set state='bought',version=version+1,changed_by=?,changed_at=? where id=? and version=? and state='open'", actor, now, a.Target, a.Version)
		case "take":
			result, e = tx.Exec("update occurrence set assigned=?,version=version+1 where id=? and version=? and status='open'", actor, a.Target, a.Version)
		case "skip":
			result, e = tx.Exec("update occurrence set status='skipped',version=version+1 where id=? and version=? and status in ('open','review')", a.Target, a.Version)
		case "later":
			result, e = tx.Exec("update occurrence set due_at=?,version=version+1 where id=? and version=? and status='open'", time.UnixMilli(now).In(zone).AddDate(0, 0, 1).UnixMilli(), a.Target, a.Version)
		case "undo":
			var children int
			if tx.QueryRow("select count(*) from occurrence where parent_id=? and status!='cancelled'", a.Target).Scan(&children) != nil {
				return 503
			}
			if children > 0 {
				return 409
			}
			result, e = tx.Exec("update occurrence set status='open',version=version+1 where id=? and version=? and status in ('done','skipped') and not exists(select 1 from occurrence n where n.schedule_id=occurrence.schedule_id and n.original_day>occurrence.original_day)", a.Target, a.Version)
			if e == nil {
				if n, _ := result.RowsAffected(); n == 1 {
					if _, e = tx.Exec("update schedule set next_person=(select previous_rotation from completion where occurrence_id=? and undone_at is null) where id=(select schedule_id from occurrence where id=?) and exists(select 1 from completion where occurrence_id=? and undone_at is null)", a.Target, a.Target, a.Target); e != nil {
						return 503
					}
					if _, e = tx.Exec("update completion set undone_at=? where occurrence_id=? and undone_at is null", now, a.Target); e != nil {
						return 503
					}
				}
			}
		default:
			return 400
		}
		if e != nil {
			return 503
		}
		if n, _ := result.RowsAffected(); n != 1 {
			return 409
		}
		return 200
	}
	if a.Minutes != nil && (*a.Minutes < 0 || *a.Minutes > 1440) || a.Other != nil && (*a.Other < 0 || *a.Other > 1440) {
		return 400
	}
	done := now
	if a.At != 0 {
		if a.At > now+5*60000 || a.At < now-30*86400000 {
			return 409
		}
		done = a.At
	}
	var mins int
	e := tx.QueryRow("update occurrence set status='done',version=version+1 where id=? and version=? and status in ('open','review') returning coalesce(json_extract(snapshot,'$.minutes'),0)", a.Target, a.Version).Scan(&mins)
	if e == sql.ErrNoRows {
		return 409
	}
	if e != nil {
		return 503
	}
	id := token()
	if _, e = tx.Exec("insert into completion values(?,?,?,?,?,?,null,(select next_person from schedule where id=(select schedule_id from occurrence where id=?)))", id, a.Target, actor, actor, done, now, a.Target); e != nil {
		return 503
	}
	if a.Minutes != nil {
		mins = *a.Minutes
	}
	if a.Other != nil {
		if _, e = tx.Exec("insert into effort select ?,id,?,0 from member where id<>?", id, *a.Other, actor); e != nil {
			return 503
		}
	}
	if _, e = tx.Exec("insert into effort values(?,?,?,?)", id, actor, mins, a.Minutes == nil); e != nil {
		return 503
	}
	if _, e = tx.Exec("update schedule set next_person=(select id from member where id<>?) where rotation='alternate' and task_id=(select p.task_id from occurrence o join schedule p on p.id=o.schedule_id where o.id=?) and (ends_exclusive is null or ends_exclusive>?) and not exists(select 1 from absence a join occurrence o on o.id=? where a.member_id=o.planned and o.original_day between a.from_day and a.through_day)", actor, a.Target, day(time.UnixMilli(now)), a.Target); e != nil {
		return 503
	}
	return follow(tx, a.Target)
}

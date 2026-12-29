package home

import (
	"database/sql"
	"encoding/json"
	"slices"
	"time"
)

// V1 is attached to the scheduled day. Two days of each eight-day cycle are calm.
var cloudCycle = []string{"", "stapel", "regen", "", "sluier", "stapel", "storm", "regen"}

type cloudEvent struct {
	ID, Label, Effect string
	Percent           int
}

var cloudCatalog = map[string]cloudEvent{
	"zon":    {"zon", "Zonneschijn", "Taken die jullie allebei mogen oppakken", 115},
	"stapel": {"stapel", "Stapelwolk", "Klusjes van maximaal tien minuten", 115},
	"regen":  {"regen", "Regenwolk", "Schoonmaak en was", 120},
	"storm":  {"storm", "Stormwolk", "Klussen vanaf 31 geplande minuten", 125},
	"sluier": {"sluier", "Sluierwolk", "Organisatie en administratie", 120},
	"inhaal": {"inhaal", "Inhaalbonus", "Een volgende terugkeergrens is verstreken", 100},
}

func cloudOn(date time.Time) cloudEvent {
	y, m, d := date.In(zone).Date()
	civil := time.Date(y, m, d, 0, 0, 0, 0, time.UTC).Unix() / 86400
	index := ((civil % 8) + 8) % 8
	// V2 starts on an Amsterdam calendar date. Preserve every earlier forecast.
	if index == 3 && day(date) >= "2026-12-24" {
		return cloudCatalog["zon"]
	}
	return cloudCatalog[cloudCycle[index]]
}

func cloudFor(date time.Time, category string, minutes int, rotation string) cloudEvent {
	cloud := cloudOn(date)
	if category == "Katten" {
		return cloudEvent{}
	}
	switch cloud.ID {
	case "zon":
		if rotation == "anyone" {
			return cloud
		}
	case "stapel":
		if minutes > 0 && minutes <= 10 {
			return cloud
		}
	case "regen":
		if category == "Schoonmaak" || category == "Was" {
			return cloud
		}
	case "storm":
		if minutes >= 31 {
			return cloud
		}
	case "sluier":
		if category == "Organisatie" {
			return cloud
		}
	}
	return cloudEvent{}
}

func boosted(base int, cloud cloudEvent) int {
	return base + min(base/4, (base*max(0, cloud.Percent-100)+50)/100)
}

// Reaching a second scheduled date replaces work that could have been done.
// Yield grows after two full grace days, then levels off. Use Amsterdam calendar days
func catchup(rule Rule, start, original, today time.Time, end string) cloudEvent {
	if !slices.Contains([]string{"daily", "weekly", "monthly"}, rule.Kind) {
		return cloudEvent{}
	}
	for next := original.AddDate(0, 0, 1); next.Before(today); next = next.AddDate(0, 0, 1) {
		if end != "" && day(next) >= end {
			break
		}
		if !matches(rule, start, time.Time{}, next) {
			continue
		}
		for i := range 3 {
			if !today.Before(next.AddDate(0, 0, 7-i*2)) {
				e := cloudCatalog["inhaal"]
				e.Percent = 120 - i*5
				return e
			}
		}
		break
	}
	return cloudEvent{}
}

type occurrenceWeather struct {
	id, category, rotation, scheduled, slot, raw, start, end string
	due                                                      int64
	estimate                                                 int
	excluded, absent                                         bool
	previousID                                               sql.NullString
	previousPercent                                          sql.NullInt64
}

// Batch the inputs for a snapshot while using the same decision as completion.
func occurrenceClouds(d reader, ids []string, at time.Time) (map[string]cloudEvent, error) {
	result := make(map[string]cloudEvent, len(ids))
	if len(ids) == 0 {
		return result, nil
	}
	encoded, err := json.Marshal(ids)
	if err != nil {
		return nil, err
	}
	rows, err := d.Query(`select o.id,t.category,p.rotation,o.original_day,o.slot,p.rule,p.starts,coalesce(p.ends_exclusive,''),o.due_at,
 coalesce(o.snapshot->>'minutes',0),o.slot=o.id or o.parent_id is not null,
 exists(select 1 from absence where through_day>=o.original_day and from_day<=?),
 case when previous.rowid is not null then coalesce(g.boost,'') end,
 case when previous.rowid is not null then coalesce(g.percent,100) end
 from json_each(?) selected
 join occurrence o on o.id=selected.value join schedule p on p.id=o.schedule_id join task t on t.id=p.task_id
 left join completion previous on previous.rowid=(
   select c.rowid from completion c left join growth_source source on c.id=source.completion_id
   where c.occurrence_id=o.id and (c.undone_at is not null or source.completion_id is not null)
   order by c.rowid limit 1)
 left join growth_source g on previous.id=g.completion_id`, day(at), string(encoded))
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var input occurrenceWeather
		if err := rows.Scan(&input.id, &input.category, &input.rotation, &input.scheduled, &input.slot, &input.raw, &input.start, &input.end, &input.due, &input.estimate, &input.excluded, &input.absent, &input.previousID, &input.previousPercent); err != nil {
			return nil, err
		}
		result[input.id], err = input.event(at)
		if err != nil {
			return nil, err
		}
	}
	return result, rows.Err()
}

func occurrenceCloud(d reader, id string, at time.Time) (cloudEvent, error) {
	events, err := occurrenceClouds(d, []string{id}, at)
	if err != nil {
		return cloudEvent{}, err
	}
	event, ok := events[id]
	if !ok {
		return cloudEvent{}, sql.ErrNoRows
	}
	return event, nil
}

func (input occurrenceWeather) event(at time.Time) (cloudEvent, error) {
	if input.previousID.Valid {
		event := cloudCatalog[input.previousID.String]
		event.Percent = int(input.previousPercent.Int64)
		return event, nil
	}
	if input.excluded || input.id == "start" || input.category == "Katten" {
		return cloudEvent{}, nil
	}
	var rule Rule
	if err := json.Unmarshal([]byte(input.raw), &rule); err != nil {
		return cloudEvent{}, err
	}
	original, err := time.ParseInLocation(time.DateOnly, input.scheduled, zone)
	if err != nil {
		return cloudEvent{}, err
	}
	if !slices.Contains([]string{"daily", "weekly", "monthly", "after_done"}, rule.Kind) || input.due != slotTime(original, input.slot).UnixMilli() || input.scheduled > day(at) {
		return cloudEvent{}, nil
	}
	cloud := cloudFor(original, input.category, input.estimate, input.rotation)
	if input.absent {
		return cloud, nil
	}
	startDate, err := time.ParseInLocation(time.DateOnly, input.start, zone)
	if err != nil {
		return cloudEvent{}, err
	}
	today, err := time.ParseInLocation(time.DateOnly, day(at), zone)
	if err != nil {
		return cloudEvent{}, err
	}
	late := catchup(rule, startDate, original, today, input.end)
	if late.Percent > cloud.Percent {
		return late, nil
	}
	return cloud, nil
}

func visibleCloud(now time.Time, visible bool) *cloudEvent {
	e := cloudOn(now)
	if !visible || e.ID == "" {
		return nil
	}
	return &e
}

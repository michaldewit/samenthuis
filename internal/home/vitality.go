package home

import (
	"database/sql"
	"slices"
	"time"
)

const (
	vitalityGrace    = 36 * time.Hour
	vitalityWarning  = 48 * time.Hour
	vitalityDamage   = 12 // At most one deduction per Amsterdam calendar day.
	vitalityRecovery = 22 // At most one recovery per Amsterdam calendar day.
)

type Vitality struct {
	Score         int
	State         string
	CriticalSince int64
	RecoverUntil  int64
}

type GrowthClimate struct {
	PersonalOptIn, SharedOptIn     bool
	Personal, Shared               *Vitality
	PersonalArchive, SharedArchive *ArchiveView
	Sarcasm                        string
	Cat                            *CatReaction
}

func changeGrowthPreference(tx *sql.Tx, actor string, a Action, now int64) int {
	if a.Version != 1 {
		return 400
	}
	var seat int
	if err := tx.QueryRow("select seat from member where id=? and disabled=0", actor).Scan(&seat); err != nil {
		return 403
	}
	switch a.Target {
	case "personal", "shared":
		if a.Quantity != "" {
			return 400
		}
		column := "personal_since"
		if a.Target == "shared" {
			column = "shared_since"
		}
		value := int64(0)
		if a.Enabled {
			value = now
		}
		// Repeated opt-in keeps the original start. Opt-out is immediate.
		if _, err := tx.Exec("insert into growth_preference(seat,"+column+") values(?,?) on conflict(seat) do update set "+column+"=case when excluded."+column+"=0 then 0 when growth_preference."+column+"=0 then excluded."+column+" else growth_preference."+column+" end", seat, value); err != nil {
			return 503
		}
	case "cat":
		mode := slices.Index([]string{"uit", "mild", "droog"}, a.Quantity)
		if mode < 0 {
			return 400
		}
		if _, err := tx.Exec("insert into growth_preference(seat,sarcasm) values(?,?) on conflict(seat) do update set sarcasm=excluded.sarcasm", seat, mode); err != nil {
			return 503
		}
	default:
		return 400
	}
	return 200
}

type vitalityEvent struct {
	at    int64
	delta int
}

// Projection over current authoritative occurrences and completions. A late
// offline completion rewrites the outcome by done_at. Undo, an absence or a
// postponement cannot leave phantom deductions behind. Nothing spends seeds.
func plantVitality(d reader, seat int, since int64, now time.Time) (*Vitality, error) {
	rows, err := d.Query(`
select o.due_at, coalesce(c.done_at,0), o.original_day, m.id
from occurrence o
join schedule s on s.id=o.schedule_id
join member m on m.id=o.planned and m.disabled=0
left join completion c on c.occurrence_id=o.id and c.undone_at is null
where (?=0 or m.seat=?) and o.assigned=o.planned and o.id<>'start'
  and o.due_at between ? and ? and o.slot<>o.id and o.chain is null
  and s.rule->>'kind' in ('daily','weekly','monthly','after_done')
  and o.status in ('open','review','done')
  and not exists(select 1 from activity a where a.target=o.id and a.kind in ('take','later'))`,
		seat, seat, since, now.Add(-vitalityGrace).UnixMilli())
	if err != nil {
		return nil, err
	}
	type duty struct {
		due, done     int64
		original, who string
	}
	var duties []duty
	for rows.Next() {
		var o duty
		if err = rows.Scan(&o.due, &o.done, &o.original, &o.who); err != nil {
			rows.Close()
			return nil, err
		}
		duties = append(duties, o)
	}
	rows.Close()
	if err = rows.Err(); err != nil {
		return nil, err
	}
	type leave struct{ who, from, through string }
	leaves, err := d.Query("select member_id,from_day,through_day from absence")
	if err != nil {
		return nil, err
	}
	var absences []leave
	for leaves.Next() {
		var l leave
		if err = leaves.Scan(&l.who, &l.from, &l.through); err != nil {
			leaves.Close()
			return nil, err
		}
		absences = append(absences, l)
	}
	leaves.Close()
	if err = leaves.Err(); err != nil {
		return nil, err
	}
	var events []vitalityEvent
	for _, o := range duties {
		late := o.due + vitalityGrace.Milliseconds()
		if o.done != 0 && o.done <= late {
			continue
		}
		lateDay := day(time.UnixMilli(late))
		if slices.ContainsFunc(absences, func(l leave) bool {
			return (seat == 0 || l.who == o.who) && l.from <= lateDay && l.through >= o.original
		}) {
			continue
		}
		events = append(events, vitalityEvent{late, -vitalityDamage})
		if o.done > late && o.done <= now.UnixMilli() {
			events = append(events, vitalityEvent{o.done, vitalityRecovery})
		}
	}
	return scoreVitality(events), nil
}

func scoreVitality(events []vitalityEvent) *Vitality {
	slices.SortFunc(events, func(a, b vitalityEvent) int {
		if a.at == b.at {
			return a.delta - b.delta
		}
		if a.at < b.at {
			return -1
		}
		return 1
	})
	v := &Vitality{Score: 100}
	var damageDay, recoverDay string
	for _, event := range events {
		date := day(time.UnixMilli(event.at))
		if event.delta < 0 {
			if date == damageDay {
				continue
			}
			damageDay = date
		} else {
			if v.Score == 100 || date == recoverDay {
				continue
			}
			recoverDay = date
		}
		v.Score = min(100, max(0, v.Score+event.delta))
		if v.Score >= 25 {
			v.CriticalSince = 0
		} else if v.CriticalSince == 0 {
			v.CriticalSince = event.at
		}
	}
	switch {
	case v.Score >= 85:
		v.State = "healthy"
	case v.Score >= 70:
		v.State = "thirsty"
	case v.Score >= 50:
		v.State = "drooping"
	case v.Score >= 25:
		v.State = "wilting"
	default:
		v.State = "critical"
		v.RecoverUntil = v.CriticalSince + vitalityWarning.Milliseconds()
	}
	return v
}

func readGrowthClimate(d reader, seat int, visible bool, now time.Time) (*GrowthClimate, error) {
	c := &GrowthClimate{}
	var personal, shared, partner int64
	var tone int
	err := d.QueryRow(`select coalesce(p.personal_since,0),coalesce(p.shared_since,0),coalesce(p.sarcasm,0),
 coalesce((select coalesce(q.shared_since,0) from member other left join growth_preference q using(seat) where other.seat<>m.seat and other.disabled=0),0)
 from member m left join growth_preference p using(seat) where m.seat=?`, seat).Scan(&personal, &shared, &tone, &partner)
	if err != nil {
		return nil, err
	}
	c.PersonalOptIn, c.SharedOptIn = personal > 0, shared > 0
	c.Sarcasm = []string{"uit", "mild", "droog"}[tone]
	if !visible {
		return c, nil
	}
	if personal > 0 {
		c.Personal, err = vitalityAfterReset(d, seat, personal, now)
		if err != nil {
			return nil, err
		}
	}
	if shared > 0 && partner > 0 {
		c.Shared, err = vitalityAfterReset(d, 0, max(shared, partner), now)
		if err != nil {
			return nil, err
		}
	}
	if tone > 0 {
		c.Cat, err = contextualCat(d, c.Sarcasm, c.Personal, c.Shared, now)
	}
	return c, err
}

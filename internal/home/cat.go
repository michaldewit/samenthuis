package home

import (
	"crypto/sha256"
	"encoding/binary"
	"encoding/json"
	"fmt"
	"slices"
	"strings"
	"time"

	"github.com/michaldewit/samenthuis/data"
)

type catLine struct{ ID, Tone, Text string }
type catRule struct {
	ID, Pose                                 string
	Priority, CooldownMinutes, MaxAgeMinutes int
	Lines                                    []catLine
}
type CatReaction struct{ ID, Pose, Text string }

func loadCatCatalogue(content string) ([]catRule, error) {
	var catalogue struct {
		Version int
		Rules   []catRule
	}
	if err := json.Unmarshal([]byte(content), &catalogue); err != nil {
		return nil, err
	}
	poses := map[string]string{"critical": "dramatic", "missed": "judging", "drooping": "disappointed", "together": "impressed", "done": "satisfied", "cutting": "curious", "quiet": "sleeping"}
	seen, lines := map[string]bool{}, map[string]bool{}
	if catalogue.Version != 1 || len(catalogue.Rules) != len(poses) {
		return nil, fmt.Errorf("katcatalogus: versie of aantal regels")
	}
	for _, rule := range catalogue.Rules {
		if seen[rule.ID] || poses[rule.ID] != rule.Pose || rule.Pose == "" || rule.Priority < 1 || rule.CooldownMinutes < 30 || rule.MaxAgeMinutes < 0 {
			return nil, fmt.Errorf("katcatalogus: ongeldige regel %q", rule.ID)
		}
		seen[rule.ID] = true
		var mild, dry bool
		for _, line := range rule.Lines {
			if !strings.HasPrefix(line.ID, rule.ID+"-") || lines[line.ID] || strings.TrimSpace(line.Text) == "" || len(line.Text) > 300 || (line.Tone != "mild" && line.Tone != "droog") {
				return nil, fmt.Errorf("katcatalogus: ongeldige regeltekst %q", line.ID)
			}
			mild = mild || line.Tone == "mild"
			dry = dry || line.Tone == "droog"
			lines[line.ID] = true
		}
		if !mild || !dry {
			return nil, fmt.Errorf("katcatalogus: ontbrekende toon bij %q", rule.ID)
		}
	}
	slices.SortFunc(catalogue.Rules, func(a, b catRule) int {
		if a.Priority == b.Priority {
			return strings.Compare(a.ID, b.ID)
		}
		return b.Priority - a.Priority
	})
	return catalogue.Rules, nil
}

var catRules, catCatalogueError = loadCatCatalogue(data.Cat)

// Timestamps of durable events and a fixed clock bucket make refreshes and
// concurrent clients deterministic. The cat doesn't create notification jobs.
func selectCat(tone string, hits map[string]int64, now time.Time) *CatReaction {
	if tone != "mild" && tone != "droog" {
		return nil
	}
	for _, rule := range catRules {
		at, found := hits[rule.ID]
		if !found || at > now.UnixMilli() || rule.MaxAgeMinutes > 0 && now.UnixMilli()-at > int64(rule.MaxAgeMinutes)*time.Minute.Milliseconds() {
			continue
		}
		bucket := now.Unix() / (60 * int64(rule.CooldownMinutes))
		seed := sha256.Sum256([]byte(fmt.Sprintf("kat-v1/%s/%d/%s", rule.ID, bucket, tone)))
		var pool []catLine
		for _, candidate := range rule.Lines {
			if candidate.Tone == tone {
				pool = append(pool, candidate)
			}
		}
		line := pool[binary.BigEndian.Uint64(seed[:8])%uint64(len(pool))]
		return &CatReaction{line.ID, rule.Pose, line.Text}
	}
	return nil
}

func contextualCat(d reader, tone string, personal, shared *Vitality, now time.Time) (*CatReaction, error) {
	if catCatalogueError != nil {
		return nil, catCatalogueError
	}
	hits := map[string]int64{"quiet": now.UnixMilli()}
	for _, plant := range []*Vitality{personal, shared} {
		if plant == nil {
			continue
		}
		switch plant.State {
		case "critical":
			hits["critical"] = plant.CriticalSince
		case "drooping", "wilting":
			hits["drooping"] = now.UnixMilli()
		}
	}
	var done, team, cutting int64
	var overdue bool
	midnight, _ := time.ParseInLocation(time.DateOnly, day(now), zone)
	err := d.QueryRow(`select
 coalesce((select max(done_at) from completion where undone_at is null and done_at<=?),0),
 coalesce((select max(first_at) from (select performer,min(done_at) first_at from completion where undone_at is null and done_at between ? and ? group by performer) having count(*)=2),0),
 coalesce((select max(earned_at) from cutting where earned_at<=?),0),
 exists(select 1 from occurrence o join member m on m.id=o.planned and m.disabled=0 join schedule s on s.id=o.schedule_id
 where o.status in ('open','review') and o.assigned=o.planned and o.id<>'start' and o.slot<>o.id and o.chain is null
 and s.rule->>'kind' in ('daily','weekly','monthly','after_done') and o.due_at<=?
 and not exists(select 1 from activity a where a.target=o.id and a.kind in ('take','later'))
 and not exists(select 1 from absence a where a.member_id=o.planned and a.from_day<=? and a.through_day>=o.original_day))`,
		now.UnixMilli(), midnight.UnixMilli(), now.UnixMilli(), now.UnixMilli(), now.Add(-vitalityGrace).UnixMilli(), day(now)).Scan(&done, &team, &cutting, &overdue)
	if err != nil {
		return nil, err
	}
	for id, at := range map[string]int64{"done": done, "together": team, "cutting": cutting} {
		if at > 0 {
			hits[id] = at
		}
	}
	if overdue {
		hits["missed"] = now.UnixMilli()
	}
	return selectCat(tone, hits, now), nil
}

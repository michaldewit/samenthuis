package home

import (
	"database/sql"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"
)

type Species struct {
	ID, Name, Botanical, Rarity, Description, Hint, Fit string
}

var species = []Species{
	{"pilea", "Pannenkoekplant", "Pilea peperomioides", "Gewoon", "Ronde bladeren aan lange stelen.", "Startplant voor de eerste bewoner.", "Pot · vensterbank"},
	{"graslelie", "Graslelie", "Chlorophytum comosum", "Gewoon", "Frisse, gebogen bladeren met een lichte middenstreep.", "Rond 10 taken af.", "Pot of hanger · lichte plek"},
	{"sansevieria", "Sansevieria", "Dracaena trifasciata", "Bijzonder", "Rechte, stevige bladeren met een gouden rand.", "Rond een afgesproken week samen af.", "Smalle pot · vloer of vensterbank"},
	{"erwtenplant", "Erwtenplant", "Curio rowleyanus", "Bijzonder", "Hangende strengen met ronde blaadjes.", "Rond 10 volledige wasketens af.", "Hanger of hoge plank"},
	{"calathea", "Calathea", "Goeppertia roseopicta", "Gewoon", "Ovale bladeren met fijne roze nerven.", "Startplant voor de tweede bewoner. Vijf maaltijdplannen openen een variant.", "Pot · indirect licht"},
	{"monstera", "Monstera", "Monstera deliciosa", "Gewoon", "Brede groene bladeren met diepe insnijdingen.", "Jullie startplant. Een eigen stekje volgt bij de eerste volgroeide monstera.", "Pot · vensterbank of vloer"},
	{"alocasia", "Alocasia", "Alocasia amazonica", "Zeldzaam", "Pijlvormige bladeren met lichte nerven.", "Voltooi 25 taken met gezamenlijke inspanning.", "Pot · indirect licht"},
	{"orchidee", "Orchidee", "Phalaenopsis amabilis", "Zeldzaam", "Zachte bloemen boven brede bladeren.", "Rond vier gezamenlijke weken af. Die hoeven elkaar niet op te volgen.", "Pot · lichte plek"},
	{"albo", "Monstera albo", "Monstera deliciosa ‘Albo Variegata’", "Uitzonderlijk", "De bladeren hebben per blad een andere crèmekleurige tekening.", "Draag in drie verschillende kalendermaanden bij.", "Pot · lichte plek"},
	{"bonsai", "Bonsai", "Ficus microcarpa", "Uitzonderlijk", "Een brede kroon boven een gebogen stam.", "Vier het eerste jaar sinds jullie groeigeschiedenis begon.", "Lage schaal · lichte plek"},
	{"varen", "Krulvaren", "Nephrolepis exaltata", "Bijzonder", "Lichtgroene blaadjes langs overhangende veren.", "Kweek samen drie volgroeide planten.", "Hanger · indirect licht"},
	{"bergpalm", "Bergpalm", "Chamaedorea elegans", "Zeldzaam", "Een zachte waaier van uitgespreide groene deelbladen.", "Kweek samen acht volgroeide planten.", "Ruime pot · lichte plek"},
}

type Specimen struct {
	ID, Species, Name, Resident, Source string
	Seat, Version                       int
	Acquired                            int64
	Displayed, Stored, Archived         bool
}
type Book struct {
	Catalogue    []Species
	Plants       []Specimen
	Unlocked     []string
	Next         string
	FreeCuttings []int
}

func unlockPlants(tx *sql.Tx, now time.Time) (int64, error) {
	var since int64
	if err := tx.QueryRow("select since from collection_clock").Scan(&since); err != nil {
		return 0, err
	}
	anniversary := time.UnixMilli(since).In(zone).AddDate(1, 0, 0)
	res, err := tx.Exec(`insert or ignore into species_unlock
 with due(species,seat,source) as (
  select 'pilea',1,'starter' union all select 'calathea',2,'starter' union all select 'monstera',0,'starter'
  union all select 'graslelie',seat,'10 taken' from growth_credit where seat>0 group by seat having count(*)>=10
  union all select 'sansevieria',0,'eerste week' where exists(select 1 from week_cutting)
  union all select 'erwtenplant',0,'10 wasketens' where (select count(*) from occurrence o join completion c on c.occurrence_id=o.id join growth_source g on g.completion_id=c.id join schedule s on s.id=o.schedule_id where s.task_id='T36' and c.undone_at is null and o.chain is not null)>=10
  union all select 'calathea',seat,'5 maaltijdplannen' from growth_credit c join occurrence o on o.id=c.source join schedule s on s.id=o.schedule_id where c.seat>0 and s.task_id='T22' group by seat having count(*)>=5
  union all select 'monstera',seat,'eerste volgroeide monstera' from member where exists(select 1 from cutting where seat=0)
  union all select 'alocasia',0,'25 gezamenlijke afvinkingen' where (select count(*) from (select source from growth_credit where seat>0 group by source having count(*)=2))>=25
  union all select 'orchidee',0,'vier weken' where (select count(*) from week_cutting)>=4
  union all select 'albo',0,'drie kalendermaanden' where (select count(distinct substr(local_day,1,7)) from growth_credit where seat>0)>=3
  union all select 'varen',0,'drie volgroeide planten' where (select count(*) from cutting)>=3
  union all select 'bergpalm',0,'acht volgroeide planten' where (select count(*) from cutting)>=8
  union all select 'bonsai',0,'eerste verjaardag' where ?
 ) select species,seat,?,source from due`, !now.Before(anniversary), now.UnixMilli())
	if err != nil {
		return 0, err
	}
	// Preserve the starter provenance at migration even for a household that has
	// not opened the book yet.
	return res.RowsAffected()
}

func plantBook(d reader, seat int) (*Book, error) {
	b := &Book{Catalogue: species, Plants: []Specimen{}, Unlocked: []string{}, FreeCuttings: []int{}}
	rows, err := d.Query(`select p.id,p.species,case when p.source='starter' then g.name else p.name end,
 coalesce(m.name,''),p.source,p.seat,case when p.source='starter' then g.version else p.version end,p.acquired,exists(select 1 from house_placement x where x.item=p.id and x.slot like 'raam-%'),not exists(select 1 from house_placement x where x.item=p.id),p.archived
 from specimen p join plant g using(seat) left join member m using(seat) order by p.acquired,p.id`)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var p Specimen
		if err = rows.Scan(&p.ID, &p.Species, &p.Name, &p.Resident, &p.Source, &p.Seat, &p.Version, &p.Acquired, &p.Displayed, &p.Stored, &p.Archived); err != nil {
			rows.Close()
			return nil, err
		}
		b.Plants = append(b.Plants, p)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	rows, err = d.Query("select distinct species from species_unlock where seat in (0,?) order by species", seat)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var id string
		if err = rows.Scan(&id); err != nil {
			rows.Close()
			return nil, err
		}
		b.Unlocked = append(b.Unlocked, id)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	rows, err = d.Query("select c.cycle from cutting c where c.seat=? and not exists(select 1 from specimen p where p.seat=c.seat and p.cycle=c.cycle) order by c.cycle", seat)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var n int
		if err = rows.Scan(&n); err != nil {
			rows.Close()
			return nil, err
		}
		b.FreeCuttings = append(b.FreeCuttings, n)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	err = d.QueryRow("select coalesce((select species from next_species where seat=?),'')", seat).Scan(&b.Next)
	return b, err
}

func collect(tx *sql.Tx, actor string, a Action, now int64) int {
	var seat int
	if tx.QueryRow("select seat from member where id=?", actor).Scan(&seat) != nil {
		return 403
	}
	var res sql.Result
	var err error
	switch a.Kind {
	case "bookArchive":
		res, err = tx.Exec(`update specimen set archived=?,version=version+1
		  where id=? and seat=? and source<>'starter' and version=? and archived<>?
		  and not exists(select 1 from house_placement where item=specimen.id)`,
			a.Enabled, a.Target, seat, a.Version, a.Enabled)
		if err == nil {
			if n, _ := res.RowsAffected(); n == 1 {
				if _, err = tx.Exec("update house_state set version=version+1"); err != nil {
					return 503
				}
			}
		}
	case "bookName":
		name := strings.TrimSpace(a.Title)
		if utf8.RuneCountInString(name) > 32 {
			return 400
		}
		if a.Target == fmt.Sprintf("starter-%d", seat) {
			res, err = tx.Exec("update plant set name=?,version=version+1 where seat=? and version=?", name, seat, a.Version)
		} else {
			res, err = tx.Exec("update specimen set name=?,version=version+1 where id=? and seat=? and version=?", name, a.Target, seat, a.Version)
		}
	case "bookNext", "bookCutting":
		var allowed bool
		if err = tx.QueryRow("select exists(select 1 from species_unlock where species=? and seat in (0,?))", a.Title, seat).Scan(&allowed); err != nil {
			return 503
		}
		if !allowed || a.Target != "self" {
			return 409
		}
		if a.Kind == "bookNext" {
			res, err = tx.Exec("insert into next_species values(?,?) on conflict(seat) do update set species=excluded.species", seat, a.Title)
		} else {
			res, err = tx.Exec(`insert or ignore into specimen(id,seat,species,acquired,source,cycle)
     select ?,seat,?,?,'stekje',cycle from cutting where seat=? and cycle=?`, token(), a.Title, now, seat, a.Version)
		}
	}
	if err != nil {
		return 503
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

package home

import (
	"database/sql"
	"strings"
	"time"
	"unicode/utf8"
)

const dropsPerSeed = 20
const seedsPerSun = 2
const seedsPerWeek = 5
const longOpenSeeds = 2

type Item struct {
	ID, Name, Fit string
	Cost          int
}

var seasonal = map[string][]Item{
	"lente":  {{"tulp", "Tulpen", "Bloemenbed", 3}, {"hyacint", "Hyacinten", "Bloemenbed", 3}, {"narcis", "Narcissen", "Bloemenvaas", 3}, {"lentevlag", "Lentevlag", "Raam", 4}},
	"zomer":  {{"zonnebloem", "Zonnebloem", "Bloemenbed", 3}, {"citrus", "Citrusboompje", "Terras", 5}, {"lavendel", "Lavendel", "Bloemenbed", 3}, {"zomerstoel", "Terrasstoel", "Terras", 5}},
	"herfst": {{"pompoen", "Pompoen", "Terras", 3}, {"herfstblad", "Herfsttakken", "Bloemenvaas", 3}, {"herfstlamp", "Warme lantaarn", "Raam", 4}},
	"winter": {{"amaryllis", "Amaryllis", "Bloemenvaas", 3}, {"miniatuurboom", "Miniatuurboom", "Terras", 5}, {"lichtjes", "Lichtslinger", "Dakrand", 4}},
}

func currentItems(now time.Time) []Item {
	return append(append([]Item(nil), shopItems...), seasonal[season(now)]...)
}

var shopItems = []Item{
	{"clay", "Kleipot", "Vensterbank", 0}, {"blue", "Keramieken pot", "Vensterbank", 4},
	{"hanger", "Hangpot", "Woonkamer", 5}, {"shelf", "Eiken plank", "Woonkamer", 7},
	{"can", "Gieter", "Keuken", 4}, {"chair", "Tuinbankje", "Balkon", 8},
	{"garland", "Raamslinger", "Raam", 5}, {"lantern", "Seizoenslantaarn", "Balkon", 6},
	{"variegated", "Bonte bladvariant", "Vensterbank", 9},
}

type Wallet struct{ Earned, Spent, Reserved, Available, Correction int }
type Reward struct {
	ID, Scope, Name, State string
	Cost, Version          int
}
type Redemption struct {
	ID, Label, State, Name string
	Cost, Wallet, Version  int
	Created                int64
	Mine                   bool
}
type Decor struct {
	ID, Item string
	Seat     int
}
type RealPlant struct {
	ID, Name, Notes, Acquired string
	Version                   int
	Photo                     bool
}
type Shop struct {
	Personal, Shared Wallet
	Catalogue        []Item
	Rewards          []Reward
	Orders           []Redemption
	Owned            []Decor
	Real             []RealPlant
}

func wallet(d reader, seat int) (Wallet, error) {
	var w Wallet
	err := d.QueryRow(`select case when ?=0 then
  ?*(select count(*) from growth_credit where seat=0 and rule=1)+?*(select count(*) from week_cutting w where not exists(select 1 from (`+eligibleWeek+`) q
   where q.original_day between w.week and date(w.week,'+6 days') and q.status<>'done')
   and exists(select 1 from (`+eligibleWeek+`) q where q.original_day between w.week and date(w.week,'+6 days')))
  else (select coalesce(sum(units),0)/?+?*count(l.occurrence) from growth_credit c left join long_open l on l.occurrence=c.source
   and c.seat=(select min(g.seat) from growth_credit g where g.seat>0 and g.source=c.source)
   and not exists(select 1 from activity a where a.target=c.source and a.kind='later') where c.seat=?) end,
  coalesce((select sum(case when state in ('accepted','fulfilled') then cost else 0 end) from redemption where wallet=?),0),
  coalesce((select sum(cost) from redemption where wallet=? and state='pending'),0)`, seat, seedsPerSun, seedsPerWeek, dropsPerSeed, longOpenSeeds, seat, seat, seat).Scan(&w.Earned, &w.Spent, &w.Reserved)
	w.Available = max(0, w.Earned-w.Spent-w.Reserved)
	w.Correction = max(0, w.Spent-w.Earned)
	return w, err
}

func shopView(d reader, seat int, actor string) (*Shop, error) {
	s := &Shop{Catalogue: currentItems(time.Now()), Rewards: []Reward{}, Orders: []Redemption{}, Owned: []Decor{}, Real: []RealPlant{}}
	var err error
	if s.Personal, err = wallet(d, seat); err != nil {
		return nil, err
	}
	if s.Shared, err = wallet(d, 0); err != nil {
		return nil, err
	}
	rows, err := d.Query("select id,wallet_scope,name,state,cost,version from reward order by wallet_scope,cost,id")
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var r Reward
		if err = rows.Scan(&r.ID, &r.Scope, &r.Name, &r.State, &r.Cost, &r.Version); err != nil {
			rows.Close()
			return nil, err
		}
		s.Rewards = append(s.Rewards, r)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	rows, err = d.Query(`select r.id,r.label,r.state,m.name,r.cost,r.wallet,r.version,r.created,r.requester=?
 from redemption r join member m on m.id=r.requester where wallet in (0,?) order by created desc,r.id`, actor, seat)
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var r Redemption
		if err = rows.Scan(&r.ID, &r.Label, &r.State, &r.Name, &r.Cost, &r.Wallet, &r.Version, &r.Created, &r.Mine); err != nil {
			rows.Close()
			return nil, err
		}
		s.Orders = append(s.Orders, r)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	rows, err = d.Query("select id,item,seat from decoration order by acquired,id")
	if err != nil {
		return nil, err
	}
	for rows.Next() {
		var p Decor
		if err = rows.Scan(&p.ID, &p.Item, &p.Seat); err != nil {
			rows.Close()
			return nil, err
		}
		s.Owned = append(s.Owned, p)
	}
	err = rows.Err()
	rows.Close()
	if err != nil {
		return nil, err
	}
	rows, err = d.Query("select id,name,notes,acquired,version,photo is not null from real_plant order by acquired desc,id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var p RealPlant
		if err = rows.Scan(&p.ID, &p.Name, &p.Notes, &p.Acquired, &p.Version, &p.Photo); err != nil {
			return nil, err
		}
		s.Real = append(s.Real, p)
	}
	return s, rows.Err()
}

func shopAction(tx *sql.Tx, actor string, a Action, now int64) int {
	var seat int
	if tx.QueryRow("select seat from member where id=?", actor).Scan(&seat) != nil {
		return 403
	}
	var res sql.Result
	var err error
	title := strings.TrimSpace(a.Title)
	switch a.Kind {
	case "rewardSave":
		if title == "" || utf8.RuneCountInString(title) > 64 || a.Minutes == nil || *a.Minutes < 0 || *a.Minutes > 5000 || (a.Quantity != "shared" && a.Quantity != "personal") {
			return 400
		}
		if a.Target == "new" {
			res, err = tx.Exec("insert into reward values(?,?,?,?,'active',1)", token(), a.Quantity, title, *a.Minutes)
		} else {
			res, err = tx.Exec("update reward set wallet_scope=?,name=?,cost=?,version=version+1 where id=? and version=? and state<>'archived'", a.Quantity, title, *a.Minutes, a.Target, a.Version)
		}
	case "rewardState":
		if title != "active" && title != "disabled" && title != "archived" {
			return 400
		}
		res, err = tx.Exec("update reward set state=?,version=version+1 where id=? and version=? and state<>'archived'", title, a.Target, a.Version)
	case "realPlant":
		_, problem := time.Parse(time.DateOnly, a.From)
		if problem != nil || a.From > day(time.UnixMilli(now)) || title == "" || utf8.RuneCountInString(title) > 64 || utf8.RuneCountInString(a.Quantity) > 700 {
			return 400
		}
		if a.Target == "new" {
			res, err = tx.Exec("insert into real_plant(id,name,notes,acquired) values(?,?,?,?)", token(), title, strings.TrimSpace(a.Quantity), a.From)
		} else {
			res, err = tx.Exec("update real_plant set name=?,notes=?,acquired=?,version=version+1 where id=? and version=?", title, strings.TrimSpace(a.Quantity), a.From, a.Target, a.Version)
		}
	case "decor", "redeem":
		var cost int
		var scope, id string
		state := "accepted"
		if a.Kind == "decor" {
			cost = -1
			for _, item := range currentItems(time.UnixMilli(now)) {
				if item.ID == a.Target {
					cost = item.Cost
					title = item.Name
				}
			}
			if cost < 0 {
				return 400
			}
			var exists bool
			if tx.QueryRow("select exists(select 1 from decoration where item=? and seat=?)", a.Target, seat).Scan(&exists) != nil {
				return 503
			}
			if exists {
				return 409
			}
			id = "decor/" + a.Target
			state = "fulfilled"
		} else {
			id = a.Target
			err = tx.QueryRow("select name,wallet_scope,cost from reward where id=? and version=? and state='active'", id, a.Version).Scan(&title, &scope, &cost)
			if err == sql.ErrNoRows {
				return 409
			}
			if err != nil {
				return 503
			}
			if scope == "shared" {
				seat = 0
				state = "pending"
			}
		}
		credit, walletErr := wallet(tx, seat)
		if walletErr != nil {
			return 503
		}
		if credit.Available < cost {
			return 409
		}
		purchase := token()
		if _, err = tx.Exec("insert into redemption values(?,?,?,?,?,?,?,?,1)", purchase, id, title, seat, actor, cost, state, now); err != nil {
			return 503
		}
		if a.Kind == "decor" {
			if _, err = tx.Exec("insert into decoration values(?,?,?,?)", purchase, a.Target, seat, now); err != nil {
				return 503
			}
		}
		res, err = tx.Exec("insert into redemption_event values(?,?,?,?,?)", a.ID, purchase, state, actor, now)
	case "redemption":
		var old, requester string
		var cost, walletSeat int
		err = tx.QueryRow("select state,requester,cost,wallet from redemption where id=? and version=? and (wallet=? or wallet=0)", a.Target, a.Version, seat).Scan(&old, &requester, &cost, &walletSeat)
		if err == sql.ErrNoRows {
			return 409
		}
		if err != nil {
			return 503
		}
		switch title {
		case "accepted", "declined":
			if walletSeat != 0 || requester == actor || old != "pending" {
				return 409
			}
			if title == "accepted" {
				credit, e := wallet(tx, 0)
				if e != nil {
					return 503
				}
				if credit.Earned-credit.Spent-credit.Reserved < 0 {
					return 409
				}
			}
		case "cancelled":
			if requester != actor || (old != "pending" && old != "accepted") {
				return 409
			}
		case "fulfilled":
			if old != "accepted" {
				return 409
			}
		default:
			return 400
		}
		if _, err = tx.Exec("update redemption set state=?,version=version+1 where id=?", title, a.Target); err != nil {
			return 503
		}
		res, err = tx.Exec("insert into redemption_event values(?,?,?,?,?)", a.ID, a.Target, title, actor, now)
	}
	if err != nil {
		return 503
	}
	if n, _ := res.RowsAffected(); n != 1 {
		return 409
	}
	return 200
}

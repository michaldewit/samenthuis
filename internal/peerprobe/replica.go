package peerprobe

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"slices"
	"strings"

	_ "github.com/ncruces/go-sqlite3/driver"
)

var (
	errPeer  = errors.New("unknown peer")
	errEvent = errors.New("invalid or conflicting event")
	errFunds = errors.New("unavailable fixture seeds")
)

type Replica struct {
	db    *sql.DB
	house string
	self  Identity
}

type Event struct {
	House, Device     string
	Seq               int
	Kind, Target, Ref string
	Amount            int
}

func randomID() (string, error) {
	var bytes [16]byte
	_, err := rand.Read(bytes[:])
	return hex.EncodeToString(bytes[:]), err
}

func (e Event) id() string { return fmt.Sprintf("%s/%d", e.Device, e.Seq) }

func connect(path string) (*sql.DB, error) {
	d, err := sql.Open("sqlite3", "file:"+path)
	if err != nil {
		return nil, err
	}
	d.SetMaxOpenConns(1)
	return d, nil
}

func create(path, house string, self Identity, peer *Identity) (*Replica, error) {
	if len(house) != 32 || !validIdentity(self) {
		return nil, errPair
	}
	d, err := connect(path)
	if err != nil {
		return nil, err
	}
	tx, err := d.Begin()
	if err != nil {
		d.Close()
		return nil, err
	}
	defer tx.Rollback()
	_, err = tx.Exec(`
 create table identity(house text not null, local text not null, peer text);
 create table invitation(nonce text primary key, expires integer not null, consumed integer not null default 0);
 create table event(device text not null, seq integer not null, payload text not null, primary key(device,seq));`)
	if err == nil {
		var accepted any
		if peer != nil {
			accepted = encode(*peer)
		}
		_, err = tx.Exec("insert into identity values(?,?,?)", house, encode(self), accepted)
	}
	if err == nil {
		err = tx.Commit()
	}
	if err != nil {
		tx.Rollback()
		d.Close()
		return nil, err
	}
	return &Replica{db: d, house: house, self: self}, nil
}

func open(path string) (*Replica, error) {
	db, err := connect(path)
	if err != nil {
		return nil, err
	}
	r := &Replica{db: db}
	var local string
	if err = db.QueryRow("select house,local from identity").Scan(&r.house, &local); err == nil {
		err = json.Unmarshal([]byte(local), &r.self)
	}
	if err != nil {
		db.Close()
		return nil, err
	}
	return r, nil
}

func (r *Replica) Close() error { return r.db.Close() }

func encode(x any) string {
	b, err := json.Marshal(x)
	if err != nil {
		panic(err)
	}
	return string(b)
}

func validEvent(e Event, house, device string) bool {
	if e.House != house || e.Device != device || e.Seq <= 0 || len(e.Target) > 80 || len(e.Ref) > 120 || e.Target == "" {
		return false
	}
	switch e.Kind {
	case "done":
		return e.Amount == 0 && e.Ref == ""
	case "undo":
		return e.Amount == 0 && strings.HasPrefix(e.Ref, e.Device+"/")
	case "spend":
		return e.Amount == fixtureSeeds && e.Ref == "" && (e.Target == "lamp" || e.Target == "books")
	}
	return false
}

func (r *Replica) receive(from string, events []Event) error {
	if len(events) > 256 {
		return errEvent
	}
	tx, err := r.db.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	peer, err := pairedPeer(tx)
	if err != nil {
		return err
	}
	if peer.Device == "" || from != peer.Device {
		return errPeer
	}
	for _, e := range events {
		if !validEvent(e, r.house, from) {
			return errEvent
		}
		payload := encode(e)
		var existing string
		err = tx.QueryRow("select payload from event where device=? and seq=?", from, e.Seq).Scan(&existing)
		if err == nil {
			if existing != payload {
				return errEvent
			}
			continue
		}
		if err != sql.ErrNoRows {
			return err
		}
		if _, err = tx.Exec("insert into event values(?,?,?)", from, e.Seq, payload); err != nil {
			return err
		}
	}
	return tx.Commit()
}

func (r *Replica) append(kind, target, ref string, amount int) (Event, error) {
	tx, err := r.db.Begin()
	if err != nil {
		return Event{}, err
	}
	defer tx.Rollback()
	e := Event{House: r.house, Device: r.self.Device, Kind: kind, Target: target, Ref: ref, Amount: amount}
	if err = tx.QueryRow("select coalesce(max(seq),0)+1 from event where device=?", e.Device).Scan(&e.Seq); err != nil {
		return Event{}, err
	}
	if !validEvent(e, r.house, e.Device) {
		return Event{}, errEvent
	}
	if kind == "spend" {
		view, err := r.readView(tx)
		if err != nil {
			return Event{}, err
		}
		if view.Balance[e.Device] < amount {
			return Event{}, errFunds
		}
	}
	if _, err = tx.Exec("insert into event values(?,?,?)", e.Device, e.Seq, encode(e)); err != nil {
		return Event{}, err
	}
	return e, tx.Commit()
}

type View struct {
	Done    map[string]bool
	Balance map[string]int
	Owned   map[string]string
	Drops   int
}

const fixtureSeeds = 3

func project(events []Event, local, peer string) View {
	v := View{Done: map[string]bool{}, Balance: map[string]int{local: fixtureSeeds}, Owned: map[string]string{}}
	if peer != "" {
		v.Balance[peer] = fixtureSeeds
	}
	winners := map[string]Event{}
	undos := map[string]map[string]bool{}
	ordered := slices.Clone(events)
	slices.SortFunc(ordered, func(a, b Event) int {
		if a.Device != b.Device {
			return strings.Compare(a.Device, b.Device)
		}
		if a.Seq < b.Seq {
			return -1
		}
		if a.Seq > b.Seq {
			return 1
		}
		return 0
	})
	for _, e := range ordered {
		switch e.Kind {
		case "done":
			if _, exists := winners[e.Target]; !exists {
				winners[e.Target] = e
			}
		case "undo":
			if undos[e.Target] == nil {
				undos[e.Target] = map[string]bool{}
			}
			if strings.HasPrefix(e.Ref, e.Device+"/") {
				undos[e.Target][e.Ref] = true
			}
		case "spend":
			if v.Balance[e.Device] >= e.Amount {
				v.Balance[e.Device] -= e.Amount
				v.Owned[e.Device] = e.Target
			}
		}
	}
	for task, winner := range winners {
		v.Done[task] = !undos[task][winner.id()]
		if v.Done[task] {
			v.Drops += 5
		}
	}
	return v
}

func (r *Replica) view() (View, error) {
	tx, err := r.db.Begin()
	if err != nil {
		return View{}, err
	}
	defer tx.Rollback()
	return r.readView(tx)
}

func (r *Replica) readView(tx *sql.Tx) (View, error) {
	peer, err := pairedPeer(tx)
	if err != nil {
		return View{}, err
	}
	rows, err := tx.Query("select payload from event")
	if err != nil {
		return View{}, err
	}
	defer rows.Close()
	events, err := decodeEvents(rows)
	return project(events, r.self.Device, peer.Device), err
}

func (r *Replica) outgoing() ([]Event, error) {
	rows, err := r.db.Query("select payload from event where device=? order by seq", r.self.Device)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	return decodeEvents(rows)
}

func decodeEvents(rows *sql.Rows) ([]Event, error) {
	var events []Event
	for rows.Next() {
		var raw string
		var e Event
		if err := rows.Scan(&raw); err != nil {
			return nil, err
		}
		if err := json.Unmarshal([]byte(raw), &e); err != nil {
			return nil, err
		}
		events = append(events, e)
	}
	return events, rows.Err()
}

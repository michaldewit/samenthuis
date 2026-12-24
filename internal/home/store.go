package home

import (
	"crypto/rand"
	"crypto/sha256"
	"crypto/subtle"
	"database/sql"
	"encoding/hex"
	"errors"
	"github.com/michaldewit/samenthuis/db"
	_ "github.com/ncruces/go-sqlite3/driver"
	"golang.org/x/crypto/argon2"
	"strings"
	"time"
	_ "time/tzdata"
)

var zone, _ = time.LoadLocation("Europe/Amsterdam")

func token() string          { return rand.Text() }
func digest(s string) string { b := sha256.Sum256([]byte(s)); return hex.EncodeToString(b[:]) }
func hash(password, salt string) string {
	return salt + "." + hex.EncodeToString(argon2.IDKey([]byte(password), []byte(salt), 3, 64*1024, 2, 32))
}
func Open(path string) (*sql.DB, error) {
	d, e := sql.Open("sqlite3", "file:"+path+"?_pragma=foreign_keys(1)&_pragma=busy_timeout(5000)")
	if e != nil {
		return nil, e
	}
	d.SetMaxOpenConns(1)
	var mode string
	var v int
	if e = d.QueryRow("pragma journal_mode=WAL").Scan(&mode); e == nil {
		e = d.QueryRow("pragma user_version").Scan(&v)
	}
	if e == nil && mode != "wal" {
		e = errors.New("WAL vereist")
	}
	if e == nil && v == 0 {
		_, e = d.Exec(db.Core)
		v = 1
	}
	if e == nil && v == 1 {
		_, e = d.Exec(db.Sessions)
		v = 2
	}
	if e == nil {
		if v == 2 {
			if _, e = d.Exec(db.Push); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 3 {
			if _, e = d.Exec(db.Physical); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 4 {
			if _, e = d.Exec(db.Growth); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 5 {
			if _, e = d.Exec(db.Together); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 6 {
			if _, e = d.Exec(db.Collection); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 7 {
			if _, e = d.Exec(db.Shop); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 8 {
			if _, e = d.Exec(db.House); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 9 {
			if _, e = d.Exec(db.Garden); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 10 {
			if _, e = d.Exec(db.Vitality); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 11 {
			if _, e = d.Exec(db.DevicesAndArchive); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 12 {
			if _, e = d.Exec(db.ActiveArchive); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 13 {
			if _, e = d.Exec(db.Clouds); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 14 {
			if _, e = d.Exec(db.Sun); e != nil {
				d.Close()
				return nil, e
			}
		}
		if v <= 15 {
			if _, e = d.Exec(db.Facade); e != nil {
				d.Close()
				return nil, e
			}
		}
		e = Ready(d)
		if e == nil {
			var tx *sql.Tx
			tx, e = d.Begin()
			if e == nil {
				defer tx.Rollback()
				e = catalog(tx)
				if e == nil {
					e = tx.Commit()
				}
			}
		}
	}
	if e != nil {
		d.Close()
		return nil, e
	}
	return d, nil
}
func Ready(d *sql.DB) error {
	if gardenContentError != nil {
		return gardenContentError
	}
	if worldError != nil {
		return worldError
	}
	var rev int
	return d.QueryRow("select rev from home,pragma_user_version where user_version=16 and id=1").Scan(&rev)
}
func Add(d *sql.DB, name, password string) error {
	if len(password) < 14 || len(password) > 256 || strings.TrimSpace(name) == "" || len(name) > 48 {
		return errors.New("controleer naam en wachtwoord (14–256 bytes)")
	}
	tx, e := d.Begin()
	if e != nil {
		return e
	}
	defer tx.Rollback()
	_, e = tx.Exec("insert into member select ?,count(*)+1,?,?,?,0 from member", token(), name, name, hash(password, token()))
	if e != nil {
		return e
	}
	if e = catalog(tx); e != nil {
		return e
	}
	_, e = tx.Exec(`insert or ignore into occurrence(id,schedule_id,original_day,slot,due_at,planned,assigned,snapshot) select 'start','T01',?,'dag',?,id,id,'{"minutes":8}' from member where seat=1`, day(time.Now()), time.Now().UnixMilli())
	if e != nil {
		return e
	}
	return tx.Commit()
}
func login(d *sql.DB, name, password string) (string, error) {
	var actor, stored string
	e := d.QueryRow("select id,password_hash from member where login=? and disabled=0", name).Scan(&actor, &stored)
	salt, _, _ := strings.Cut(stored, ".")
	if subtle.ConstantTimeCompare([]byte(hash(password, salt)), []byte(stored)) != 1 || e != nil {
		return "", errors.New("geweigerd")
	}
	t := token()
	now := time.Now().Unix()
	_, e = d.Exec("insert into session values(?,?,?,?,?)", digest(t), actor, token(), now+30*86400, now)
	return t, e
}

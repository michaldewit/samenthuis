package home

import (
	"crypto/ecdh"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	push "github.com/SherClockHolmes/webpush-go"
	"net/http"
	"net/url"
	"os"
	"strings"
	"time"
)

func publicKey() string {
	if os.Getenv("ST_PUSH") != "on" || os.Getenv("ST_VAPID_PRIVATE") == "" || os.Getenv("ST_VAPID_CONTACT") == "" {
		return ""
	}
	return os.Getenv("ST_VAPID_PUBLIC")
}
func allowed(endpoint string) bool {
	u, e := url.Parse(endpoint)
	if e != nil || u.Scheme != "https" || u.User != nil || u.Path == "" {
		return false
	}
	return u.Host == "fcm.googleapis.com" || u.Host == "web.push.apple.com" || strings.HasSuffix(u.Host, ".push.apple.com") || u.Host == "updates.push.services.mozilla.com"
}
func subscribe(d *sql.DB) func(http.ResponseWriter, *http.Request, Session, string) {
	return func(w http.ResponseWriter, r *http.Request, s Session, k string) {
		var p struct {
			Subscription push.Subscription
			Enabled      bool
		}
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 8192)).Decode(&p) != nil || !allowed(p.Subscription.Endpoint) {
			w.WriteHeader(400)
			return
		}
		sub := p.Subscription
		device := digest(sub.Endpoint)
		if !p.Enabled {
			if _, e := d.Exec("delete from subscription where actor=? and device=?", s.Actor, device); e != nil {
				w.WriteHeader(503)
			}
			return
		}
		key, e := base64.RawURLEncoding.DecodeString(sub.Keys.P256dh)
		auth, err := base64.RawURLEncoding.DecodeString(sub.Keys.Auth)
		if _, bad := ecdh.P256().NewPublicKey(key); publicKey() == "" || bad != nil || err != nil || e != nil || len(auth) != 16 {
			w.WriteHeader(400)
			return
		}
		b, _ := json.Marshal(sub)
		if _, e = d.Exec("insert or replace into subscription values(?,?,?)", device, s.Actor, string(b)); e != nil {
			w.WriteHeader(503)
		}
	}
}
func Remind(d *sql.DB, t time.Time) {
	if publicKey() == "" || t.In(zone).Hour() != 8 {
		return
	}
	daily(d, t, func(s *push.Subscription) int {
		client := &http.Client{Timeout: 8 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}
		res, e := push.SendNotification([]byte("Dagoverzicht beschikbaar"), s, &push.Options{TTL: 1800, Topic: "dag", VAPIDPublicKey: publicKey(), VAPIDPrivateKey: os.Getenv("ST_VAPID_PRIVATE"), Subscriber: os.Getenv("ST_VAPID_CONTACT"), HTTPClient: client})
		if e != nil {
			return 0
		}
		defer res.Body.Close()
		return res.StatusCode
	})
}
func daily(d *sql.DB, t time.Time, send func(*push.Subscription) int) {
	for {
		var key, raw string
		e := d.QueryRow(`insert or ignore into reminder select device,actor,?,'dag','sending',? from subscription where not exists(select 1 from reminder r where r.device=subscription.device and local_day=? and kind='dag') limit 1 returning device`, day(t), t.Add(30*time.Minute).UnixMilli(), day(t)).Scan(&key)
		if e != nil {
			return
		}
		if d.QueryRow("select payload from subscription where device=?", key).Scan(&raw) != nil {
			continue
		}
		var sub push.Subscription
		if json.Unmarshal([]byte(raw), &sub) != nil || !allowed(sub.Endpoint) {
			continue
		}
		code := send(&sub)
		state := "failed"
		if code >= 200 && code < 300 {
			state = "sent"
		} else if code == 404 || code == 410 {
			d.Exec("delete from subscription where device=?", key)
		}
		d.Exec("update reminder set state=? where device=? and local_day=? and kind='dag'", state, key, day(t))
	}
}

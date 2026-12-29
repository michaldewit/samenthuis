package home

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net"
	"net/http"
	"os"
	"strings"
	"sync"
	"time"

	"github.com/michaldewit/samenthuis/api"
	"github.com/michaldewit/samenthuis/data"
)

type Session struct {
	Actor, Name, CSRF, Epoch string
	Rev                      int
}

func API(m *http.ServeMux, d *sql.DB, origin string) {
	secure := strings.HasPrefix(origin, "https://")
	name := "__Host-st"
	if !secure {
		name = "local-st"
	}
	var mu sync.Mutex
	var last time.Time
	m.HandleFunc("GET /api/v1/setup", func(w http.ResponseWriter, r *http.Request) {
		available := false
		if os.Getenv("ST_SETUP") == "on" && loopbackRequest(r) {
			var members int
			if err := d.QueryRow("select count(*) from member").Scan(&members); err != nil {
				http.Error(w, "setup status unavailable", http.StatusServiceUnavailable)
				return
			}
			available = members == 0
		}
		w.Header().Set("Content-Type", "application/json")
		if err := json.NewEncoder(w).Encode(struct {
			Available bool `json:"available"`
		}{Available: available}); err != nil {
			http.Error(w, "setup status unavailable", http.StatusInternalServerError)
		}
	})
	m.HandleFunc("POST /api/v1/setup", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Origin") != origin {
			w.WriteHeader(http.StatusForbidden)
			return
		}
		if os.Getenv("ST_SETUP") != "on" || !loopbackRequest(r) {
			w.WriteHeader(http.StatusNotFound)
			return
		}
		var p struct {
			Name            string
			Password        string
			PartnerName     string
			PartnerPassword string
		}
		decoder := json.NewDecoder(http.MaxBytesReader(w, r.Body, 2048))
		decoder.DisallowUnknownFields()
		if err := decoder.Decode(&p); err != nil {
			http.Error(w, "invalid setup request", http.StatusBadRequest)
			return
		}
		if err := InitialSetup(d, p.Name, p.Password, p.PartnerName, p.PartnerPassword); err != nil {
			switch {
			case errors.Is(err, ErrInvalidAccount):
				http.Error(w, err.Error(), http.StatusBadRequest)
			case errors.Is(err, ErrSetupUnavailable):
				http.Error(w, err.Error(), http.StatusConflict)
			default:
				http.Error(w, "account setup failed", http.StatusServiceUnavailable)
			}
			return
		}
		w.WriteHeader(http.StatusCreated)
	})
	m.HandleFunc("POST /api/v1/session", func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Origin") != origin {
			w.WriteHeader(403)
			return
		}

		var p struct{ Name, Password string }
		if json.NewDecoder(http.MaxBytesReader(w, r.Body, 2048)).Decode(&p) != nil {
			w.WriteHeader(400)
			return
		}
		mu.Lock()
		if time.Since(last) < time.Second {
			mu.Unlock()
			w.WriteHeader(429)
			return
		}
		last = time.Now()
		mu.Unlock()
		t, e := login(d, p.Name, p.Password)
		if e != nil {
			w.WriteHeader(401)
			return
		}
		http.SetCookie(w, &http.Cookie{Name: name, Value: t, HttpOnly: true, Secure: secure, Path: "/", SameSite: http.SameSiteLaxMode, MaxAge: 30 * 86400})
	})
	auth := func(h func(http.ResponseWriter, *http.Request, Session, string)) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			c, e := r.Cookie(name)
			if e != nil {
				w.WriteHeader(401)
				return
			}
			k := digest(c.Value)
			var s Session
			e = d.QueryRow("select actor,name,csrf,epoch,rev from session join member on member.id=actor cross join home where token=? and disabled=0 and expires>unixepoch() and touched>unixepoch()-1209600", k).Scan(&s.Actor, &s.Name, &s.CSRF, &s.Epoch, &s.Rev)
			if e != nil {
				w.WriteHeader(401)
				return
			}
			if r.Method == "POST" && (r.Header.Get("Origin") != origin || r.Header.Get("X-CSRF") != s.CSRF) {
				w.WriteHeader(403)
				return
			}
			d.Exec("update session set touched=unixepoch() where token=? and touched<unixepoch()-3600", k)
			h(w, r, s, k)
		}
	}
	m.HandleFunc("GET /api/v1/plant-photo/{plant}", auth(plantPhoto(d)))
	m.HandleFunc("POST /api/v1/plant-photo/{plant}", auth(plantPhoto(d)))
	m.HandleFunc("POST /api/v1/sync-observation", auth(syncObservation(d)))
	m.HandleFunc("POST /api/v1/push", auth(subscribe(d)))
	m.HandleFunc("POST /api/v1/logout", auth(func(w http.ResponseWriter, r *http.Request, s Session, k string) {
		if e := closeSyncSession(d, k); e != nil {
			w.WriteHeader(503)
			return
		}
		http.SetCookie(w, &http.Cookie{Name: name, Path: "/", Secure: secure, HttpOnly: true, MaxAge: -1})
	}))
	m.HandleFunc("GET /api/v1/session", auth(func(w http.ResponseWriter, r *http.Request, s Session, k string) { json.NewEncoder(w).Encode(s) }))
	m.HandleFunc("GET /api/v1/events", auth(func(w http.ResponseWriter, r *http.Request, s Session, k string) {
		w.Header().Set("Content-Type", "text/event-stream")
		w.Header().Set("X-Accel-Buffering", "no")
		tick := time.NewTicker(500 * time.Millisecond)
		defer tick.Stop()
		rev := -1
		for i := 0; i < 80; i++ {
			if d.QueryRow("select rev from home,session where token=? and expires>unixepoch()", k).Scan(&s.Rev) != nil {
				return
			}
			if rev != s.Rev || i%30 == 0 {
				rev = s.Rev
				http.NewResponseController(w).SetWriteDeadline(time.Now().Add(20 * time.Second))
				fmt.Fprintf(w, "retry: 500\ndata: %d\n\n", rev)
				http.NewResponseController(w).Flush()
			}
			select {
			case <-r.Context().Done():
				return
			case <-tick.C:
			}
		}
	}))
	m.HandleFunc("POST /api/v1/actions", auth(func(w http.ResponseWriter, r *http.Request, s Session, k string) {
		var a Action
		if !api.Decode(http.MaxBytesReader(w, r.Body, 16384), &a) {
			w.WriteHeader(400)
			return
		}
		code := applySession(d, s.Actor, a, time.Now(), k)
		var result string
		if code == 200 && d.QueryRow("select result from receipt where actor=? and action_id=?", s.Actor, a.ID).Scan(&result) == nil {
			w.Header().Set("Content-Type", "application/json")
			fmt.Fprint(w, result)
			return
		}
		w.WriteHeader(code)
	}))
	m.HandleFunc("GET /api/v1/recap", auth(func(w http.ResponseWriter, r *http.Request, s Session, _ string) {
		now := time.Now()
		from, err := time.ParseInLocation(time.DateOnly, r.URL.Query().Get("day"), zone)
		if err != nil || from.After(now) {
			w.WriteHeader(400)
			return
		}
		tx, err := d.BeginTx(r.Context(), &sql.TxOptions{ReadOnly: true})
		if err != nil {
			w.WriteHeader(503)
			return
		}
		defer tx.Rollback()
		var allowed bool
		if err = tx.QueryRow("select visible from plant join member using(seat) where member.id=?", s.Actor).Scan(&allowed); err != nil {
			w.WriteHeader(503)
			return
		}
		if !allowed {
			w.WriteHeader(403)
			return
		}
		week, err := readWeek(tx, monday(from), now)
		if err != nil {
			w.WriteHeader(503)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("Cache-Control", "private, no-store")
		json.NewEncoder(w).Encode(week)
	}))
	m.HandleFunc("GET /api/v1/snapshot", auth(snapshot(d)))
}

func loopbackRequest(r *http.Request) bool {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err != nil {
		return false
	}
	ip := net.ParseIP(strings.Trim(host, "[]"))
	return ip != nil && ip.IsLoopback()
}

func snapshot(d *sql.DB) func(http.ResponseWriter, *http.Request, Session, string) {
	return func(w http.ResponseWriter, r *http.Request, s Session, k string) {
		tx, err := d.BeginTx(r.Context(), &sql.TxOptions{ReadOnly: true})
		if err != nil {
			w.WriteHeader(503)
			return
		}
		defer tx.Rollback()
		if tx.QueryRow("select epoch,rev from home").Scan(&s.Epoch, &s.Rev) != nil {
			w.WriteHeader(503)
			return
		}
		now := time.Now()
		plans, err := schedules(tx, now)
		if err != nil {
			w.WriteHeader(503)
			return
		}
		var absences string
		if tx.QueryRow(`select json_group_array(json_object('id',id,'actor',member_id,'name',name,'start',from_day,'end',through_day)) from (select a.*,m.name from absence a join member m on m.id=member_id order by from_day desc)`).Scan(&absences) != nil {
			w.WriteHeader(503)
			return
		}
		var items string
		if tx.QueryRow(`select json_group_array(json_object('id',id,'label',label,'quantity',quantity,'version',version,'state',state)) from (select *,row_number() over(partition by normalized order by state='open' desc,changed_at desc,rowid desc) as n from grocery) where n=1`).Scan(&items) != nil {
			w.WriteHeader(503)
			return
		}
		garden, gardenErr := windowsill(tx, s.Actor)
		gardenVisible := gardenErr == nil && garden.Visible
		var templates string
		totals, err := balance(tx, time.Now())
		if err != nil || tx.QueryRow(`select json_group_array(json_object('id',id,'title',title,'version',version,'minutes',minutes,'load',load,'physical',physical,'enabled',enabled,'care',category='Katten','by',(select m.name from completion c join occurrence o on o.id=c.occurrence_id join member m on m.id=c.performer join schedule p on p.id=o.schedule_id where p.task_id=t.id and c.undone_at is null order by c.done_at desc limit 1),'last',(select max(done_at) from completion c join occurrence o on o.id=c.occurrence_id join schedule p on p.id=o.schedule_id where p.task_id=t.id and c.undone_at is null))) from task t`).Scan(&templates) != nil {
			w.WriteHeader(503)
			return
		}
		var tasks string
		const taskProjection = `with room_mapping(template,room) as materialized (
 select template.value,room.value->>'id' from json_each(?,'$.rooms') room
 join json_each(room.value,'$.templates') template
 )
 select json_group_array(json_object('id',o.id,'template',t.id,'roomIds',json((select json_group_array(room) from room_mapping where template=t.id)),'confirmedAt',case when c.id is null or o.chain is null then c.received_at else (select min(original.received_at) from completion original where original.occurrence_id=o.id and original.done_at=c.done_at) end,'available',coalesce(o.assigned=?,o.planned is null),'day',o.original_day,'review',o.status='review',
 'child',json((select json_object('title',child.snapshot->>'title','status',child.status) from occurrence child where child.parent_id=o.id and child.status!='cancelled')),
 'records',json((select json_group_array(json_object('name',person.name,'actor',person.id,'minutes',e.minutes,'old',h.undone_at is not null,'at',h.received_at)) from completion h join effort e on e.completion_id=h.id join member person on person.id=e.person where h.occurrence_id=o.id and o.chain is not null)),'slot',o.slot,'due',o.due_at,'care',t.category='Katten','physical',coalesce(o.snapshot->>'physical','onbekend'),'load',coalesce(o.snapshot->>'load',t.load),'title',coalesce(o.snapshot->>'title',t.title),'steps',json(coalesce(o.snapshot->'checklist',t.checklist)),'status',o.status,'version',o.version,'who',case when o.assigned is null and o.planned is not null then 'Geen vervanger' else m.name end,'minutes',json_extract(o.snapshot,'$.minutes')`
		const growthFields = `, 'earnedBoost',(select nullif(g.boost,'') from growth_source g where g.completion_id=c.id),'dropsEarned',(select units from growth_credit where rule=1 and source=o.id and seat=? and seat>0 and c.id is not null)`
		const taskTables = `)) from occurrence o join schedule p on o.schedule_id=p.id join task t on t.id=p.task_id left join completion c on c.occurrence_id=o.id and undone_at is null left join member m on m.id=coalesce(c.performer,o.assigned)`
		readTasks := func(withGrowth bool) error {
			if withGrowth {
				return tx.QueryRow(taskProjection+growthFields+taskTables, data.Rooms, s.Actor, garden.Seat).Scan(&tasks)
			}
			return tx.QueryRow(taskProjection+taskTables, data.Rooms, s.Actor).Scan(&tasks)
		}
		if err := readTasks(gardenVisible); err != nil {
			if !gardenVisible || readTasks(false) != nil {
				w.WriteHeader(503)
				return
			}
			gardenVisible = false
			gardenErr = err
		}
		taskRows := json.RawMessage(tasks)
		templateRows := json.RawMessage(templates)
		if gardenVisible {
			quotedTasks, taskErr := withDropEstimates(tx, tasks, true, false, now)
			quotedTemplates, templateErr := withDropEstimates(tx, templates, true, true, now)
			if taskErr == nil && templateErr == nil {
				taskRows, templateRows = quotedTasks, quotedTemplates
			} else {
				gardenErr = taskErr
				if gardenErr == nil {
					gardenErr = templateErr
				}
				gardenVisible = false
			}
		}
		var gardenView *Garden
		if gardenErr == nil {
			gardenView = &garden
		}
		w.Header().Set("Content-Type", "application/json")
		json.NewEncoder(w).Encode(map[string]any{"garden": gardenView, "growthUnavailable": gardenErr != nil, "cloud": visibleCloud(now, gardenVisible), "absences": json.RawMessage(absences), "today": day(time.Now()), "plans": plans, "push": publicKey(), "templates": templateRows, "balance": json.RawMessage(totals), "items": json.RawMessage(items), "session": s, "tasks": taskRows})
	}
}

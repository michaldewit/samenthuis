package home

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"reflect"
	"testing"
)

func TestLocalTasksMatchWebActionAndSurviveReopen(t *testing.T) {
	webDB := fixture(t)
	path := filepath.Join(t.TempDir(), "device.db")
	if _, err := webDB.Exec("vacuum into ?", path); err != nil {
		t.Fatal(err)
	}
	device, err := Open(path)
	if err != nil {
		t.Fatal(err)
	}
	defer func() { device.Close() }()

	const origin = "http://127.0.0.1:18080"
	mux := http.NewServeMux()
	API(mux, webDB, origin)
	var cookie *http.Cookie
	var session Session
	call := func(method, route string, body any) *httptest.ResponseRecorder {
		t.Helper()
		raw, err := json.Marshal(body)
		if err != nil {
			t.Fatal(err)
		}
		req := httptest.NewRequest(method, origin+"/api/v1/"+route, bytes.NewReader(raw))
		req.Header.Set("Origin", origin)
		req.Header.Set("Content-Type", "application/json")
		req.Header.Set("X-CSRF", session.CSRF)
		if cookie != nil {
			req.AddCookie(cookie)
		}
		res := httptest.NewRecorder()
		mux.ServeHTTP(res, req)
		return res
	}
	login := call("POST", "session", map[string]string{"Name": "Ada", "Password": "synthetisch-Ada!"})
	if login.Code != 200 || len(login.Result().Cookies()) != 1 {
		t.Fatal("fixture login", login.Code)
	}
	cookie = login.Result().Cookies()[0]
	authenticated := call("GET", "session", nil)
	if err = json.Unmarshal(authenticated.Body.Bytes(), &session); err != nil || authenticated.Code != 200 {
		t.Fatal("fixture session", authenticated.Code, err)
	}

	ctx := context.Background()
	local, err := BindLocalTasks(ctx, device, session.Actor)
	if err != nil {
		t.Fatal(err)
	}
	compareRead := func(status string) LocalTaskState {
		t.Helper()
		got, err := local.Read(ctx, "start")
		if err != nil {
			t.Fatal(err)
		}
		web := call("GET", "snapshot", nil)
		var state struct {
			Session Session
			Tasks   []LocalTask
		}
		if err = json.Unmarshal(web.Body.Bytes(), &state); err != nil || web.Code != 200 {
			t.Fatal("web snapshot", web.Code, err)
		}
		for _, task := range state.Tasks {
			if task.ID != "start" {
				continue
			}
			if got.Task != task || got.Revision != state.Session.Rev || got.Epoch != state.Session.Epoch || got.Task.Status != status {
				t.Fatalf("local %+v, web %+v, wanted status %s", got, task, status)
			}
			return got
		}
		t.Fatal("fixture task absent in web snapshot")
		return LocalTaskState{}
	}
	execute := func(cmd LocalTaskCommand, want int) LocalTaskResult {
		t.Helper()
		localResult, err := local.Execute(ctx, cmd)
		if err != nil {
			t.Fatal(err)
		}
		webResult := call("POST", "actions", map[string]any{
			"Kind": cmd.Kind, "Target": cmd.TaskID, "ID": cmd.ID, "Epoch": cmd.Epoch, "Version": cmd.Version,
		})
		if localResult.Code != want || webResult.Code != want {
			t.Fatalf("%+v: local %d web %d, want %d", cmd, localResult.Code, webResult.Code, want)
		}
		if want == 200 {
			var receipt LocalTaskReceipt
			if err = json.Unmarshal(webResult.Body.Bytes(), &receipt); err != nil || localResult.Receipt == nil || *localResult.Receipt != receipt {
				t.Fatalf("local %+v, web %s, decode %v", localResult, webResult.Body, err)
			}
		} else if localResult.Receipt != nil {
			t.Fatal("rejected action was accepted")
		}
		return localResult
	}
	before := compareRead("open")
	done := LocalTaskCommand{Kind: LocalTaskComplete, TaskID: before.Task.ID, ID: "test-complete", Epoch: before.Epoch, Version: before.Task.Version}
	receipt := execute(done, 200)
	after := compareRead("done")
	if err = device.Close(); err != nil {
		t.Fatal(err)
	}
	device, err = Open(path)
	if err != nil {
		t.Fatal(err)
	}
	local, err = BindLocalTasks(ctx, device, session.Actor)
	if err != nil {
		t.Fatal(err)
	}
	if resumed := compareRead("done"); resumed != after {
		t.Fatalf("reopen changed task: %+v", resumed)
	}
	if again := execute(done, 200); !reflect.DeepEqual(again, receipt) {
		t.Fatalf("receipt changed: %+v %+v", receipt, again)
	}
	undo := LocalTaskCommand{Kind: LocalTaskUndo, TaskID: after.Task.ID, ID: "test-undo", Epoch: after.Epoch, Version: after.Task.Version}
	execute(undo, 200)
	opened := compareRead("open")
	doneAgain := done
	doneAgain.ID, doneAgain.Version = "test-complete-again", opened.Task.Version
	execute(doneAgain, 200)
	staleUndo := undo
	staleUndo.ID = "test-stale-undo"
	execute(staleUndo, 409)
	compareRead("done")
	for _, db := range []*sql.DB{device, webDB} {
		var active, history, credits, minutes int
		err = db.QueryRow(`select
    (select count(*) from completion where occurrence_id='start' and undone_at is null),
    (select count(*) from completion where occurrence_id='start'),
    (select count(*) from growth_credit where source='start' and seat=1),
    (select sum(minutes) from effort join completion on completion.id=effort.completion_id where occurrence_id='start' and undone_at is null)`).Scan(&active, &history, &credits, &minutes)
		if err != nil || active != 1 || history != 2 || credits != 1 || minutes != 8 {
			t.Fatalf("bad task ledger: active=%d history=%d credits=%d minutes=%d, %v", active, history, credits, minutes, err)
		}
	}
}

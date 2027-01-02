package peerprobe

import (
	"crypto/ed25519"
	"crypto/rand"
	"encoding/json"
	"errors"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"testing"
	"time"
)

func needs[T any](t *testing.T, result T, err error) T {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
	return result
}

func newIdentity(t *testing.T, label string) (Identity, ed25519.PrivateKey) {
	t.Helper()
	pub, key, err := ed25519.GenerateKey(rand.Reader)
	if err != nil {
		t.Fatal(err)
	}
	return Identity{Device: label + "-phone", Member: label, Key: pub}, key
}

func TestIndependentReplicas(t *testing.T) {
	a, ak := newIdentity(t, "ada")
	b, bk := newIdentity(t, "bo")
	house, err := randomID()
	house = needs(t, house, err)
	leftPath, rightPath := filepath.Join(t.TempDir(), "ada.db"), filepath.Join(t.TempDir(), "bo.db")
	left, err := create(leftPath, house, a, nil)
	left = needs(t, left, err)
	defer left.Close()
	now := time.Unix(1800000000, 0)
	invite, err := left.offer(now)
	invite = needs(t, invite, err)
	var scanned Invite
	if err = json.Unmarshal([]byte(encode(invite)), &scanned); err != nil {
		t.Fatal(err)
	}
	claim := makeClaim(scanned, b, bk)
	wrongHouse := invite
	wrongHouse.House = "wrong"
	wrong := makeClaim(wrongHouse, b, bk)
	if _, err = left.accept(wrong, now, ak); !errors.Is(err, errPair) {
		t.Fatalf("wrong household: %v", err)
	}
	bad := makeClaim(invite, b, ak)
	if _, err = left.accept(bad, now, ak); !errors.Is(err, errPair) {
		t.Fatalf("wrong key: %v", err)
	}
	if _, err = left.accept(claim, now.Add(6*time.Minute), ak); !errors.Is(err, errPair) {
		t.Fatalf("expired: %v", err)
	}
	grant, err := left.accept(claim, now, ak)
	grant = needs(t, grant, err)
	if _, err = left.accept(claim, now, ak); !errors.Is(err, errPair) {
		t.Fatalf("replay: %v", err)
	}
	tampered := grant
	tampered.Proof = make([]byte, ed25519.SignatureSize)
	if _, err = join(rightPath, scanned, b, tampered, now); !errors.Is(err, errPair) {
		t.Fatalf("unverified host grant: %v", err)
	}
	right, err := join(rightPath, scanned, b, grant, now)
	right = needs(t, right, err)
	defer func() { right.Close() }()
	undoneA, err := left.append("done", "laundry", "", 0)
	undoneA = needs(t, undoneA, err)
	doneB, err := right.append("done", "laundry", "", 0)
	doneB = needs(t, doneB, err)
	undo, err := left.append("undo", "laundry", undoneA.id(), 0)
	undo = needs(t, undo, err)
	spendA, err := left.append("spend", "lamp", "", 3)
	spendA = needs(t, spendA, err)
	spendB, err := right.append("spend", "books", "", 3)
	spendB = needs(t, spendB, err)
	if _, err = right.append("spend", "lamp", "", 3); !errors.Is(err, errFunds) {
		t.Fatalf("overspend: %v", err)
	}
	if err = right.receive("unknown", []Event{undo}); !errors.Is(err, errPeer) {
		t.Fatalf("unexpected peer result: %v", err)
	}
	wrongEvent := spendA
	wrongEvent.House = "wrong"
	if err = right.receive(a.Device, []Event{undo, wrongEvent}); !errors.Is(err, errEvent) {
		t.Fatalf("wrong household event: %v", err)
	}
	var before int
	if err = right.db.QueryRow("select count(*) from event").Scan(&before); err != nil || before != 2 {
		t.Fatalf("failed batch wrote events: %d %v", before, err)
	}
	if err = right.receive(a.Device, []Event{undo, spendA}); err != nil {
		t.Fatal(err)
	}
	if err = right.Close(); err != nil {
		t.Fatal(err)
	}
	right, err = open(rightPath)
	right = needs(t, right, err)
	leftOut, err := left.outgoing()
	leftOut = needs(t, leftOut, err)
	if !reflect.DeepEqual(leftOut, []Event{undoneA, undo, spendA}) {
		t.Fatalf("wrong outgoing log: %+v", leftOut)
	}
	if err = right.receive(a.Device, append(leftOut, undoneA)); err != nil {
		t.Fatal(err)
	}
	rightOut, err := right.outgoing()
	rightOut = needs(t, rightOut, err)
	if !reflect.DeepEqual(rightOut, []Event{doneB, spendB}) {
		t.Fatalf("outgoing log after reopening: %+v", rightOut)
	}
	if err = left.receive(b.Device, []Event{rightOut[1], rightOut[0], rightOut[1]}); err != nil {
		t.Fatal(err)
	}
	corrupt := spendB
	corrupt.Amount = 4
	if err = left.receive(b.Device, []Event{corrupt}); !errors.Is(err, errEvent) {
		t.Fatalf("conflicting event ID: %v", err)
	}
	x, err := left.view()
	x = needs(t, x, err)
	y, err := right.view()
	y = needs(t, y, err)
	if !reflect.DeepEqual(x, y) || x.Drops != 0 || x.Done["laundry"] || x.Balance[a.Device] != 0 || x.Balance[b.Device] != 0 {
		t.Fatalf("divergent or double-counted state: %+v / %+v", x, y)
	}
	for _, replica := range []*Replica{left, right} {
		var count int
		if err = replica.db.QueryRow("select count(*) from event").Scan(&count); err != nil || count != 5 {
			t.Fatalf("durable event count: %d %v", count, err)
		}
	}
	t.Logf("two local files converged: five events, zero duplicate rewards, balances exhausted safely")
}

func TestConcurrentCompletionKeepsOneReward(t *testing.T) {
	events := []Event{{Device: "bo-phone", Seq: 1, Kind: "done", Target: "laundry"}, {Device: "ada-phone", Seq: 1, Kind: "done", Target: "laundry"}}
	first := project(events, "ada-phone", "bo-phone")
	events[0], events[1] = events[1], events[0]
	if second := project(events, "ada-phone", "bo-phone"); !reflect.DeepEqual(first, second) || second.Drops != 5 || !second.Done["laundry"] {
		t.Fatalf("completion must be deterministic and rewarded once: %+v / %+v", first, second)
	}
}

func TestAbruptExit(t *testing.T) {
	if path := os.Getenv("ST_PEERPROBE_CRASH_DB"); path != "" {
		r, err := open(path)
		r = needs(t, r, err)
		if _, err = r.append("done", "laundry", "", 0); err != nil {
			t.Fatal(err)
		}
		tx, err := r.db.Begin()
		tx = needs(t, tx, err)
		if _, err = tx.Exec("insert into event values(?,?,?)", r.self.Device, 2, "uncommitted"); err != nil {
			t.Fatal(err)
		}
		os.Exit(23)
	}
	a, _ := newIdentity(t, "ada")
	path := filepath.Join(t.TempDir(), "crash.db")
	house, err := randomID()
	house = needs(t, house, err)
	r, err := create(path, house, a, nil)
	r = needs(t, r, err)
	if err = r.Close(); err != nil {
		t.Fatal(err)
	}
	process := exec.Command(os.Args[0], "-test.run=^TestAbruptExit$")
	process.Env = append(os.Environ(), "ST_PEERPROBE_CRASH_DB="+path)
	output, err := process.CombinedOutput()
	var stopped *exec.ExitError
	if !errors.As(err, &stopped) || stopped.ExitCode() != 23 {
		t.Fatalf("expected abrupt exit: %v %s", err, output)
	}
	r, err = open(path)
	r = needs(t, r, err)
	defer r.Close()
	events, err := r.outgoing()
	events = needs(t, events, err)
	if len(events) != 1 || events[0].Kind != "done" {
		t.Fatalf("committed event lost or uncommitted event retained: %+v", events)
	}
}

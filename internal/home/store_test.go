package home

import (
	"database/sql"
	"testing"
)

func fixture(t *testing.T) *sql.DB {
	t.Helper()
	d, e := Open(t.TempDir() + "/test.db")
	if e != nil {
		t.Fatal(e)
	}
	t.Cleanup(func() { d.Close() })
	for _, n := range []string{"Ada", "Bo"} {
		if e = Add(d, n, "synthetisch-"+n+"!"); e != nil {
			t.Fatal(e)
		}
	}
	return d
}
func TestAccounts(t *testing.T) {
	d := fixture(t)
	if Add(d, "C", "synthetisch-derde") == nil {
		t.Fatal("derde")
	}
	if _, e := login(d, "Ada", "fout"); e == nil {
		t.Fatal("login")
	}
	if _, e := login(d, "Ada", "synthetisch-Ada!"); e != nil {
		t.Fatal(e)
	}
}

func TestInitialSetupCreatesBothAccountsAtomically(t *testing.T) {
	d, err := Open(t.TempDir() + "/setup.db")
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()

	if err = InitialSetup(d, "Ada", "synthetisch-Ada!", "Bo", "synthetisch-Bo!"); err != nil {
		t.Fatal(err)
	}
	for _, account := range []struct {
		name     string
		password string
	}{{"Ada", "synthetisch-Ada!"}, {"Bo", "synthetisch-Bo!"}} {
		if _, err = login(d, account.name, account.password); err != nil {
			t.Fatalf("%s cannot sign in: %v", account.name, err)
		}
	}
	var members int
	if err = d.QueryRow("select count(*) from member").Scan(&members); err != nil || members != 2 {
		t.Fatalf("members=%d err=%v", members, err)
	}
	if err = InitialSetup(d, "A", "synthetisch-A!", "B", "synthetisch-B!"); err != ErrSetupUnavailable {
		t.Fatalf("second setup returned %v", err)
	}
}

func TestInitialSetupRejectsInvalidAccountsWithoutPartialCreation(t *testing.T) {
	d, err := Open(t.TempDir() + "/invalid-setup.db")
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()

	if err = InitialSetup(d, "Ada", "too-short", "Bo", "synthetisch-Bo!"); err != ErrInvalidAccount {
		t.Fatalf("invalid password returned %v", err)
	}
	if err = InitialSetup(d, "Ada", "synthetisch-Ada!", "ada", "synthetisch-Bo!"); err != ErrInvalidAccount {
		t.Fatalf("duplicate name returned %v", err)
	}
	if err = InitialSetup(d, "Ada", "synthetisch-Ada!", "Bo", "synthetisch-Ada!"); err != ErrInvalidAccount {
		t.Fatalf("shared password returned %v", err)
	}
	var members int
	if err = d.QueryRow("select count(*) from member").Scan(&members); err != nil || members != 0 {
		t.Fatalf("invalid setup left %d members, err=%v", members, err)
	}
}

func TestResetPasswordChangesCredentialAndRevokesSessions(t *testing.T) {
	d := fixture(t)
	if _, err := login(d, "Ada", "synthetisch-Ada!"); err != nil {
		t.Fatal(err)
	}
	var sessions int
	if err := d.QueryRow("select count(*) from session join member on member.id=actor where login='Ada'").Scan(&sessions); err != nil || sessions != 1 {
		t.Fatalf("sessions=%d err=%v", sessions, err)
	}
	if err := ResetPassword(d, " Ada ", "nieuwe-synthetische-passphrase"); err != nil {
		t.Fatal(err)
	}
	if _, err := login(d, "Ada", "synthetisch-Ada!"); err == nil {
		t.Fatal("old password still works")
	}
	if err := d.QueryRow("select count(*) from session join member on member.id=actor where login='Ada'").Scan(&sessions); err != nil || sessions != 0 {
		t.Fatalf("reset left %d sessions, err=%v", sessions, err)
	}
	if _, err := login(d, "Ada", "nieuwe-synthetische-passphrase"); err != nil {
		t.Fatal(err)
	}
	if err := ResetPassword(d, "Missing", "nieuwe-synthetische-passphrase"); err != ErrAccountNotFound {
		t.Fatalf("missing account returned %v", err)
	}
}

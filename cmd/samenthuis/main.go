package main

import (
	"bufio"
	"bytes"
	"context"
	"database/sql"
	"errors"
	"fmt"
	"log"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"sync/atomic"
	"syscall"
	"time"

	"github.com/michaldewit/samenthuis/internal/home"
	"github.com/michaldewit/samenthuis/web"
	"golang.org/x/term"
)

func routes(d *sql.DB, origin string) http.Handler {
	return serverRoutes(d, origin, new(atomic.Bool))
}
func serverRoutes(d *sql.DB, origin string, failedPlan *atomic.Bool) http.Handler {
	mux := http.NewServeMux()
	ok := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		fmt.Fprintln(w, "ok")
	}
	mux.HandleFunc("GET /healthz", ok)
	mux.HandleFunc("GET /readyz", func(w http.ResponseWriter, r *http.Request) {
		if failedPlan.Load() || home.Ready(d) != nil {
			w.WriteHeader(503)
			return
		}
		ok(w, r)
	})
	home.API(mux, d, origin)
	ui := web.Handler()
	mux.Handle("GET /{$}", ui)
	mux.Handle("GET /assets/", ui)
	mux.Handle("GET /scenes/", ui)
	for _, path := range []string{"/manifest.webmanifest", "/icon.svg", "/sw.js"} {
		mux.Handle("GET "+path, ui)
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		w.Header().Set("Content-Security-Policy", "default-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
		mux.ServeHTTP(w, r)
	})
}

func run(args []string) error {
	path := os.Getenv("ST_DB")
	if path == "" {
		path = "home.db"
	}
	if len(args) == 2 {
		switch args[0] {
		case "backup":
			return home.Copy(path, args[1], false)
		case "restore":
			return home.Copy(args[1], path, true)
		case "password":
			d, e := home.Open(path)
			if e != nil {
				return e
			}
			defer d.Close()
			password, e := readSecret("Nieuw wachtwoord: ")
			if e != nil {
				return e
			}
			defer clear(password)
			confirmation, e := readSecret("Herhaal wachtwoord: ")
			if e != nil {
				return e
			}
			defer clear(confirmation)
			if !bytes.Equal(password, confirmation) {
				return errors.New("wachtwoorden komen niet overeen")
			}
			return home.ResetPassword(d, args[1], string(password))
		}
	}
	if len(args) == 2 && args[0] == "add" {
		d, e := home.Open(path)
		if e != nil {
			return e
		}
		defer d.Close()
		sc := bufio.NewScanner(os.Stdin)
		if !sc.Scan() {
			return errors.New("wachtwoord via stdin vereist")
		}
		return home.Add(d, args[1], sc.Text())
	}
	if len(args) != 1 {
		return errors.New("kies serve of health")
	}
	switch args[0] {
	case "health":
		client := &http.Client{Timeout: 3 * time.Second, Transport: &http.Transport{}}
		res, err := client.Get("http://127.0.0.1:8080/readyz")
		if err != nil {
			return err
		}
		defer res.Body.Close()
		if res.StatusCode != http.StatusOK {
			return fmt.Errorf("status %d", res.StatusCode)
		}
		return nil
	case "serve":
		addr := os.Getenv("ST_LISTEN")
		if addr == "" {
			addr = "127.0.0.1:8080"
		}
		d, e := home.Open(path)
		if e != nil {
			return e
		}
		defer d.Close()
		origin := os.Getenv("ST_ORIGIN")
		if origin == "" {
			origin = "http://127.0.0.1:8080"
		}
		u, err := url.Parse(origin)
		if err != nil || u.Host == "" || u.User != nil || u.Path != "" || u.Fragment != "" || u.RawQuery != "" || (u.Scheme != "https" && !(u.Scheme == "http" && (u.Hostname() == "localhost" || u.Hostname() == "127.0.0.1"))) {
			return errors.New("ST_ORIGIN moet een HTTPS-origin of lokaal proefadres zijn")
		}
		var failedPlan atomic.Bool
		srv := &http.Server{
			Addr:              addr,
			Handler:           serverRoutes(d, origin, &failedPlan),
			ReadHeaderTimeout: 5 * time.Second,
			WriteTimeout:      10 * time.Second,
			IdleTimeout:       60 * time.Second,
		}
		ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
		defer stop()
		if e := home.Plan(d, time.Now()); e != nil {
			return e
		}
		go func() {
			tick := time.NewTicker(time.Minute)
			defer tick.Stop()
			for {
				select {
				case <-ctx.Done():
					return
				case now := <-tick.C:
					failedPlan.Store(home.Plan(d, now) != nil)
					if failedPlan.Load() {
						log.Print("planning mislukt")
					} else {
						home.Remind(d, now)
					}
				}
			}
		}()
		failed := make(chan error, 1)
		go func() { failed <- srv.ListenAndServe() }()
		select {
		case err := <-failed:
			return err
		case <-ctx.Done():
			timeout, cancel := context.WithTimeout(context.Background(), 10*time.Second)
			defer cancel()
			return srv.Shutdown(timeout)
		}
	default:
		return errors.New("onbekende opdracht. Kies serve of health")
	}
}

func readSecret(prompt string) ([]byte, error) {
	fmt.Print(prompt)
	password, err := term.ReadPassword(int(os.Stdin.Fd()))
	fmt.Println()
	return password, err
}

func main() {
	if err := run(os.Args[1:]); err != nil {
		log.Fatal(err)
	}
}

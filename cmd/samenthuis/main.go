package main

import (
	"context"
	"errors"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"
)

func routes() http.Handler {
	mux := http.NewServeMux()
	ok := func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Type", "text/plain; charset=utf-8")
		fmt.Fprintln(w, "ok")
	}
	mux.HandleFunc("GET /healthz", ok)
	mux.HandleFunc("GET /readyz", ok)
	mux.HandleFunc("GET /{$}", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
		w.Header().Set("Cache-Control", "no-store")
		fmt.Fprint(w, "<!doctype html><html lang=nl><meta charset=utf-8><meta name=viewport content=\"width=device-width, initial-scale=1\"><title>SamenThuis</title><main><h1>SamenThuis</h1><p>De server is bereikbaar.</p><p>Technische proef. Accounts en huishoudtaken zijn nog niet beschikbaar.</p></main></html>")
	})
	return mux
}

func run(args []string) error {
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
		srv := &http.Server{
			Addr:              addr,
			Handler:           routes(),
			ReadHeaderTimeout: 5 * time.Second,
			WriteTimeout:      10 * time.Second,
			IdleTimeout:       60 * time.Second,
		}
		ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
		defer stop()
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

func main() {
	if err := run(os.Args[1:]); err != nil {
		log.Fatal(err)
	}
}

package home

import (
	"bytes"
	"database/sql"
	"image"
	"image/jpeg"
	_ "image/png"
	"io"
	"net/http"
)

const photoLimit = 2 << 20
const photoSide = 2048

func cleanPhoto(raw []byte) ([]byte, error) {
	config, _, err := image.DecodeConfig(bytes.NewReader(raw))
	if err != nil {
		return nil, err
	}
	if config.Width < 1 || config.Height < 1 || config.Width > photoSide || config.Height > photoSide {
		return nil, io.ErrShortBuffer
	}
	bitmap, _, err := image.Decode(bytes.NewReader(raw))
	if err != nil {
		return nil, err
	}
	var result bytes.Buffer
	if err = jpeg.Encode(&result, bitmap, &jpeg.Options{Quality: 82}); err != nil {
		return nil, err
	}
	if result.Len() > photoLimit {
		return nil, io.ErrShortBuffer
	}
	return result.Bytes(), nil
}
func plantPhoto(d *sql.DB) func(http.ResponseWriter, *http.Request, Session, string) {
	return func(w http.ResponseWriter, r *http.Request, s Session, k string) {
		w.Header().Set("Cache-Control", "private, no-store")
		w.Header().Set("X-Content-Type-Options", "nosniff")
		id := r.PathValue("plant")
		if r.Method == http.MethodGet {
			var photo []byte
			if d.QueryRow("select photo from real_plant where id=?", id).Scan(&photo) != nil || len(photo) == 0 {
				w.WriteHeader(404)
				return
			}
			w.Header().Set("Content-Type", "image/jpeg")
			_, _ = w.Write(photo)
			return
		}
		var photo []byte
		if r.URL.Query().Get("delete") != "1" {
			raw, err := io.ReadAll(http.MaxBytesReader(w, r.Body, photoLimit))
			if err != nil {
				w.WriteHeader(413)
				return
			}
			photo, err = cleanPhoto(raw)
			if err != nil {
				w.WriteHeader(400)
				return
			}
		}
		tx, err := d.BeginTx(r.Context(), nil)
		if err != nil {
			w.WriteHeader(503)
			return
		}
		defer tx.Rollback()
		res, err := tx.Exec("update real_plant set photo=?,version=version+1 where id=? and version=?", photo, id, r.URL.Query().Get("version"))
		if err != nil {
			w.WriteHeader(503)
			return
		}
		if n, _ := res.RowsAffected(); n != 1 {
			w.WriteHeader(409)
			return
		}
		if _, err = tx.Exec("update home set rev=rev+1"); err != nil || tx.Commit() != nil {
			w.WriteHeader(503)
			return
		}
		w.WriteHeader(204)
	}
}

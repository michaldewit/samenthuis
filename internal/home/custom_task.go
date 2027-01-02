package home

import (
	"database/sql"
	"encoding/json"
	"strings"
	"time"
	"unicode"

	"github.com/michaldewit/samenthuis/data"
	"golang.org/x/text/unicode/norm"
)

func taskWords(text string) string {
	text = strings.Map(func(r rune) rune {
		if unicode.Is(unicode.M, r) {
			return -1
		}
		if unicode.IsLetter(r) || unicode.IsNumber(r) {
			return unicode.ToLower(r)
		}
		return ' '
	}, norm.NFD.String(text))
	return strings.Join(strings.Fields(text), " ")
}

var objectTerms = func() []struct {
	ID           string
	Rooms, Words []string
} {
	var catalogue struct {
		Objects []struct {
			ID           string
			Rooms, Words []string
		}
	}
	if err := json.Unmarshal([]byte(data.TaskObjects), &catalogue); err != nil {
		panic(err)
	}
	for _, object := range catalogue.Objects {
		for i, word := range object.Words {
			object.Words[i] = taskWords(word)
		}
	}
	return catalogue.Objects
}()

func suggestTaskObject(title, room string) string {
	if len(title) > 160 {
		return ""
	}
	title = " " + taskWords(title) + " "
	best, selected := 0, ""
	for _, object := range objectTerms {
		compatible := false
		for _, kind := range object.Rooms {
			compatible = compatible || kind == room
		}
		if !compatible {
			continue
		}
		score := 0
		for _, term := range object.Words {
			if term != "" && strings.Contains(title, " "+term+" ") {
				score = max(score, 1+strings.Count(term, " "))
			}
		}
		if score > best {
			best, selected = score, object.ID
		} else if score == best && score > 0 {
			selected = ""
		}
	}
	return selected
}

func createCustomTask(tx *sql.Tx, a Action, now int64) int {
	title := strings.TrimSpace(a.Title)
	if title == "" || len(title) > 160 || a.Binding == nil || a.Binding.RoomID == "" ||
		a.Minutes == nil || *a.Minutes < 0 || *a.Minutes > 1440 {
		return 400
	}
	binding, code := resolveTaskBinding(tx, *a.Binding, title)
	if code != 200 {
		return code
	}
	id := token()
	if _, err := tx.Exec("insert into task(id,title,category,checklist,minutes,load,enabled) values(?,?,'Eigen taken','[]',?,'laag',1)", id, title, *a.Minutes); err != nil {
		return 503
	}
	if storeTaskBinding(tx, id, binding) != 200 {
		return 503
	}
	t := time.UnixMilli(now)
	if _, err := tx.Exec(`insert into schedule values(?,?,?,?,'{"kind":"once","slots":[]}','anyone','carry_one',null)`,
		id, id, day(t), day(t.In(zone).AddDate(0, 0, 1))); err != nil {
		return 503
	}
	if extraAt(tx, id, nil, token(), t) != 200 {
		return 503
	}
	return 200
}

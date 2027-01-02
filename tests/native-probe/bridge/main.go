//go:build android || ios

package main

/*
#include <stdlib.h>
*/
import "C"

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/michaldewit/samenthuis/internal/home"
)

type view struct {
	State   home.LocalTaskState
	Receipt *home.LocalTaskReceipt
	Error   string
}

//export localCommand
func localCommand(path, raw *C.char) *C.char {
	result, err := perform(C.GoString(path), C.GoString(raw))
	if err != nil {
		result.Error = err.Error()
	}
	encoded, _ := json.Marshal(result)
	return C.CString(string(encoded))
}

func perform(path, raw string) (view, error) {
	db, err := home.Open(path)
	if err != nil {
		return view{}, err
	}
	defer db.Close()
	var actor string
	if err = db.QueryRow("select id from member where seat=1").Scan(&actor); err != nil {
		return view{}, err
	}
	ctx := context.Background()
	service, err := home.BindLocalTasks(ctx, db, actor)
	if err != nil {
		return view{}, err
	}
	var receipt *home.LocalTaskReceipt
	if raw != "" {
		var command home.LocalTaskCommand
		if err = json.Unmarshal([]byte(raw), &command); err != nil {
			return view{}, err
		}
		command.TaskID = "start"
		result, err := service.Execute(ctx, command)
		if err != nil {
			return view{}, err
		}
		if result.Receipt == nil {
			return view{}, fmt.Errorf("taakactie geweigerd (%d)", result.Code)
		}
		receipt = result.Receipt
	}
	state, err := service.Read(ctx, "start")
	return view{State: state, Receipt: receipt}, err
}

func main() {}

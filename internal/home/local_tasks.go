package home

import (
	"context"
	"database/sql"
	"encoding/json"
)

type LocalTaskKind string

const (
	LocalTaskComplete LocalTaskKind = "done"
	LocalTaskUndo     LocalTaskKind = "undo"
)

type LocalTaskCommand struct {
	Kind              LocalTaskKind
	TaskID, ID, Epoch string
	Version           int
}

type LocalTaskReceipt struct {
	ID  string
	Rev int
}

type LocalTaskResult struct {
	Code    int
	Receipt *LocalTaskReceipt
}

type LocalTask struct {
	ID, Template, Title, Status string
	Version                     int
	Available                   int
}

type LocalTaskState struct {
	Task     LocalTask
	Epoch    string
	Revision int
}

type LocalTasks struct {
	db    *sql.DB
	actor string
}

// BindLocalTasks expects the member selected by the trusted local host.
func BindLocalTasks(ctx context.Context, db *sql.DB, actor string) (*LocalTasks, error) {
	service := &LocalTasks{db: db, actor: actor}
	if err := service.member(ctx); err != nil {
		return nil, err
	}
	return service, nil
}

func (l *LocalTasks) member(ctx context.Context) error {
	var id string
	return l.db.QueryRowContext(ctx, "select id from member where id=? and disabled=0", l.actor).Scan(&id)
}

func (l *LocalTasks) Read(ctx context.Context, id string) (LocalTaskState, error) {
	tx, err := l.db.BeginTx(ctx, &sql.TxOptions{ReadOnly: true})
	if err != nil {
		return LocalTaskState{}, err
	}
	defer tx.Rollback()
	var state LocalTaskState
	if err = tx.QueryRowContext(ctx, "select epoch,rev from home where exists (select 1 from member where id=? and disabled=0)", l.actor).
		Scan(&state.Epoch, &state.Revision); err != nil {
		return LocalTaskState{}, err
	}
	var raw []byte
	if err = readTaskRows(tx, l.actor, 0, false, " where o.id=?", []any{id}).Scan(&raw); err != nil {
		return LocalTaskState{}, err
	}
	var tasks []LocalTask
	if err = json.Unmarshal(raw, &tasks); err != nil {
		return LocalTaskState{}, err
	}
	if len(tasks) != 1 {
		return LocalTaskState{}, sql.ErrNoRows
	}
	state.Task = tasks[0]
	return state, nil
}

func (l *LocalTasks) Execute(ctx context.Context, command LocalTaskCommand) (LocalTaskResult, error) {
	if command.Kind != LocalTaskComplete && command.Kind != LocalTaskUndo {
		return LocalTaskResult{Code: 400}, nil
	}
	if err := l.member(ctx); err != nil {
		return LocalTaskResult{}, err
	}
	code := Apply(l.db, l.actor, Action{
		Kind: string(command.Kind), Target: command.TaskID, ID: command.ID, Epoch: command.Epoch, Version: command.Version,
	})
	result := LocalTaskResult{Code: code}
	if code != 200 {
		return result, nil
	}
	var raw []byte
	if err := l.db.QueryRowContext(ctx, "select result from receipt where actor=? and action_id=?", l.actor, command.ID).Scan(&raw); err != nil {
		return LocalTaskResult{}, err
	}
	var receipt LocalTaskReceipt
	if err := json.Unmarshal(raw, &receipt); err != nil {
		return LocalTaskResult{}, err
	}
	result.Receipt = &receipt
	return result, nil
}

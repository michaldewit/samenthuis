import { useEffect, useRef, useState } from "react";
import { ChevronRight, ListChecks, Sparkles } from "lucide-react";

// Built-in templates have stable IDs even when residents rename them.
// Tasks without a clear room, including custom templates, stay in the usual lists.
export const roomTemplates = {
  Keuken: ["T01", "T02", "T03", "T04", "T07", "T10", "T12", "T14", "T17", "T21", "T22", "T23", "T24", "T25", "T26", "T27"],
  Woonkamer: ["T18", "T31", "T33"],
  Badkamer: ["T16", "T19", "T28", "T44"],
  Slaapkamer: ["T37", "T38"],
  Buiten: ["T47"],
} as const;

type RoomTask = {
  id: string;
  template?: string;
  title: string;
  status: string;
  due: number;
  confirmedAt?: number | null;
};

export function tasksInRoom<Task extends RoomTask>(tasks: readonly Task[], room: string) {
  const key = ["Balkon", "Tuin"].includes(room) ? "Buiten" : room;
  const templates: readonly string[] = Object.hasOwn(roomTemplates, key)
    ? roomTemplates[key as keyof typeof roomTemplates]
    : [];
  return tasks.filter(task => task.template && templates.includes(task.template));
}

const glowDuration = 90_000;

export function RoomTasks({ tasks, room, waiting, openTask, expanded }: {
  tasks: readonly RoomTask[];
  room: string;
  waiting: ReadonlySet<string>;
  openTask: (id: string) => void;
  expanded: boolean;
}) {
  const relevant = tasksInRoom(tasks, room);
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    if (expanded) summary.current?.focus({ preventScroll: true });
  }, [expanded]);
  const open = relevant.filter(task => task.status === "open" || task.status === "review");
  open.sort((a, b) => a.due - b.due);
  const confirmed = relevant.reduce((latest, task) =>
    task.status === "done" ? Math.max(latest, task.confirmedAt ?? 0) : latest, 0);
  const expires = confirmed + glowDuration;
  const [, tick] = useState(0);
  const remaining = expires - Date.now();
  useEffect(() => {
    if (!confirmed || remaining <= 0) return;
    const timer = window.setTimeout(() => tick(value => value + 1), remaining);
    return () => clearTimeout(timer);
  }, [confirmed, remaining]);

  return <div className="roomWork">
    <div role="status" className="roomWorkStatus">
      {confirmed > 0 && remaining > 0 && <span className="roomGlow">
        <Sparkles aria-hidden="true" />
        <span className="roomStatusText">Taak afgerond in deze ruimte</span>
      </span>}
    </div>
    {(open.length > 0 || expanded) && <details key={room} open={expanded || undefined}>
      <summary ref={summary}><ListChecks aria-hidden="true" /> Taken ({open.length})</summary>
      {open.length ? <ul>{open.map(task => <li key={task.id}>
        <button onClick={() => openTask(task.id)}>
          <span>{task.title}{waiting.has(task.id) && <small>Wacht op synchronisatie</small>}</span>
          <ChevronRight aria-hidden="true" />
        </button>
      </li>)}</ul> : <p>Geen open taken in deze ruimte.</p>}
    </details>}
  </div>;
}

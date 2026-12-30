import "./roomTasks.css";
import { roomIDs, roomTemplates } from "./roomCatalogue";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, ListChecks, Sparkles } from "lucide-react";

// Built-in templates have stable IDs even when residents rename them.
// Tasks without a clear room, including custom templates, stay in the usual lists.
type RoomTask = {
  id: string;
  dropsMax?: number;
  template?: string;
  roomIds?:readonly string[];
  binding?: { roomId: string; objectId?: string | null } | null;
  title: string;
  status: string;
  due: number;
  confirmedAt?: number | null;
};

export function tasksInRoom<Task extends RoomTask>(tasks: readonly Task[], room: string) {
  if (!Object.hasOwn(roomIDs, room)) return [];
  return tasks.filter(task=>task.roomIds!==undefined
    ? task.roomIds.includes(roomIDs[room])
    : !!task.template && roomTemplates[room].includes(task.template));
}

export function tasksInPhysicalRoom<Task extends RoomTask>(tasks: readonly Task[], physicalId: string, legacyId?: string) {
  const legacy = Object.keys(roomIDs).find(room => roomIDs[room] === legacyId);
  const fallback = new Set(legacy ? tasksInRoom(tasks, legacy) : []);
  return tasks.filter(task => task.binding ? task.binding.roomId === physicalId : fallback.has(task));
}

const amsterdamDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone:"Europe/Amsterdam", year:"numeric", month:"2-digit", day:"2-digit",
});
export function confirmedOnDay(confirmedAt: number | null | undefined, day: string) {
  return typeof confirmedAt==="number" && confirmedAt>0 && amsterdamDate.format(confirmedAt)===day;
}

const glowDuration = 90_000;

export function useRoomConfirmationTime(confirmed: readonly number[]) {
  const [, tick] = useState(0);
  const now = Date.now();
  const next = confirmed.reduce((earliest, at) => {
    const expiry = at + glowDuration;
    return at > 0 && expiry > now ? Math.min(earliest, expiry) : earliest;
  }, Infinity);
  useEffect(() => {
    if (!Number.isFinite(next)) return;
    const timer = window.setTimeout(() => tick(value => value + 1), next - Date.now());
    return () => clearTimeout(timer);
  }, [next]);
  return now - glowDuration;
}

export function RoomTasks({ tasks, room, physicalId, unassigned, objectId, waiting, openTask, expanded, initiallyOpen = false, showConfirmation = true, plain = false }: {
  tasks: readonly RoomTask[];
  room: string;
  physicalId?: string;
  unassigned?: readonly RoomTask[];
  objectId?: string;
  waiting: ReadonlySet<string>;
  openTask: (id: string) => void;
  expanded: boolean;
  initiallyOpen?: boolean;
  showConfirmation?: boolean;
  plain?: boolean;
}) {
  const relevant = unassigned ?? (physicalId
    ? tasksInPhysicalRoom(tasks, physicalId, roomIDs[room])
    : tasksInRoom(tasks, room));
  const summary = useRef<HTMLElement>(null);
  useEffect(() => {
    if (expanded) summary.current?.focus({ preventScroll: true });
  }, [expanded]);
  const open = relevant.filter(task => (!objectId || task.binding?.objectId === objectId) && (task.status === "open" || task.status === "review"));
  open.sort((a, b) => a.due - b.due);
  const confirmed = relevant.reduce((latest, task) =>
    task.status === "done" ? Math.max(latest, task.confirmedAt ?? 0) : latest, 0);
  const recentAfter = useRoomConfirmationTime([confirmed]);

  return <div className="roomWork">
    <div role="status" className="roomWorkStatus">
      {showConfirmation && confirmed > 0 && confirmed > recentAfter && <span className={plain ? undefined : "roomGlow"}>
        {!plain && <Sparkles aria-hidden="true" />}
        <span className={plain ? undefined : "roomStatusText"}>Taak afgerond in deze ruimte</span>
      </span>}
    </div>
    {plain && !open.length && !expanded && <p>Geen open taken in deze ruimte.</p>}
    {(open.length > 0 || expanded) && <details key={objectId || room} open={expanded || initiallyOpen || undefined}>
      <summary ref={summary}><ListChecks aria-hidden="true" /> Taken ({open.length})</summary>
      {open.length ? <ul>{open.map(task => <li key={task.id}>
        <button onClick={() => openTask(task.id)}>
          <span>{task.title}{objectId && typeof task.dropsMax === "number" && <small>Tot {task.dropsMax} {task.dropsMax === 1 ? "druppel" : "druppels"}</small>}{waiting.has(task.id) && <small>Wacht op synchronisatie</small>}</span>
          <ChevronRight aria-hidden="true" />
        </button>
      </li>)}</ul> : <p>Geen open taken in deze ruimte.</p>}
    </details>}
  </div>;
}

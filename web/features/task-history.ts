import { useEffect, useRef, useState } from "react";
import { get, update } from "idb-keyval";
import type { Task } from "./task-detail";

type Cursor = { day: string; id: string };
type Session = { Actor: string; Rev: number; Epoch: string };
type Loaded = { session: Session; before: string; tasks: Task[]; next: Cursor | null };
type Page = { actor: string; tasks: Task[]; next: Cursor | null };

export function historyKey(actor: string) {
  return "task-history:" + actor;
}

export function useOlderTasks(
  session: Session | undefined, before: string | undefined, active: boolean, offline: boolean,
  request: (path: string) => Promise<Response>, refresh: () => Promise<unknown>,
) {
  const actor = session?.Actor;
  const epoch = session?.Epoch;
  const rev = session?.Rev;
  const [loaded, setLoaded] = useState<Loaded>();
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const current = useRef<AbortController>(undefined);
  useEffect(() => {
    const controller = new AbortController();
    current.current = controller;
    setBusy(false);
    setNotice("");
    if (active && actor && before) {
      void get<Loaded>(historyKey(actor)).then(saved => {
        if (!controller.signal.aborted && saved && saved.session.Epoch === epoch && saved.session.Actor === actor) {
          setLoaded(old => old?.session.Actor === actor && old.session.Epoch === epoch &&
            old.session.Rev >= saved.session.Rev ? old : saved);
        }
      }).catch(() => {});
    }
    return () => controller.abort();
  }, [active, actor, epoch, rev, before]);

  const belongs = loaded && loaded.session.Actor === actor && loaded.session.Epoch === epoch;
  const upToDate = belongs && loaded.session.Rev === rev && loaded.before === before;
  const shown = upToDate || (belongs && offline) ? loaded : undefined;
  const next = upToDate ? loaded.next : null;
  const canLoad = Boolean(before && (!upToDate || next));

  async function more() {
    const controller = current.current;
    if (!active || !session || !before || !canLoad || busy || controller?.signal.aborted) return;
    const cursor = next ?? { day: before, id: "" };
    const query = new URLSearchParams({
      before: cursor.day, id: cursor.id, epoch: session.Epoch, rev: String(session.Rev),
    });
    setBusy(true);
    setNotice("");
    try {
      const response = await request("history?" + query);
      if (controller?.signal.aborted) return;
      if (response.status === 409) {
        await refresh();
        if (!controller?.signal.aborted) setNotice("De stand is gewijzigd. Probeer opnieuw.");
        return;
      }
      if (!response.ok) throw Error();
      const page: Page = await response.json();
      if (controller?.signal.aborted || page.actor !== session.Actor) return;
      const result: Loaded = {
        session: { Actor: session.Actor, Rev: session.Rev, Epoch: session.Epoch },
        before, tasks: [...(upToDate ? loaded.tasks : []), ...page.tasks], next: page.next,
      };
      setLoaded(result);
      setNotice(page.tasks.length ? `${page.tasks.length} oudere taken geladen.` : "Geen oudere taken.");
      if (localStorage.getItem("active") === session.Actor) {
        void update<Loaded>(historyKey(session.Actor), old =>
          old?.session.Epoch === session.Epoch && old.before === before &&
          (old.session.Rev > session.Rev || (old.session.Rev === session.Rev && old.tasks.length > result.tasks.length))
            ? old : result,
        ).catch(() => {});
      }
    } catch {
      if (!controller?.signal.aborted) setNotice("Oudere taken ophalen lukt niet. Probeer het opnieuw met verbinding.");
    } finally {
      if (!controller?.signal.aborted) setBusy(false);
    }
  }

  return {
    rows: shown?.tasks ?? [],
    canLoad, more, busy, notice,
    stale: Boolean(belongs && !upToDate),
  };
}

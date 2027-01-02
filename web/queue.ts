import type { ObjectBinding } from "./features/task-object";
import type { Task } from "./features/task-detail";
import { get, update, promisifyRequest, type UseStore } from "idb-keyval";
// Same database and keys as idb-keyval, including queues from previous builds.
// Request a flush before the complete event. Older engines may ignore the hint.
const durable: UseStore = async (mode, fn) => {
  const request = indexedDB.open("keyval-store");
  request.onupgradeneeded = () => request.result.createObjectStore("keyval");
  const db = await promisifyRequest(request);
  try {
    const tx = db.transaction("keyval", mode, { durability: "strict" });
    return await fn(tx.objectStore("keyval"));
  } finally {
    db.close();
  }
};
export type Action = {
  ID: string;
  Epoch: string;
  Target: string;
  Kind: string;
  Version: number;
  At?: number;
  Quantity?: string;
  Title?: string;
  Binding?: ObjectBinding;
  Minutes?: number;
  Other?: number;
};
export const pending = async (actor: string): Promise<Action[]> =>
  (await get("queue:" + actor)) || [];
export async function enqueue(actor: string, a: Action) {
  let committed: Action[] = [];
  await update<Action[]>(
    "queue:" + actor,
    (q) => {
      const list = q || [];
      committed = list;
      if (
        list.some(
          (x) =>
            x.Epoch === a.Epoch &&
            x.Kind === a.Kind &&
            x.Target === a.Target &&
            x.Version === a.Version &&
            x.Quantity === a.Quantity &&
            x.Title === a.Title &&
            x.Minutes === a.Minutes &&
            x.Other === a.Other,
        )
      )
        return list;
      committed = [...list, a];
      return committed;
    },
    durable,
  );
  return committed;
}
export const remove = (actor: string, id: string) =>
  update<Action[]>(
    "queue:" + actor,
    (q) => (q || []).filter((a) => a.ID !== id),
    durable,
  );
export function exclusive(fn: () => Promise<void>) {
  return navigator.locks
    ? navigator.locks.request("samenthuis-sync", fn)
    : fn();
}
export function cache<
  T extends {
    session: { Rev: number; Epoch: string; Actor: string; CSRF: string };
    historyBefore?: string;
    tasks: Task[];
    offlineHistory?: Task[];
  },
>(data: T) {
  return update<T>("state:" + data.session.Actor, (old) => {
    if (
      old &&
      old.session.Epoch === data.session.Epoch &&
      old.session.Rev > data.session.Rev
    )
      return old;
    // Keep history already downloaded by an older app for offline use.
    const before = data.historyBefore;
    const legacy = old?.session.Epoch === data.session.Epoch && old.session.Actor === data.session.Actor
      ? old.offlineHistory ?? (!old.historyBefore && before
        ? old.tasks.filter(task => !["open", "review"].includes(task.status) && task.day < before)
        : undefined)
      : undefined;
    return { ...data, offlineHistory: legacy, session: { ...data.session, CSRF: "" } };
  });
}

export async function browserIdentity(actor: string): Promise<string> {
  let device = "";
  await update<string>("device:" + actor, (old) => {
    device = old || crypto.randomUUID();
    return device;
  }, durable);
  return device;
}

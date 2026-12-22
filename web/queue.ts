import { get, update } from "idb-keyval";
export type Action = {
  ID: string;
  Epoch: string;
  Target: string;
  Kind: string;
  Version: number;
  At?: number;
  Quantity?: string;
};
export const pending = async (actor: string): Promise<Action[]> =>
  (await get("queue:" + actor)) || [];
export async function enqueue(actor: string, a: Action) {
  let added = false;
  await update<Action[]>("queue:" + actor, (q) => {
    const list = q || [];
    if (
      list.some(
        (x) =>
          x.Epoch === a.Epoch &&
          x.Kind === a.Kind &&
          x.Target === a.Target &&
          x.Version === a.Version &&
          x.Quantity === a.Quantity,
      )
    )
      return list;
    added = true;
    return [...list, a];
  });
  return added;
}
export const remove = (actor: string, id: string) =>
  update<Action[]>("queue:" + actor, (q) =>
    (q || []).filter((a) => a.ID !== id),
  );
export function exclusive(fn: () => Promise<void>) {
  return navigator.locks
    ? navigator.locks.request("samenthuis-sync", fn)
    : fn();
}
export function cache<
  T extends {
    session: { Rev: number; Epoch: string; Actor: string; CSRF: string };
  },
>(data: T) {
  return update<T>("state:" + data.session.Actor, (old) => {
    if (
      old &&
      old.session.Epoch === data.session.Epoch &&
      old.session.Rev > data.session.Rev
    )
      return old;
    return { ...data, session: { ...data.session, CSRF: "" } };
  });
}

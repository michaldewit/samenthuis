import { get, update } from "idb-keyval";
export type Action = {
  ID: string;
  Epoch: string;
  Target: string;
  Kind: string;
  Version: number;
  Quantity?: string;
};
export const pending = async (actor: string): Promise<Action[]> =>
  (await get("queue:" + actor)) || [];
export const enqueue = (actor: string, a: Action) =>
  update<Action[]>("queue:" + actor, (q) => [...(q || []), a]);
export const remove = (actor: string, id: string) =>
  update<Action[]>("queue:" + actor, (q) =>
    (q || []).filter((a) => a.ID !== id),
  );

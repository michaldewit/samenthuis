import forms from "../data/woningvormen.json";
import shells from "./house-shells.json";
import type { HouseholdLayout, LayoutRoom } from "./features/household-layout";

const roofProfiles: Record<string, { height: number; points: [number, number][] }> = {
  trap: {height:62, points:[[6,100],[6,78],[19,78],[19,54],[32,54],[32,31],[43,31],[43,11],[57,11],[57,31],[68,31],[68,54],[81,54],[81,78],[94,78],[94,100]]},
  klok: {height:62, points:[[4,100],[10,81],[23,77],[30,58],[35,51],[36,36],[42,22],[50,12],[58,22],[64,36],[65,51],[70,58],[77,77],[90,81],[96,100]]},
  vlak: {height:13, points:[[0,100],[0,6],[100,6],[100,100]]},
  laag: {height:32, points:[[0,100],[23,9],[75,9],[100,100]]},
  lang: {height:50, points:[[0,100],[19,12],[72,12],[100,100]]},
  dubbel: {height:62, points:[[0,100],[26,10],[50,62],[73,10],[100,100]]},
  punt: {height:62, points:[[0,100],[50,0],[100,100]]},
};

export function houseProjection(layout: HouseholdLayout) {
  const form = forms.dwellings.find(item => item.id === layout.dwelling) ?? forms.dwellings[4];
  const skin = forms.styles.find(item => item.id === layout.skins?.[form.id]) ?? forms.styles.find(item => item.id === form.styles[0])!;
  const type = skin.id === "modern" || (form.shape === "segment" && skin.id !== "trap" && skin.id !== "klok") ? "vlak" :
    form.shape === "laag" || form.shape === "lang" || form.shape === "dubbel" ? form.shape :
    skin.id === "trap" || skin.id === "klok" ? skin.id : "punt";
  const roof = roofProfiles[type];
  const rooms = layout.rooms.filter(room => !room.archived);
  const visible = new Set<string>();
  const floors = Array.from({ length: layout.levels }, (_, index) => {
    const level = layout.levels - 1 - index;
    const active = rooms.filter(room => room.level === level);
    const windows = Array.from<LayoutRoom | undefined>({ length: form.columns });
    for (const [column, room] of active.slice(0, form.columns).entries()) {
      windows[column] = room;
      visible.add(room.id);
    }
    return { level, windows };
  });
  const side = form.shape === "hoek" || form.shape === "vrij" || form.shape === "lang" ? 16 : 10;
  return {form, skin, roof, side, rooms, visible, floors};
}

export const proefwoningRoomKinds = [["slaapkamer","hal"],["woonkamer","keuken"]] as const;

export type HouseProjection = ReturnType<typeof houseProjection>;


export function paintedHouse(model: HouseProjection) {
  return shells.cases.find(shell=>shell.dwelling===model.form.id &&
    shell.skin===model.skin.id && shell.levels===model.floors.length &&
    (shell.id!=="proefwoning" || ["woonkamer","keuken"].every(kind=>
      model.rooms.some(room=>room.level===0 && room.kind===kind))));
}
export type PaintedHouse = NonNullable<ReturnType<typeof paintedHouse>>;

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

const bedroomFloor = ["slaapkamer","hal"] as const;
const groundFloor = ["woonkamer","keuken"] as const;
const projectedKinds: Readonly<Record<string, readonly (readonly string[] | undefined)[]>> = {
  proefwoning:[bedroomFloor,groundFloor],
  gezinsrijhuis:[bedroomFloor,bedroomFloor,groundFloor],
};

export function sharedRooms(shell: PaintedHouse | undefined, model: HouseProjection | undefined) {
  const byID = new Map<string,string>();
  if (!shell || !model) return byID;
  projectedKinds[shell.id]?.forEach((kinds,floor)=>{
    for (const kind of kinds ?? []) {
      const room=model.rooms.find(entry=>entry.kind===kind && entry.level===model.floors[floor]?.level);
      if (room) {
        const familyKey = room.level===0 ? `${shell.id}-${kind}` : `${shell.id}-${room.level}-${kind}`;
        byID.set(room.id,shell.id==="proefwoning" ? kind : familyKey);
      }
    }
  });
  return byID;
}

export function paintedSection(shell: PaintedHouse, model: HouseProjection) {
  const roomKeys=sharedRooms(shell,model);
  return model.floors.flatMap(({windows,level:physicalLevel},level)=>{
    const calibrated=projectedKinds[shell.id]?.[level];
    const selected=calibrated?.map(kind=>model.rooms.find(room=>room.kind===kind && room.level===physicalLevel));
    const ordinary=windows.slice(0,shell.left.length);
    const spare=ordinary.filter(room=>room && !selected?.includes(room));
    const visible=shell.id==="gezinsrijhuis" && selected ? selected.map(room=>room ?? spare.shift()) : selected ?? ordinary;
    return visible.flatMap((room,column)=>room ? [{room,column,level,key:roomKeys.get(room.id)}] : []);
  });
}

export type HouseProjection = ReturnType<typeof houseProjection>;


export function paintedHouse(model: HouseProjection) {
  return shells.cases.find(shell=>shell.dwelling===model.form.id &&
    shell.skin===model.skin.id && shell.levels===model.floors.length &&
    (!projectedKinds[shell.id] || groundFloor.every(kind=>
      model.rooms.some(room=>room.level===0 && room.kind===kind))));
}
export type PaintedHouse = NonNullable<ReturnType<typeof paintedHouse>>;

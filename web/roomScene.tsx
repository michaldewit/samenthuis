import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronRight, Sprout } from "lucide-react";
import { PlantArt } from "./botany";
import { SpeciesArt } from "./collection";
import { plantSnapshot, starterFor, type Garden, type Tend } from "./features/growth";
import type { PhysicalRoom } from "./features/task-object";
import type { Task } from "./features/task-detail";
import catalogue from "../data/taakobjecten.json";
import { houseProjection } from "./houseProjection";
import { Neighbourhood, useLight } from "./facade";
import { tasksInPhysicalRoom, useRoomConfirmationTime } from "./roomTasks";
import { SceneTabby } from "./tabby";
import { SceneWeather } from "./sceneWeather";
import { DecorIcon } from "./shop";
import type { HouseObject } from "./house";
import "./roomScene.css";

const art = {
  keuken: {glass:"polygon(15% 23%, 27% 18%, 27% 47%, 15% 57%)", plant: [84, 56], points: {vaatwasser: [36, 64], aanrecht: [65, 56], gootsteen: [55, 53], eettafel: [62, 75]}},
  woonkamer: {glass:"polygon(14% 24%, 35% 16%, 35% 49%, 14% 60%)", plant: [27, 54], points: {zitbank: [54, 61], salontafel: [56, 75], eettafel: [56, 75]}},
  slaapkamer: {glass:"polygon(16% 24%, 28% 18%, 28% 50%, 16% 56%)", plant:[24,48], points:{bed:[54,64], nachtkast:[84,63], linnenkast:[45,42], venster:[21,43]}},
  badkamer: {glass:"polygon(13% 21%, 22% 17%, 22% 46%, 13% 53%)", plant:[23,49], points:{douche:[83,54], wastafel:[56,55], spiegel:[55,36], handdoeken:[35,52], badkamervloer:[57,79]}},
  hal: {glass:"polygon(42% 20%, 67% 19%, 67% 29%, 42% 29%)", plant:[82,69], points:{schoenenrek:[79,80], kapstok:[22,53], deurmat:[51,84], postplek:[56,60]}},
  werkplek: {glass:"polygon(28% 26%, 51% 21%, 36% 54%, 12% 58%)", plant:[35,53], points:{bureau:[59,61], laptop:[58,57], administratie:[47,54], boekenkast:[84,51]}},
  wasruimte: {glass:"polygon(11% 22%, 29% 13%, 30% 42%, 12% 52%)", plant:[34,43],
    points:{wasmachine:[32,69],droger:[45,64],wasmand:[80,76],vloer:[61,87]}},
  toilet: {glass:"polygon(51% 13%, 68% 13%, 68% 29%, 51% 28%)", plant:[57,33],
    points:{wc:[63,70],wastafel:[30,59],spiegel:[25,32],badkamervloer:[47,84],handdoeken:[22,69]}},
  balkon: {plant:[33,68],
    points:{buitenruimte:[57,80],tuinmeubels:[71,55],buitenplanten:[23,52],bestrating:[44,88]}},
  tuin: {plant:[59,43],
    points:{buitenruimte:[49,68],buitenplanten:[24,54],gazon:[71,69],onkruid:[37,47],gieter:[29,76],bestrating:[49,86]}},
} satisfies Record<string, {glass?:string; plant:number[]; points:Record<string,number[]>}>;

const artAliases: Readonly<Record<string,string>> = {
  kinderkamer:"slaapkamer", zolder:"werkplek", bijkeuken:"wasruimte", terras:"balkon",
};
const artKey = (kind: string) => artAliases[kind] ?? kind;

const position = ([left, top]: number[]): CSSProperties => ({left: left + "%", top: top + "%"});
const labelOf = (kind: string) => catalogue.objects.find(object => object.id === kind)?.label ?? "Voorwerp";

function PhysicalWindowObject({ garden, object }: { garden: Garden; object: HouseObject }) {
  if (object.Kind === "decor") return <DecorIcon item={object.Model}/>;
  const starter = starterFor(garden, object);
  if (!starter) return <SpeciesArt name={object.Model} level={5}/>;
  const stage = plantSnapshot(garden, starter);
  return <PlantArt seat={starter.Seat} level={stage.level} state={stage.condition?.State}/>;
}

export default function RoomScene({room, tasks, selected, pick, garden, tend, pending, cloud, showCat}: {
  room: PhysicalRoom;
  tasks: readonly Task[];
  selected?: string;
  pick: (id?: string) => void;
  garden?: Garden;
  tend: Tend;
  pending: boolean;
  cloud?: string;
  showCat?: boolean;
}) {
  const [missing, setMissing] = useState(false);
  const [plantOpen, openPlant] = useState(false);
  const [choice, setChoice] = useState("");
  const light = useLight();
  const key = artKey(room.kind);
  const source: {glass?:string;plant:number[];points:Record<string,number[]>} | undefined = art[key as keyof typeof art];
  const points: Record<string, number[]> = source?.points ?? {};
  const linked = new Map<string, {id:string; kind:string; label:string; open:number; confirmedAt:number}>();
  for (const task of tasks) {
    const link = task.binding;
    if (link?.roomId !== room.id || !link.objectId || task.status === "cancelled" || task.status === "skipped") continue;
    const item = linked.get(link.objectId) ?? {id:link.objectId, kind:link.kind, label:link.label || labelOf(link.kind),open:0,confirmedAt:0};
    if (task.status === "open" || task.status === "review") item.open++;
    if (task.status === "done") item.confirmedAt = Math.max(item.confirmedAt, task.confirmedAt ?? 0);
    linked.set(item.id, item);
  }
  const all = [...linked.values()];
  const recentAfter = useRoomConfirmationTime(all.map(item => item.confirmedAt));
  if (!source) return null;
  const confirmed = (item: typeof all[number]) => item.confirmedAt > 0 && item.confirmedAt > recentAfter;
  const isOpen = (task: Task) => task.status === "open" || task.status === "review";
  const uniqueAnchors = new Set<string>();
  const onPicture = all.filter(item => {
    const point = points[item.kind]?.join(",");
    if (!point || uniqueAnchors.has(point)) return false;
    uniqueAnchors.add(point);
    return true;
  }).slice(0,4);
  const slot = room.windowSlot;
  const house = garden?.Visible && slot ? garden.House : undefined;
  const placed = house?.Objects.find(item => item.Slot === slot);
  const starter = garden && starterFor(garden,placed);
  const stage = starter && garden && plantSnapshot(garden,starter);
  const plants = house?.Objects.filter(item => item.Kind === "plant" && item.Slot !== slot && (!item.Seat || item.Seat === garden?.Seat)) ?? [];
  const selectedItem = selected ? linked.get(selected) : undefined;
  const route = "/scenes/" + key;
  const showLight = all.some(confirmed) && !tasksInPhysicalRoom(tasks, room.id, room.legacyId).some(isOpen);
  return <section className="roomScene" aria-label={"Kamerbeeld " + room.name}>
    {!missing && <div className="roomSceneArt" data-confirmed={showLight} data-light={light} data-cloud={cloud}>
      <img src={route+"-400.webp"} srcSet={route+"-400.webp 400w, "+route+"-800.webp 800w"}
        sizes="(max-width: 520px) 96vw, 400px" width="400" height="400" alt=""
        onError={() => setMissing(true)} />
      <SceneWeather cloud={cloud} clip={source.glass}/>
      {garden?.Visible && showCat &&
        <SceneTabby className="roomTabby" pose={pending ? undefined : garden.Climate?.Cat?.Pose}/>}
      {onPicture.filter(confirmed).map(item => <svg key={item.id} className="roomPropConfirmation"
        style={position(points[item.kind])} viewBox="0 0 74 74" aria-hidden="true" data-kind={item.kind}>
        <path className="roomPropTrace" d="M7 55q24 7 59-10"/>
        <path d="M55 16l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z M64 11l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z"/>
      </svg>)}
      {onPicture.map(item => <button key={item.id} type="button" className="roomRing" style={position(points[item.kind])}
        aria-label={item.label + ", " + item.open + " open beurten"} aria-pressed={selected === item.id}
        data-confirmed={confirmed(item)} onClick={() => pick(item.id)}><i aria-hidden="true"/></button>)}
      {house && <button type="button" className="roomPlant" style={position(source.plant)} aria-label={placed?.Name || "Plantplek"}
        aria-expanded={plantOpen} onClick={() => openPlant(!plantOpen)}>
        {placed && garden ? <PhysicalWindowObject garden={garden} object={placed}/> : <Sprout aria-hidden="true"/>}
      </button>}
    </div>}
    {all.length > 0 && <details className="roomObjectList">
      <summary>Voorwerpen{all.length > onPicture.length && !missing ? " · +" + (all.length - onPicture.length) : ""}</summary>
      {all.map(item => <button key={item.id} type="button" aria-pressed={item.id === selected} onClick={() => pick(item.id)}>
        {item.label}<ChevronRight aria-hidden="true"/>
      </button>)}
    </details>}
    {selectedItem && <div className="roomObjectHeading"><strong>{selectedItem.label}</strong>
      <button type="button" onClick={() => pick(undefined)}>Alle kamertaken</button>
    </div>}
    {house && missing && <button type="button" aria-expanded={plantOpen} onClick={() => openPlant(!plantOpen)}>{placed?.Name || "Plantplek"}</button>}
    {house && slot && plantOpen && <form className="roomPlantMenu" onSubmit={event => {
      event.preventDefault();
      if (choice && !pending) void tend("homeMove", choice, house.Version, {Title:slot}).then(() => setChoice(""));
    }}>
      <strong>{placed?.Name || "Plantplek"}</strong>
      {stage && <span>{stage.summary}</span>}
      {plants.length > 0 && <>
        <label>Plant kiezen
          <select value={choice} onChange={event => setChoice(event.target.value)} required>
            <option value="">Kies een plant</option>
            {plants.map(item => <option value={item.ID} key={item.ID}>{item.Name}</option>)}
          </select>
        </label>
        <button disabled={!choice || pending}>{placed ? "Wissel van plant" : "Plaats in deze kamer"}</button>
      </>}
      {placed && (!placed.Seat || placed.Seat === garden?.Seat) && <button type="button" disabled={pending}
        onClick={() => void tend("homeMove", placed.ID, house.Version, {Title:"opslag"})}>Naar opslag</button>}
      {house.Undo && <button type="button" disabled={pending} onClick={() => void tend("homeUndo", house.Undo, house.Version, {})}>Verplaatsing ongedaan maken</button>}
    </form>}
  </section>;
}

// The pilot floor selector uses a shape/grid projection. Painted façade skins
// can replace these layers without changing the room instances or buttons.
export function RoomFacade({layout, openRoom, cloud, focusRoom, garden, showAll = false}: {
  layout: import("./features/household-layout").HouseholdLayout;
  openRoom:(id:string)=>void;
  cloud?: string;
  focusRoom?: string;
  garden?: Garden;
  showAll?: boolean;
}) {
  const light = useLight();
  const season = useContext(Neighbourhood)?.season;
  const { form, skin, roof, side, rooms: active, visible, floors } = houseProjection(layout);
  const inside = active.filter(room => !visible.has(room.id));
  const windowItems = new Map(garden?.Visible ? garden.House?.Objects.filter(item=>item.Slot.startsWith("v:")).map(item=>[item.Slot, item]) : []);
  const focusTarget = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focusRoom) return;
    const frame = requestAnimationFrame(() => focusTarget.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [focusRoom]);
  return <div className="roomFacadePicker" data-cloud={cloud} data-light={light}>
    <div className={showAll ? "exploreLot" : undefined}>
      {showAll && <img className="exploreLotArt" src="/scenes/straatwerf-440.webp"
        srcSet="/scenes/straatwerf-440.webp 440w, /scenes/straatwerf-840.webp 840w"
        sizes="(max-width: 620px) 100vw, 610px" alt="" decoding="async"
        onError={event => { event.currentTarget.hidden = true; }}/>}
      {showAll && <SceneWeather cloud={cloud}/>}
      <div className="roomFacade" data-shape={form.shape} data-style={skin.id} data-light={light} data-cloud={cloud} data-season={season} style={{
        "--columns":form.columns, "--facade-wood":skin.accent,
        "--facade-side":side + "%", "--roof-height":(roof.height / 16) + "rem",
        "--roof-outline":`polygon(${roof.points.map(([x,y])=>x+"% "+y+"%").join(", ")})`,
        "--wall-texture":`url(/scenes/wand-${skin.wall}.webp)`,
        "--roof-texture":`url(/scenes/dak-${skin.roof}.webp)`,
      } as CSSProperties}>
        <div className="roomFacadeRoof" aria-hidden="true"/>
        {floors.map(({level, windows}) =>
          <div key={level} className="roomFacadeFloor" role="group" aria-label={level === 0 ? "Begane grond" : "Verdieping " + level}>
            {windows.map((room,index) => {
              if (!room) return <span key={"leeg-"+index} className="roomFacadeSpare" aria-hidden="true"/>;
              const item = windowItems.get(room.windowSlot ?? "");
              return <button key={room.id} type="button" ref={room.id === focusRoom ? focusTarget : undefined}
                aria-label={room.name} aria-description={item ? item.Name + " in het raam" : undefined}
                title={room.name} onClick={() => openRoom(room.id)}>
                <span className="roomFacadeGlazing" aria-hidden="true"/>
                {garden && item && <span className="roomFacadeObject" aria-hidden="true">
                  <PhysicalWindowObject garden={garden} object={item}/>
                </span>}
              </button>;
            })}
          </div>
        )}
        <div className="roomFacadeEntrance" aria-hidden="true"><span/></div>
        <div className="roomFacadeBase" aria-hidden="true"/>
      </div>
    </div>
    {showAll ? <div className="exploreRoomList" aria-label="Kamers">
      {active.map(room => <button key={room.id} type="button" className="option"
        ref={room.id === focusRoom && !visible.has(room.id) ? focusTarget : undefined}
        onClick={() => openRoom(room.id)}>{room.name}</button>)}
    </div> : inside.length > 0 && <details><summary>Overige ruimtes</summary>
      {inside.map(room => <button key={room.id} type="button" onClick={() => openRoom(room.id)}>{room.name}</button>)}
    </details>}
  </div>;
}

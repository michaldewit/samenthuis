import { useContext, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronRight } from "lucide-react";
import { PlantArt } from "./botany";
import { SpeciesArt } from "./collection";
import { plantSnapshot, starterFor, type Garden, type Tend } from "./features/growth";
import type { PhysicalRoom } from "./features/task-object";
import type { Task } from "./features/task-detail";
import catalogue from "../data/taakobjecten.json";
import decor from "../data/planten-en-decor.json";
import { paintedHouse, houseProjection, sharedRooms } from "./houseProjection";
import { interiorID, Neighbourhood, useLight } from "./facade";
import { confirmedOnDay, tasksInPhysicalRoom, useRoomConfirmationTime } from "./roomTasks";
import { SceneTabby } from "./tabby";
import { SceneWeather } from "./sceneWeather";
import { DecorIcon } from "./decorArt";
import { DioramaDecor } from "./dioramaDecor";
import type { House, HouseObject } from "./house";
import { PaintedRoom, placementPoints, roomArt, RoomFinish } from "./paintedRoom";
import { Cutaway, LivingFinish } from "./cutaway";
import { canPlace } from "./placement";
import { angledRoom, completeRoom, MasterFinish, RoomCrop, proefwoningCamera, roomPoint } from "./proefwoning";
import { illustrationRoom, matchingIllustration, referenceMatches, referenceRoom, referenceExterior, exteriorAsset } from "./referenceHouse";
import { ReferenceIllustration } from "./ReferenceIllustration";
import { RoomProp, roomProp } from "./roomProp";
import "./roomScene.css";

const position = ([left, top]: number[]): CSSProperties => ({left: left + "%", top: top + "%"});
const touchSize = 44;
const visibleTargetFits = (point: number[], taken: readonly number[][], width:number, height:number) =>
  taken.every(other=>Math.abs(point[0]-other[0])*width/100>=touchSize || Math.abs(point[1]-other[1])*height/100>=touchSize);
const labelOf = (kind: string) => catalogue.objects.find(object => object.id === kind)?.label ?? "Voorwerp";
function PhysicalWindowObject({ garden, object, painted = false }: { garden: Garden; object: HouseObject; painted?: boolean }) {
  if (object.Kind === "decor") return painted ? <DioramaDecor item={object.Model}/> : <DecorIcon item={object.Model}/>;
  const starter = starterFor(garden, object);
  if (!starter) return <SpeciesArt name={object.Model} level={5}/>;
  const stage = plantSnapshot(garden, starter);
  return <PlantArt seat={starter.Seat} level={stage.level} state={stage.condition?.State}/>;
}

function roomObjects(tasks: readonly Task[], roomID: string) {
  const linked = new Map<string, {id:string; kind:string; label:string; open:number; confirmedAt:number}>();
  for (const task of tasks) {
    const link = task.binding;
    if (link?.roomId !== roomID || !link.objectId || task.status === "cancelled" || task.status === "skipped") continue;
    const item = linked.get(link.objectId) ?? {id:link.objectId, kind:link.kind, label:link.label || labelOf(link.kind),open:0,confirmedAt:0};
    if (task.status === "open" || task.status === "review") item.open++;
    if (task.status === "done") item.confirmedAt = Math.max(item.confirmedAt, task.confirmedAt ?? 0);
    linked.set(item.id, item);
  }
  return linked;
}

function objectMaterial(item:{open:number; confirmedAt:number}, today: string) {
  return item.open===0 && confirmedOnDay(item.confirmedAt,today);
}

const sillDecor = new Set(decor.items.filter(item=>["Raam","Vensterbank"].includes(item.Fit)).map(item=>item.ID));
const fitsSill = (item:HouseObject) => item.Kind==="plant" || sillDecor.has(item.Model);

function fitsRoomPlace(rooms: readonly PhysicalRoom[], house: House, item: HouseObject, slot: string, floors: ReadonlySet<string>) {
  const other = house.Objects.find(object=>object.Slot===slot);
  if (rooms.some(room=>room.windowSlot===slot) && !fitsSill(item)) return false;
  if (other && rooms.some(room=>room.windowSlot===item.Slot) && !fitsSill(other)) return false;
  return canPlace(house,item,slot,floors);
}

function roomDestinations(rooms: readonly PhysicalRoom[], house: House, item: HouseObject, floors: ReadonlySet<string>) {
  return rooms.flatMap(room=>[
    ...(room.windowSlot ? [{id:room.windowSlot,label:"Plantplek"}] : []),
    ...(room.places ?? []),
  ].filter(place=>fitsRoomPlace(rooms,house,item,place.id,floors)).map(place=>({...place,room:room.name})));
}

export default function RoomScene({room, tasks, selected, pick, garden, tend, pending, placementWaiting, cloud, showCat, physicalFloors, physicalRooms, paintedPilot, masterCamera, useAngledRoom, illustration, today}: {
  room: PhysicalRoom;
  tasks: readonly Task[];
  selected?: string;
  pick: (id?: string) => void;
  garden?: Garden;
  tend: Tend;
  pending: boolean;
  placementWaiting: boolean;
  cloud?: string;
  showCat?: boolean;
  physicalFloors: ReadonlySet<string>;
  physicalRooms: readonly PhysicalRoom[];
  paintedPilot?: boolean;
  masterCamera?: string;
  useAngledRoom?:boolean;
  illustration?:boolean;
  today:string;
}) {
  const [missing, setMissing] = useState(false);
  const sceneImage = useRef<HTMLDivElement>(null);
  const [artSize, setArtSize] = useState({width:320,height:240});
  useEffect(()=>{
    const element = sceneImage.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry])=>{
      const {width,height} = entry.contentRect;
      if (width && height) setArtSize(old=>old.width===width && old.height===height ? old : {width,height});
    });
    observer.observe(element);
    return ()=>observer.disconnect();
  },[missing]);
  const [selectedPlaceId, selectPlace] = useState("");
  const [choice, setChoice] = useState("");
  const [offerID, setOfferID] = useState("");
  const [move, setMove] = useState<{item:HouseObject; revision:number; destination:string}>();
  const moveButton = useRef<HTMLButtonElement>(null);
  const light = useLight();
  const home=useContext(Neighbourhood);
  const {asset,scene} = roomArt(room.kind);
  const [failedAngle,setFailedAngle]=useState(false);
  const angle = masterCamera && useAngledRoom && !failedAngle ? angledRoom(room.kind,masterCamera.startsWith("gezinsrijhuis-")) : undefined;
  const [failedReference,setFailedReference]=useState<string>();
  const roomReference=masterCamera && home?.physical &&
    referenceMatches(home.physical,paintedHouse(home.physical)?.id ?? "",interiorID(home.facade)) ? referenceRoom(masterCamera) : undefined;
  const reference=roomReference && roomReference.detail.asset!==failedReference ? roomReference : undefined;
  const pack=illustration && home?.physical ? matchingIllustration(home.physical) : undefined;
  const physical=pack ? home?.physical?.rooms.find(item=>item.id===room.id) : undefined;
  const drawing=pack && physical && pack.id!==failedReference ? illustrationRoom(pack,physical) : undefined;
  const camera = drawing ?? reference ?? angle ?? completeRoom(proefwoningCamera(masterCamera ?? ""));
  const livingShell = paintedPilot && !camera && room.kind==="woonkamer";
  const source = livingShell ? {...scene,glass:"polygon(10% 32%,20% 37%,20% 66%,10% 70%)",plant:[18,69],
    points:{zitbank:[47,80],salontafel:[56,83],eettafel:[65,78]}} : scene;
  const points: Record<string, number[]> = camera ?
    Object.fromEntries(Object.entries(camera.objects).map(([id,point])=>[id,roomPoint(camera,point)])) : source?.points ?? {};
  const linked = roomObjects(tasks,room.id);
  const all = [...linked.values()];
  const recentAfter = useRoomConfirmationTime(all.map(item => item.confirmedAt));
  if (!source) return null;
  const confirmed = (item: typeof all[number]) => item.confirmedAt > 0 && item.confirmedAt > recentAfter;
  const isOpen = (task: Task) => task.status === "open" || task.status === "review";
  const materialAt = (item: typeof all[number]) => objectMaterial(item,today) ? (camera ? camera.materials : source.materials)?.[item.kind] : undefined;
  const house = garden?.Visible ? garden.House : undefined;
  const places = house ? [
    ...(room.windowSlot ? [{ id:room.windowSlot, point:camera ? roomPoint(camera,camera.plant) : source.plant, label:"Plantplek", window:true, floor:false }] : []),
    ...(room.places ?? []).map(place => ({id:place.id,point:camera ? (camera.places[place.anchor] ? roomPoint(camera,camera.places[place.anchor]) : undefined) : livingShell ? (place.floor ? [74,84] : [72,67]) : placementPoints[place.anchor],label:place.label,window:false,floor:!!place.floor})),
  ] : [];
  const shop = garden?.Visible ? garden.Shop : undefined;
  const decorationOffers = house && shop && garden ? shop.Catalogue.flatMap(offer => {
    const owned = house.Objects.find(item => item.Model === offer.ID && item.Kind === "decor" && item.Seat === garden.Seat);
    const sample: HouseObject = {
      ID: "", Name: offer.Name, Kind: "decor", Model: offer.ID, Slot: "", Seat: garden.Seat,
      FloorFurniture: decor.floorFurniture.includes(offer.ID),
    };
    const targets = places.filter(place => place.point &&
      (place.window ? sillDecor.has(offer.ID) :
        offer.Fit.toLowerCase() === room.kind && place.floor === Boolean(sample.FloorFurniture)) &&
      (owned?.Slot === place.id || fitsRoomPlace(physicalRooms, house, owned ?? sample, place.id, physicalFloors)));
    return targets.length ? [{offer, owned, targets}] : [];
  }) : [];
  const offer = decorationOffers.find(entry=>entry.offer.ID===offerID);
  const [previewPlace, setPreviewPlace] = useState("");
  const target = offer?.targets.find(place=>place.id===previewPlace) ?? offer?.targets[0];
  const occupant = house?.Objects.find(item=>item.Slot===target?.id);
  const blockedTarget = !!occupant && occupant.ID!==offer?.owned?.ID;
  const propAt = (model:string, id:string) =>
    roomProp(model, reference?.detail.asset, room.kind, id.split(":").at(-1) ?? "");
  const previewProp = offer && target && !occupant ? propAt(offer.offer.ID,target.id) : undefined;
  const taken: number[][] = [];
  function fitPoint(point?: number[]) {
    if (!point || !visibleTargetFits(point,taken,artSize.width,artSize.height)) return false;
    taken.push(point);
    return true;
  }
  const picturePlaces = places.filter(place=>taken.length<3 && fitPoint(place.point));
  const known = new Set<string>();
  const illustrated = all.filter(item => {
    const key = points[item.kind]?.join(",");
    if (!key || known.has(key)) return false;
    known.add(key);
    return true;
  });
  const onPicture = illustrated.filter(item=>taken.length<5 && fitPoint(points[item.kind]));
  const selectedPlace = places.find(place => place.id === selectedPlaceId);
  const placed = house?.Objects.find(item => item.Slot === selectedPlaceId);
  const destinations = house && move ? roomDestinations(physicalRooms,house,move.item,physicalFloors) : [];
  const displaced = house?.Objects.find(item=>item.Slot===move?.destination);
  const stale = move && (house?.Version!==move.revision || placed?.ID!==move.item.ID);
  const finishMove = () => {
    setMove(undefined);
    requestAnimationFrame(()=>moveButton.current?.focus({preventScroll:true}));
  };
  const starter = garden && starterFor(garden,placed);
  const stage = starter && garden && plantSnapshot(garden,starter);
  const options = house && selectedPlace ? house.Objects.filter(item =>
    (!item.Seat || item.Seat === garden?.Seat) &&
    fitsRoomPlace(physicalRooms,house,item,selectedPlace.id,physicalFloors)) : [];
  const plantOnly = selectedPlace?.window && options.every(item=>item.Kind==="plant");
  const togglePlace = (id: string) => {
    if (move) {
      if (!stale && destinations.some(place=>place.id===id)) setMove({...move,destination:id});
      return;
    }
    setChoice("");
    selectPlace(current=>current === id ? "" : id);
  };
  const placeButton = (place: typeof places[number], onImage: boolean) => {
    const occupant = house?.Objects.find(item=>item.Slot===place.id);
    const registered = occupant && propAt(occupant.Model, place.id);
    const name = occupant?.Name || place.label;
    const available = !move || (!stale && destinations.some(target=>target.id===place.id));
    const imageStyle = onImage ? position(place.point!) : undefined;
    if (imageStyle && camera && artSize.width>0) {
      Object.assign(imageStyle,{"--room-prop-size":artSize.width*(camera.propWidth ?? 440/camera.frame[2])/100+"px"});
    }
    return <button key={place.id} type="button" className={onImage ? "roomPlant" : undefined} data-placed={!!occupant}
      style={imageStyle} aria-label={name} disabled={!available}
      aria-description={occupant ? place.label : undefined}
      aria-expanded={move ? undefined : selectedPlaceId===place.id} aria-pressed={move ? move.destination===place.id : undefined} onClick={()=>togglePlace(place.id)}>
      {onImage ? occupant && garden ? (registered ? <RoomProp key={registered.id} prop={registered} width={artSize.width}/> : <PhysicalWindowObject garden={garden} object={occupant} painted={!!camera}/>) :
        <i className="roomPlaceRing" aria-hidden="true"/> : name}
    </button>;
  };
  const cameraMaterials = [...new Map(all.flatMap(item=>{
    const material = materialAt(item);
    return material ? [[item.kind,{...material,kind:item.kind}] as const] : [];
  })).values()];
  const cameraGlass = camera && camera.glass.length ?
    "polygon("+camera.glass.map(point=>roomPoint(camera,point).map(value=>value+"%").join(" ")).join(",")+")" : undefined;
  const glazing = camera ? cameraGlass : source.glass;
  const outside = ["balkon","tuin","terras"].includes(room.kind);
  const selectedItem = selected ? linked.get(selected) : undefined;
  const showLight = all.some(confirmed) && !tasksInPhysicalRoom(tasks, room.id, room.legacyId).some(isOpen);
  return <section className="roomScene" aria-label={"Kamerbeeld " + room.name}>
    {!missing && <div ref={sceneImage} className="roomSceneArt" data-confirmed={showLight} data-light={light} data-cloud={cloud}>
      {camera ? <>
        <RoomCrop key={drawing?.master?.asset ?? reference?.detail.asset ?? (angle ? "angle" : "overview")} camera={camera} projection={!!(drawing || reference || angle)}
          onError={()=>drawing && pack ? setFailedReference(pack.id) : reference ? setFailedReference(reference.detail.asset) : angle ? setFailedAngle(true) : setMissing(true)}/>
        <MasterFinish room={camera} materials={cameraMaterials}/>
      </> : <>
        <PaintedRoom asset={livingShell?"woonkamer-casco":asset} onError={() => setMissing(true)}/>
        {livingShell ? <LivingFinish/> : <RoomFinish clip={source.finish}/>}
      </>}
      {(outside || glazing) && <SceneWeather cloud={cloud} clip={glazing}/>}
      {garden?.Visible && showCat && (camera ?
        camera.cat && <span className="masterRoomCat" style={{...position(roomPoint(camera,camera.cat)),width:camera.catWidth && camera.catWidth+"%",translate:reference?"-50% -89%":undefined}}><SceneTabby/></span> :
        <SceneTabby className="roomTabby" pose={pending ? undefined : garden.Climate?.Cat?.Pose}/>)}
      {!camera && illustrated.map(item=>{
        const finish = materialAt(item);
        return finish && <svg key={item.id} className="roomMaterial" viewBox="0 0 100 100"
          data-kind={item.kind} aria-hidden="true">
          <path d={finish.panel} fill={finish.color} opacity=".64"/>
          <path d={finish.grain} stroke="#e6d6b3" strokeWidth=".32" strokeLinecap="round" fill="none" opacity=".6"/>
        </svg>;
      })}
      {onPicture.filter(item=>confirmed(item) && !materialAt(item)).map(item => <svg key={item.id} className="roomPropConfirmation"
        style={position(points[item.kind])} viewBox="0 0 74 74" aria-hidden="true" data-kind={item.kind}>
        <path className="roomPropTrace" d="M7 55q24 7 59-10"/>
        <path d="M55 16l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z M64 11l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5Z"/>
      </svg>)}
      {onPicture.map(item => <button key={item.id} type="button" className="roomRing" style={position(points[item.kind])}
        aria-label={item.label + ", " + item.open + " open beurten"} aria-pressed={selected === item.id}
        data-confirmed={confirmed(item)} onClick={() => pick(item.id)}><i aria-hidden="true"/></button>)}
      {target?.point && previewProp &&
        <span className="roomPropPreview" aria-hidden="true" style={position(target.point)}>{<RoomProp key={previewProp.id} prop={previewProp} width={artSize.width} preview/>}</span>}
      {picturePlaces.map(place=>placeButton(place,true))}
    </div>}
    {all.some(item=>item.open && (missing || !onPicture.includes(item))) && <div className="roomObjectChips" aria-label="Voorwerpen met open taken">
      {all.filter(item=>item.open && (missing || !onPicture.includes(item))).slice(0,5).map(item=>
        <button key={item.id} type="button" aria-pressed={item.id===selected} onClick={()=>pick(item.id)}>
          {item.label} · {item.open}
        </button>)}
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
    {places.length>0 && <details className="roomPlacementList" open={missing || undefined} onToggle={event=>{if (!event.currentTarget.open) setOfferID("");}}>
      <summary>Inrichting</summary>
      {shop && decorationOffers.length>0 && <>
        <label>Decoratie
          <select value={offer?.offer.ID ?? ""} onChange={event=>{setOfferID(event.target.value);setPreviewPlace("");}}>
            <option value="">Bekijk decoratie</option>
            {decorationOffers.map(({offer:item,owned})=><option key={item.ID} value={item.ID}>
              {item.Name} · {owned ? owned.Slot ? "In bezit · geplaatst" : "In bezit · opslag" :
                house?.Objects.some(object=>object.Model===item.ID && object.Slot && places.some(place=>place.id===object.Slot))
                  ? "Geplaatst in deze kamer" : `${item.Cost} zaden`}
            </option>)}
          </select>
        </label>
        {offer && target && <div className="roomPlantMenu">
          <strong>{offer.offer.Name}</strong>
          <label>Geschikte plek
            <select value={target.id} onChange={event=>setPreviewPlace(event.target.value)}>
              {offer.targets.map(place=><option key={place.id} value={place.id}>{place.label}</option>)}
            </select>
          </label>
          {offer.owned && <small>{offer.owned.Slot ? "Persoonlijk bezit · geplaatst" : "Persoonlijk bezit · in opslag"}</small>}
          {blockedTarget ? <small role="status">
            {occupant!.Model===offer.offer.ID && occupant!.Seat!==garden?.Seat && occupant!.Seat!==0
              ? "Geplaatst door je huisgenoot"
              : `Plek bezet door ${occupant!.Name}`}
          </small> : offer.owned ? <button type="button" onClick={()=>{selectPlace(target.id);setChoice(offer.owned!.ID);setOfferID("");}}>
            {offer.owned.Slot===target.id ? "Bekijk geplaatste decoratie" : "Kies deze plek"}
          </button> : <>
            <small>Op slot · {offer.offer.Cost} zaden · Jouw saldo: {shop.Personal.Available}</small>
            <button type="button" disabled={pending || shop.Personal.Available<offer.offer.Cost}
              onClick={()=>void tend("decor",offer.offer.ID,1,{})}>
              {shop.Personal.Available<offer.offer.Cost ? "Onvoldoende zaden" : `Speel vrij · ${offer.offer.Cost} zaden`}
            </button>
          </>}
        </div>}
      </>}
      {places.map(place=>placeButton(place,false))}
    </details>}
    {house && move && <form className="roomPlantMenu" onSubmit={event=>{
      event.preventDefault();
      if (stale || pending || !destinations.some(place=>place.id===move.destination)) return;
      void tend("homeMove",move.item.ID,move.revision,{Title:move.destination}).then(finishMove);
    }}>
      <strong>{move.item.Name}</strong>
      {stale ? <p role="status">De inrichting is gewijzigd. Open Verplaatsen opnieuw.</p> :
        destinations.length ? <>
          <label>Nieuwe plek
            <select value={move.destination} onChange={event=>setMove({...move,destination:event.target.value})} required autoFocus>
              <option value="">Kies een plek</option>
              {destinations.map(place=><option key={place.id} value={place.id}>{place.room} · {place.label}</option>)}
            </select>
          </label>
          {displaced && <small>Wisselt van plek met {displaced.Name}.</small>}
          <button disabled={!move.destination || pending}>{displaced?"Wissel van plek":"Verplaats naar deze plek"}</button>
        </> : <p>Er is geen passende andere plek.</p>}
      <button type="button" className="roomMoveCancel" onClick={finishMove}>{stale?"Sluiten":"Terug naar deze plek"}</button>
    </form>}
    {house && selectedPlace && !move && <form className="roomPlantMenu" onSubmit={event => {
      event.preventDefault();
      if (options.some(item=>item.ID===choice) && !pending) void tend("homeMove", choice, house.Version, {Title:selectedPlace.id}).then(() => setChoice(""));
    }}>
      <strong>{placed?.Name || selectedPlace.label}</strong>
      {placementWaiting && <p role="status">Verplaatsing wacht op synchronisatie.</p>}
      {stage && <span>{stage.summary}</span>}
      {options.length > 0 && <>
        <label>{plantOnly ? "Plant kiezen" : "Voorwerp kiezen"}
          <select value={choice} onChange={event => setChoice(event.target.value)} required>
            <option value="">{plantOnly ? "Kies een plant" : "Kies een voorwerp"}</option>
            {options.map(item => <option value={item.ID} key={item.ID}>{item.Name}</option>)}
          </select>
        </label>
        <button disabled={!choice || pending}>{placed ? plantOnly ? "Wissel van plant" : "Wissel van voorwerp" : "Plaats in deze kamer"}</button>
      </>}
      {placed && (!placed.Seat || placed.Seat === garden?.Seat) && <>
        <button type="button" ref={moveButton} disabled={pending}
          onClick={()=>setMove({item:placed,revision:house.Version,destination:""})}>Verplaatsen</button>
        <button type="button" disabled={pending}
          onClick={() => void tend("homeMove", placed.ID, house.Version, {Title:"opslag"})}>Naar opslag</button>
      </>}
      {house.Undo && <button type="button" disabled={pending} onClick={() => void tend("homeUndo", house.Undo, house.Version, {})}>Verplaatsing ongedaan maken</button>}
    </form>}
  </section>;
}

// The pilot floor selector uses a shape/grid projection. Painted façade skins
// can replace these layers without changing the room instances or buttons.
export function RoomFacade({layout, openRoom, cloud, focusRoom, garden, tasks, today, showAll = false, cutaway, onOpenCutaway, illustration, onIllustration, storey, onStorey}: {
  layout: import("./features/household-layout").HouseholdLayout;
  openRoom:(id:string)=>void;
  cloud?: string;
  focusRoom?: string;
  garden?: Garden;
  tasks?: readonly Task[];
  today?: string;
  cutaway?:boolean;
  onOpenCutaway?:()=>void;
  illustration?:boolean;
  onIllustration?:()=>void;
  storey?:number|"all";
  onStorey?:(level:number|"all")=>void;
  showAll?: boolean;
}) {
  const light = useLight();
  const season = useContext(Neighbourhood)?.season;
  const model = houseProjection(layout);
  const { form, skin, roof, side, rooms: active, visible, floors } = model;
  const [missingHouse,setMissingHouse] = useState<string>();
  const exterior = showAll && onOpenCutaway ? referenceExterior(model) : undefined;
  const exteriorPhoto = !cutaway && !illustration && exterior && exterior.id!==missingHouse ? exterior : undefined;
  const candidate=showAll && onOpenCutaway ? paintedHouse(model) : undefined;
  const sceneKey=candidate && candidate.id+":"+(cutaway?"open":"gesloten");
  const pilot=sceneKey!==missingHouse ? candidate : undefined;
  const cameras = sharedRooms(pilot,model);
  const roomMaterials = (levelView=false) => cutaway && today && tasks ?
    [...new Map([...cameras].flatMap(([id,key])=>{
      const room=active.find(room=>room.id===id);
      if (levelView && room?.level!==0) return [];
      const materials = proefwoningCamera(levelView ? (room?.kind ?? "") : key)?.materials;
      if (!materials) return [];
      return [...roomObjects(tasks,id).values()].flatMap(item=>{
        const layer = materials[item.kind];
        return layer && objectMaterial(item,today) ? [[item.kind,{...layer,kind:item.kind}] as const] : [];
      });
    })).values()] : [];
  const drawing=showAll && onIllustration ? matchingIllustration(model) : undefined;
  const illustrated=drawing && illustration;
  const isAlternate = (id:string) => !visible.has(id) || pilot || illustrated || exteriorPhoto;
  const inside = active.filter(room => !visible.has(room.id));
  const progress = tasks ? new Map(active.map(room => {
    const related = tasksInPhysicalRoom(tasks,room.id,room.legacyId);
    const open = related.filter(task=>task.status==="open" || task.status==="review").length;
    const confirmedAt = related.reduce((at,task)=> task.status==="done" ? Math.max(at,task.confirmedAt ?? 0) : at,0);
    return [room.id,{open,confirmedAt}] as const;
  })) : undefined;
  const recentAfter = useRoomConfirmationTime(progress ? [...progress.values()].map(item=>item.confirmedAt) : []);
  const roomProgress = (id:string) => {
    const work = progress?.get(id);
    return work?.open ? "open" : work?.confirmedAt && work.confirmedAt > recentAfter ? "confirmed" : "quiet";
  };

  const windowItems = new Map(garden?.Visible ? garden.House?.Objects.filter(item=>item.Slot.startsWith("v:")).map(item=>[item.Slot, item]) : []);
  const focusTarget = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!focusRoom) return;
    const frame = requestAnimationFrame(() => focusTarget.current?.focus({ preventScroll: true }));
    return () => cancelAnimationFrame(frame);
  }, [focusRoom,cutaway,illustration]);
  const schematic = exterior && !illustrated && !exteriorPhoto;
  const roomButton = (room:typeof active[number], alternate:boolean) => <button key={room.id} type="button" className="option"
    ref={room.id === focusRoom && alternate ? focusTarget : undefined}
    onClick={() => openRoom(room.id)}>{room.name}</button>;
  if (schematic) return <section aria-labelledby="schematic-layout" className="roomFacadePicker">
    <h3 id="schematic-layout">Schematische indeling</h3>
    <div className="exploreRoomList schematicRooms" aria-label="Kamers">
      {[...floors.map(({level})=>level).reverse(),-1].map(level=>{
        const rooms=active.filter(room=>room.level===level);
        if (!rooms.length) return null;
        const label=level===-1 ? "Buiten" : level===0 ? "Begane grond" : "Verdieping "+level;
        return <div key={level} role="group" aria-label={label}>
          <h4>{label}</h4>
          <div className="schematicRoomButtons">{rooms.map(room=>roomButton(room,true))}</div>
        </div>;
      })}
    </div>
  </section>;
  return <div className="roomFacadePicker" data-cloud={cloud} data-light={light}>
    {drawing && illustrated ? <ReferenceIllustration key={drawing.id} pack={drawing} model={model} storey={storey}
      onStorey={onStorey} onRoom={openRoom} progress={roomProgress}/> : exteriorPhoto ? <div className="referenceExterior">
      <img src={exteriorAsset(exteriorPhoto.id,640)} alt={form.label+" · "+skin.label} decoding="async"
        data-reference-exterior={exteriorPhoto.id} sizes="(max-width: 620px) 100vw, 540px"
        srcSet={exteriorPhoto.widths.map(width=>exteriorAsset(exteriorPhoto.id,width)+" "+width+"w").join(", ")}
        onError={()=>setMissingHouse(exteriorPhoto.id)}/>
      <button type="button" className="option" onClick={onOpenCutaway}>Bekijk binnen</button>
    </div> : pilot ? <Cutaway model={model} shell={pilot} open={!!cutaway} onOpen={onOpenCutaway!} onRoom={openRoom}
      failed={()=>setMissingHouse(sceneKey)} sky={cloud} light={light} cat={garden?.Visible} materials={roomMaterials()} storey={storey} onStorey={onStorey} storeyMaterials={roomMaterials(true)}
      progress={roomProgress} plant={(room,layer,frame,propWidth)=>{
        if (!garden) return null;
        const camera = proefwoningCamera(cameras.get(room.id) ?? "");
        if (camera) {
          const anchors = [{id:room.windowSlot,point:layer?.plant ?? camera.cutawayPlant ?? camera.plant},
            ...(room.places ?? []).map(place=>({id:place.id,point:(layer ?? camera).places[place.anchor]}))];
          return anchors.map(({id,point})=>{
            const item = id && windowItems.get(id);
            return item && point ? <span key={item.ID} className="masterProp" aria-hidden="true"
              style={frame ? {...position([100*(point[0]-frame[0])/frame[2],100*(point[1]-frame[1])/frame[3]]),
                width:4400/frame[2]+"%"} : {...position([...point]),width:propWidth && propWidth+"%"}}><PhysicalWindowObject garden={garden} object={item} painted/></span> : null;
          });
        }
        const placements = [room.windowSlot,...(room.places ?? []).map(place=>place.id)];
        return <span className="dollhouseProps" aria-hidden="true">{placements.map(id=>{
          const item = id && windowItems.get(id);
          return item ? <PhysicalWindowObject key={item.ID} garden={garden} object={item}/> : null;
        })}</span>;
      }}/> : <div className={showAll ? "exploreLot" : undefined}>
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
              const work = progress?.get(room.id);
              const status = roomProgress(room.id);
              const description = [item && item.Name + " in het raam",
                work?.open ? work.open + (work.open===1 ? " open beurt" : " open beurten") :
                status==="confirmed" ? "Beurt afgerond" : ""].filter(Boolean).join(" · ");
              return <button key={room.id} type="button" ref={room.id === focusRoom ? focusTarget : undefined}
                aria-label={room.name} aria-description={description || undefined} data-room-progress={showAll ? status : undefined}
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
    </div>}
    {drawing && !illustrated && !cutaway && <button type="button" className="option illustrationEntry"
      onClick={onIllustration}>{exterior ? "Bekijk alternatieve doorsnede" : "Bekijk getekende doorsnede"}</button>}
    {showAll ? <div className="exploreRoomList" aria-label="Kamers">
      {active.map(room => roomButton(room,!!isAlternate(room.id)))}
    </div> : inside.length > 0 && <details><summary>Overige ruimtes</summary>
      {inside.map(room => <button key={room.id} type="button" onClick={() => openRoom(room.id)}>{room.name}</button>)}
    </details>}
  </div>;
}

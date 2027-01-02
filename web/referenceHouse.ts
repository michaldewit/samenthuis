import painted from "./reference-scenes.json";
import facadeReferences from "./facade-references.json";
import illustrationCatalogue from "./reference-illustrations.json";
import type { HouseProjection } from "./houseProjection";
import type { RoomCamera } from "./proefwoning";

type Point = readonly number[];
type RoomAnchors = {
  target: Point; plant: Point; cat?: Point;
  places: Record<string,Point>; objects?: Readonly<Record<string,Point|undefined>>; glass?: Point[];
};
type SourcePlate = {crop: Point; width: number; rooms: readonly string[]; lights?: readonly Point[]};
const masterRooms: Readonly<Record<string,RoomAnchors>> = painted.rooms;

const plates: Readonly<Record<string,SourcePlate | undefined>> = painted.plates;

export function referenceMatches(model: HouseProjection, shell: string, interior: string) {
  if (shell !== painted.shell || interior !== painted.interior) return false;
  return (["lower","upper"] as const).every((view,level)=>
    painted.plates[view].rooms.every(kind=>
      model.rooms.filter(room=>room.level===level && room.kind===kind).length===1));
}

function coordinates([left,top,width,height]: Point) {
  return ([x,y]: Point) => [100*(x-left)/width,100*(y-top)/height];
}

function projectRoom(room: RoomAnchors, frame: Point) {
  const point=coordinates(frame);
  const put=(points: Readonly<Record<string,Point|undefined>> = {})=>Object.fromEntries(
    Object.entries(points).flatMap(([key,value])=>value ? [[key,point(value)]] : []));
  return {
    target:point(room.target), plant:point(room.plant), cat:room.cat && point(room.cat),
    places:put(room.places), objects:put(room.objects), glass:room.glass?.map(point) ?? [],
  };
}

function referencePlate(view: string) {
  const plate = plates[view];
  if (!plate) return;
  const [,,width,height] = plate.crop;
  const point = coordinates(plate.crop);
  const rooms=Object.fromEntries(plate.rooms.map(kind=>[kind,projectRoom(masterRooms[kind],plate.crop)]));
  return {
    asset:painted.id+"-"+view, width:plate.width, height:Math.round(plate.width*height/width), rooms, propWidth:3200/width, catWidth:3400/width,
    lights:plate.lights?.map(([x,y,w,h])=>[...point([x,y]),100*w/width,100*h/height]),
  };
}

export function referenceSection(level: number | "all" | "closed") {
  return referencePlate(level==="closed" ? "closed" : level==="all" ? "open" : level===0 ? "lower" : "upper");
}

export function referenceRoom(kind: string): (RoomCamera & Required<Pick<RoomCamera,"detail">>) | undefined {
  const plate = referencePlate(kind);
  const room = plate?.rooms[kind];
  if (!plate || !room) return;
  const height = 100*plate.height/plate.width;
  const point = ([x,y]: Point) => [x,y*height/100];
  return {
    frame:[0,0,100,height], floor:"", target:point(room.target), plant:point(room.plant),
    propWidth:plate.propWidth, catWidth:plate.catWidth,
    cat:room.cat && point(room.cat), glass:room.glass.map(point),
    places:Object.fromEntries(Object.entries(room.places).map(([key,value])=>[key,point(value)])),
    objects:Object.fromEntries(Object.entries(room.objects).map(([key,value])=>[key,point(value)])),
    detail:{asset:plate.asset,width:plate.width,height:plate.height}, unmask:true,
  };
}


export function referenceMiniature() {
  const point=coordinates(painted.plates.closed.crop);
  const windows: Record<string,Point> = {
    woonkamer:point([146,531]), keuken:point([687,532]), slaapkamer:point([146,368]), hal:point([505,438]),
  };
  return {path:`/scenes/${painted.id}-mini-${painted.miniature.width}.webp`, windows};
}

type IllustrationRoom = Omit<RoomAnchors,"places"> & {crop:Point};
type Illustration = {
  id:string; dwelling:string; widths:readonly number[]; levels:readonly (readonly string[])[];
  overview:Point; storeys:readonly Point[]; rooms:Readonly<Record<string,IllustrationRoom|undefined>>;
};
const illustrations: readonly Illustration[] = illustrationCatalogue;

export function matchingIllustration(model: HouseProjection) {
  return illustrations.find(pack=>pack.dwelling===model.form.id && pack.levels.length===model.floors.length &&
    pack.levels.every((kinds,level)=>kinds.every(kind=>
      model.rooms.filter(room=>room.level===level && room.kind===kind).length===1)));
}

export function illustrationView(pack: Illustration, level: number | "all") {
  const crop=level==="all" ? pack.overview : pack.storeys[level];
  const kinds=level==="all" ? pack.levels.flat() : pack.levels[level];
  const point=coordinates(crop);
  return {
    master:{asset:pack.id+"-master",widths:pack.widths,crop},
    rooms:Object.fromEntries(kinds.map(kind=>[kind,point(pack.rooms[kind]!.target)])),
  };
}

export function illustrationRoom(pack: Illustration, room: {kind:string;level:number}): RoomCamera | undefined {
  const source=pack.rooms[room.kind];
  if (!source || !pack.levels[room.level]?.includes(room.kind)) return;
  const [,,width,height]=source.crop;
  const scene=projectRoom({...source,places:{}},source.crop);
  const h=100*height/width;
  const position=([x,y]: Point)=>[x,y*h/100];
  return {
    frame:[0,0,100,h], plant:position(scene.plant), target:position(scene.target),
    objects:Object.fromEntries(Object.entries(scene.objects).map(([id,p])=>[id,position(p)])),
    places:{}, glass:[], floor:"", propWidth:3200/width,
    master:{asset:pack.id+"-master",widths:pack.widths,crop:source.crop},
  };
}

export type MasterCrop = ReturnType<typeof illustrationView>["master"];

export function referenceExterior(model: HouseProjection) {
  return facadeReferences.exteriors.find(entry => entry.dwelling===model.form.id &&
    entry.skin===model.skin.id && entry.levels.includes(model.floors.length));
}

export function exteriorAsset(id:string, width:number) {
  return `/scenes/${id}-${width}.webp`;
}

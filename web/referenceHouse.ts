import painted from "./reference-scenes.json";
import type { HouseProjection } from "./houseProjection";
import type { RoomCamera } from "./proefwoning";

type Point = readonly number[];
type RoomAnchors = {
  target: Point; plant: Point; cat?: Point;
  places: Record<string,Point>; objects?: Record<string,Point>; glass?: Point[];
};
type SourcePlate = {crop: Point; width: number; rooms: Record<string,RoomAnchors>; lights?: readonly Point[]};

const plates: Readonly<Record<string,SourcePlate | undefined>> = painted.plates;

export function referenceMatches(model: HouseProjection, shell: string, interior: string) {
  if (shell !== painted.shell || interior !== painted.interior) return false;
  return (["lower","upper"] as const).every((view,level)=>
    Object.keys(painted.plates[view].rooms).every(kind=>
      model.rooms.filter(room=>room.level===level && room.kind===kind).length===1));
}

function referencePlate(view: string) {
  const plate = plates[view];
  if (!plate) return;
  const [left,top,width,height] = plate.crop;
  const point = ([x,y]: Point) => [100*(x-left)/width,100*(y-top)/height];
  const put = (points: Record<string,Point> = {}) =>
    Object.fromEntries(Object.entries(points).map(([key,value])=>[key,point(value)]));
  const rooms = Object.fromEntries(Object.entries(plate.rooms).map(([kind,room])=>[kind,{
    target:point(room.target), plant:point(room.plant), cat:room.cat && point(room.cat),
    places:put(room.places), objects:put(room.objects), glass:room.glass?.map(point) ?? [],
  }]));
  return {
    asset:painted.id+"-"+view, width:plate.width, height:Math.round(plate.width*height/width), rooms,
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
    cat:room.cat && point(room.cat), glass:room.glass.map(point),
    places:Object.fromEntries(Object.entries(room.places).map(([key,value])=>[key,point(value)])),
    objects:Object.fromEntries(Object.entries(room.objects).map(([key,value])=>[key,point(value)])),
    detail:{asset:plate.asset,width:plate.width,height:plate.height}, unmask:true,
  };
}

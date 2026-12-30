import { useContext } from "react";
import { interiorID, interiors, Neighbourhood } from "./facade";
import scenes from "./scenes.json";
import "./paintedRoom.css";

export type MaterialLayer = { panel:string; grain:string; color:string };
type RoomArt = { materials?:Readonly<Record<string,MaterialLayer>>; glass?:string; finish?:string; plant:number[]; points:Record<string,number[]> };
const art: Readonly<Record<string, RoomArt>> = scenes.rooms;
const aliases: Readonly<Record<string, string>> = scenes.aliases;
export const placementPoints: Readonly<Record<string,number[]>> = scenes.placement;

export function roomArt(kind:string) {
  const asset = aliases[kind] ?? kind;
  return { asset, scene: art[asset] };
}

export function PaintedRoom({asset, onError}: {asset:string; onError:()=>void}) {
  return <img src={`/scenes/${asset}-400.webp`} srcSet={`/scenes/${asset}-400.webp 400w, /scenes/${asset}-800.webp 800w`}
    sizes="(max-width: 520px) 96vw, 590px" width="400" height="400" alt="" onError={onError}/>;
}

export function RoomFinish({clip}: {clip?:string}) {
  const style = interiorID(useContext(Neighbourhood)?.facade);
  if (!clip || style==="basis") return null;
  return <span className="paintedFinish" aria-hidden="true" data-room-interior={style}
    style={{clipPath:clip,backgroundColor:interiors[style].fabric}}/>;
}

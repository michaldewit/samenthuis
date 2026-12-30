import { useContext, useId, type CSSProperties } from "react";
import cameras from "./proefwoning-camera.json";
import { interiorID, interiors, Neighbourhood } from "./facade";

type Point = readonly number[];
type MaterialFinish = {panel:string; grain:string; color:string; opacity?:number; grainOpacity?:number};
type RoomCamera = {
  frame: Point;
  target: Point;
  plant: Point;
  places: Readonly<Record<string, Point>>;
  objects: Readonly<Record<string, Point>>;
  glass: readonly Point[];
  floor: string;
  rug?: string;
  materials?: Readonly<Record<string,MaterialFinish>>;
};
const rooms: Readonly<Record<string,RoomCamera | undefined>> = cameras.rooms;
export const proefwoningCamera = (kind: string) => rooms[kind];

export function roomPoint(camera: RoomCamera, [x,y]: Point): number[] {
  const [left, top, width, height] = camera.frame;
  return [100*(x-left)/width,100*(y-top)/height];
}

export function RoomCrop({camera,onError}:{camera:RoomCamera; onError:()=>void}) {
  const [left,top,width,height] = camera.frame;
  return <div className="roomCrop" style={{aspectRatio:width+"/"+height}} data-shared-camera>
    <img src="/scenes/proefwoning-open-880.webp" alt="" onError={onError} style={{
      width:10000/width+"%", height:"auto", maxWidth:"none",
      position:"absolute", left:-100*left/width+"%", top:-100*top/height+"%",
    } as CSSProperties}/>
  </div>;
}

// The master layer is shared by the full house and the rectangular room view.
export function MasterFinish({room, materials=[]}: {
  room?: RoomCamera;
  materials?: ReadonlyArray<MaterialFinish & {kind:string}>;
}) {
  const pattern = useId();
  const style = interiorID(useContext(Neighbourhood)?.facade);
  const visible = room ? [room] : Object.values(cameras.rooms) as RoomCamera[];
  return <svg className="masterFinish" viewBox={room?.frame.join(" ") ?? "0 0 100 100"}
    aria-hidden="true" data-room-interior={style} preserveAspectRatio="none">
    <defs><pattern id={pattern} width="2.1" height="1.2" patternUnits="userSpaceOnUse" patternTransform="matrix(1 .13 -.16 .68 0 0)">
      <path d="M0 0h2.1v1.2H0Z" fill="#343032"/>
      <path d="M-.4 .25.55.8l1-.55 1 .55M-.4-.35.55.2l1-.55 1 .55" fill="none" stroke="#9a8d84" strokeWidth=".09"/>
    </pattern></defs>
    {visible.map((camera,i)=><g key={i}>
      {style==="modernpvc" && <path d={camera.rug ? camera.floor+" "+camera.rug : camera.floor}
        fillRule="evenodd" fill={`url(#${pattern})`} opacity=".8"/>}
      {style!=="basis" && style!=="modernpvc" && camera.rug && <path d={camera.rug}
        fill={interiors[style].fabric} opacity=".27" style={{mixBlendMode:"multiply"}}/>}
    </g>)}
    {materials.map(({kind,panel,grain,color,opacity=.67,grainOpacity=.6})=><g key={kind} className="roomMaterial" data-kind={kind}>
      <path d={panel} fill={color} opacity={opacity}/>
      <path d={grain} stroke="#e6d6b3" strokeWidth=".13" strokeLinecap="round" fill="none" opacity={grainOpacity}/>
    </g>)}
  </svg>;
}

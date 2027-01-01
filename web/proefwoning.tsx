import { useContext, useId, useState } from "react";
import cameras from "./proefwoning-camera.json";
import levels from "./verdiepingscamera.json";
import family from "./gezinswoning-beelden.json";
import { interiorID, interiors, Neighbourhood } from "./facade";
import type { MasterCrop } from "./referenceHouse";

type Point = readonly number[];
type MaterialFinish = {panel:string; grain:string; color:string; opacity?:number; grainOpacity?:number};
export type RoomCamera = {
  frame: Point;
  master?: MasterCrop;
  target: Point;
  plant: Point;
  cat?: Point;
  propWidth?: number;
  catWidth?: number;
  cutawayPlant?: Point;
  overview?: string;
  visible?: readonly Point[];
  structure?: readonly Point[];
  detail?: {asset:string; width:number; height:number};
  full?: {frame:Point;detail:{asset:string;width:number;height:number}};
  unmask?: boolean;
  places: Readonly<Record<string, Point>>;
  objects: Readonly<Record<string, Point>>;
  glass: readonly Point[];
  floor: string;
  rug?: string;
  materials?: Readonly<Record<string,MaterialFinish>>;
};
type LevelRoom = {
  target: Point; plant: Point; cat?: Point;
  places: Readonly<Record<string, Point>>;
  detail?: RoomCamera;
};
type LevelGroup = {frame: Point; rooms: Readonly<Record<string, LevelRoom | undefined>>};
export const levelViews: Readonly<Record<"beneden"|"boven", LevelGroup>> = levels;
export const familyCutaway = family;
export function angledRoom(kind: string, familyHouse=false) {
  const lower=levelViews.beneden.rooms[kind]?.detail;
  const upper=levelViews.boven.rooms[kind]?.detail;
  if (!familyHouse) return lower ?? upper;
  if (lower && lower.detail && (kind==="woonkamer" || kind==="keuken")) {
    return {...lower,detail:family.details[kind]};
  }
  return upper?.detail ? {...upper,detail:{...upper.detail,asset:`gezin-detail-${kind}`}} : undefined;
}

const rooms: Readonly<Record<string,RoomCamera | undefined>> = cameras.rooms;
export const proefwoningCamera = (kind: string) => rooms[kind];
export const completeRoom = (camera?:RoomCamera): RoomCamera | undefined =>
  camera?.full ? {...camera,...camera.full,unmask:true} : camera;

export function roomPoint(camera: RoomCamera, [x,y]: Point): number[] {
  const [left, top, width, height] = camera.frame;
  return [100*(x-left)/width,100*(y-top)/height];
}

export function MasterCropImage({master,onError,detail=false}: {
  master: MasterCrop; onError:()=>void; detail?:boolean;
}) {
  const [left,top,width,height]=master.crop;
  const src=(w:number)=>`/scenes/${master.asset}-${w}.webp`;
  return <div className="masterImageCrop" style={{aspectRatio:width+"/"+height}}>
    <img src={src(master.widths[0])} srcSet={master.widths.map(w=>src(w)+" "+w+"w").join(", ")}
      sizes={detail ? "1120px" : "(max-width: 640px) calc(100vw - 32px), 600px"} alt="" onError={onError}
      style={{width:80000/width+"%",left:-100*left/width+"%",top:-100*top/height+"%"}}/>
  </div>;
}

export function RoomCrop({camera,onError,projection=false,sizes="(max-width: 640px) calc(100vw - 32px), 592px"}:{
  camera:RoomCamera; onError:()=>void; projection?:boolean; sizes?:string;
}) {
  const [failedDetail, setFailedDetail] = useState<string>();
  const [lowOverview, setLowOverview] = useState(false);
  const [left,top,width,height] = camera.frame;
  if (camera.master) return <MasterCropImage master={camera.master} onError={onError} detail/>;
  const detail = camera.detail?.asset !== failedDetail ? camera.detail : undefined;
  const clip = (!camera.unmask || !detail) && camera.visible
    ? "polygon("+camera.visible.map(point=>roomPoint(camera,point).map(n=>n+"%").join(" ")).join(",")+")"
    : undefined;
  return <div className="roomCrop" style={{aspectRatio:width+"/"+height}} data-shared-camera data-detail-projection={projection || undefined}>
    <div className="roomCropInk" style={{clipPath:clip}}>
      {detail ? <img key={detail.asset} className="roomCropDetail"
      src={`/scenes/${detail.asset}-480.webp`}
      srcSet={`/scenes/${detail.asset}-480.webp 480w, /scenes/${detail.asset}-${detail.width}.webp ${detail.width}w`}
      sizes={sizes} width={detail.width} height={detail.height} alt="" onError={()=>projection ? onError() : setFailedDetail(detail.asset)}/>
    : <img key={lowOverview ? "overview-480" : "overview-880"}
      src={`/scenes/${camera.overview ?? "proefwoning-open"}-${lowOverview ? 480 : 880}.webp`} alt=""
      onError={lowOverview ? onError : ()=>setLowOverview(true)} style={{
      width:10000/width+"%", height:"auto", maxWidth:"none",
      position:"absolute", left:-100*left/width+"%", top:-100*top/height+"%",
    }}/>}
    </div>
  </div>;
}

// The master layer is shared by the full house and the rectangular room view.
export function MasterFinish({room, kinds=[], materials=[], frame}: {
  room?: RoomCamera;
  frame?: Point;
  kinds?: readonly string[];
  materials?: ReadonlyArray<MaterialFinish & {kind:string}>;
}) {
  const pattern = useId();
  const style = interiorID(useContext(Neighbourhood)?.facade);
  const visible = room ? [room] : kinds.flatMap(kind=>{
    const camera=proefwoningCamera(kind);
    return camera ? [camera] : [];
  });
  return <svg className="masterFinish" viewBox={(room?.frame ?? frame)?.join(" ") ?? "0 0 100 100"}
    aria-hidden="true" data-room-interior={style} preserveAspectRatio="none">
    <defs><pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="matrix(.4 .065 -.16 .23 0 0)">
      {/* Two perpendicular courses of planks in the same floor plane. */}
      <path d="M0 0h6v6H0Z" fill="#433c38"/>
      <g stroke="#706259" strokeWidth=".075">
        <path d="M0 0h3v1h-3Z M5 1h3v1h-3Z M-1 1h3v1h-3Z M4 2h3v1h-3Z M-2 2h3v1h-3Z M3 3h3v1h-3Z M2 4h3v1h-3Z M1 5h3v1h-3Z" fill="#393431"/>
        <path d="M0 3h1v3h-1Z M1 2h1v3h-1Z M2 1h1v3h-1Z M3 0h1v3h-1Z M4 5h1v3h-1Z M4 -1h1v3h-1Z M5 4h1v3h-1Z M5 -2h1v3h-1Z" fill="#403732"/>
      </g>
    </pattern></defs>
    {visible.map((camera,i)=><g key={i}>
      {style==="modernpvc" && <path d={camera.rug ? camera.floor+" "+camera.rug : camera.floor}
        fillRule="evenodd" fill={`url(#${pattern})`} opacity={camera.structure ? ".34" : ".8"}/>}
      {style!=="basis" && style!=="modernpvc" && camera.rug && <path d={camera.rug}
        fill={interiors[style].fabric} opacity=".27" style={{mixBlendMode:"multiply"}}/>}
    </g>)}
    {materials.map(({kind,panel,grain,color,opacity=.67,grainOpacity=.6})=><g key={kind} className="roomMaterial" data-kind={kind}>
      <path d={panel} fill={color} opacity={opacity}/>
      <path d={grain} stroke="#e6d6b3" strokeWidth=".13" strokeLinecap="round" fill="none" opacity={grainOpacity}/>
    </g>)}
  </svg>;
}

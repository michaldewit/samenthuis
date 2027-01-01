import { useContext, useId, useState, type ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { interiorID, interiors, Neighbourhood } from "./facade";
import { SceneWeather } from "./sceneWeather";
import { warmFacade } from "./warmFacade";
import { SceneTabby } from "./tabby";
import { familyCutaway, levelViews, MasterFinish, proefwoningCamera } from "./proefwoning";
import { paintedSection, type HouseProjection, type PaintedHouse } from "./houseProjection";
import { referenceMatches, referenceSection } from "./referenceHouse";
import type { LayoutRoom } from "./features/household-layout";

const furnishings: Readonly<Record<string,string>> = {
  woonkamer:"zitbank",keuken:"keukenblok",slaapkamer:"bed",kinderkamer:"bed",
};

function Furnishing({kind}: {kind:string}) {
  const asset = furnishings[kind];
  return asset ? <image href={`/scenes/meubel-${asset}.webp`} x="0" y="0" width="100" height="100"/> : null;
}

function FloorPattern({id}:{id:string}) {
  return <defs><pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="matrix(1 -.24 .48 .72 0 0)">
    <path d="M0 0h12v12H0Z" fill="#343234"/>
    <path d="M-3 3 3 9 9 3 15 9M-3 0 3 6 9 0 15 6M-3 6 3 12 9 6 15 12" fill="none" stroke="#746860" strokeWidth=".65"/>
  </pattern></defs>;
}

export function LivingFinish() {
  const floor = useId();
  const style = interiorID(useContext(Neighbourhood)?.facade);
  const modern = style==="modernpvc";
  const paint = interiors[style];
  return <svg className="livingFinish" viewBox="0 0 100 100" aria-hidden="true" data-room-interior={style}>
    {style!=="basis" && <path d="M23 34 66.6 34 66.6 67.3 23 70Z" fill={paint.wall} opacity={modern?".78":".52"}/>}
    {modern && <>
      <FloorPattern id={floor}/>
      <path d="M6.9 81 22.6 70 66.8 67.4 93.6 78 47.6 93.5Z" fill={`url(#${floor})`} opacity=".94"/>
      <path d="M47 35.5h19v31.7L47 68.5Z" fill="#594938"/>
      {Array.from({length:16},(_,n)=><path key={n} d={`M${47+n*1.18} 35.5v32`} stroke={n%3 ? "#a07c57":"#715238"} strokeWidth=".66"/>)}
      <path d="M49.5 44.3h13.9v8.3H49.5Z" fill="#242325" stroke="#171617" strokeWidth=".4"/>
      <path d="M50 45h12.8l-11.5 6.6H50Z" fill="#393c3d"/>
      <path d="M70.6 54.2l1.6.4v1.6l-1.6-.3Zm-27.7 9.4 1.8-.1v1.1l-1.8.2Z" fill="#232325"/>
    </>}
    <g transform="translate(24 48) scale(.51)"><Furnishing kind="woonkamer"/></g>
    <image href="/scenes/meubel-boekenkast.webp" x="71" y="43" width="22" height="35"/>
  </svg>;
}

const indoor = new Set(["woonkamer","keuken","slaapkamer","kinderkamer","badkamer","hal","werkplek","toilet"]);
type Point = readonly number[];
type PlantLayer = (room:LayoutRoom, anchors?:{plant:Point;places:Readonly<Record<string,Point>>}, frame?:Point, propWidth?:number)=>ReactNode;

function Storey({model,shell,level,onRoom,progress,plant,cat,materials,failed}:{
  model:HouseProjection; shell:PaintedHouse; level:number; onRoom:(id:string)=>void;
  progress:(id:string)=>"quiet"|"open"|"confirmed"; plant:PlantLayer; cat?:boolean;
  materials:Parameters<typeof MasterFinish>[0]["materials"]; failed:()=>void;
}) {
  const group = level===0 ? "beneden" : "boven";
  const {frame,rooms}=levelViews[group];
  const [left,top,width,height]=frame;
  const prefix=shell.id==="gezinsrijhuis"?"gezin-laag":"laag";
  const pointInFrame=([x,y]:Point)=>({left:100*(x-left)/width+"%",top:100*(y-top)/height+"%"});
  const sections=paintedSection(shell,model).filter(({room,key})=>room.level===level && key && rooms[room.kind]);
  const kinds=sections.map(({room})=>room.kind);
  const catPoint=cat && kinds.includes("woonkamer") ? rooms.woonkamer?.cat : undefined;
  return <div className="storeyPlate" data-visible-level={level} style={{aspectRatio:width+"/"+height}}>
    <img src={`/scenes/${prefix}-${group}-840.webp`} alt="" onError={failed}/>
    {sections.map(({room})=><img key={room.id} data-art-room={room.id}
      src={`/scenes/${prefix}-${room.kind}-840.webp`} alt="" onError={failed}/>)}
    {level===0 && <MasterFinish kinds={kinds} frame={frame.map(n=>n/10)} materials={materials}/>}
    {catPoint && <span className="dollhouseCat" data-shared="true" style={{...pointInFrame(catPoint),width:4400/width+"%"}}><SceneTabby/></span>}
    {sections.map(({room})=>{
      const anchors=rooms[room.kind]!;
      return <div key={room.id} className="masterInventory">{plant(room,anchors,frame)}</div>;
    })}
    {sections.map(({room})=><div key={room.id} className="dollhouseAnchor" style={pointInFrame(rooms[room.kind]!.target)}>
      <button className="dollhouseTarget" type="button" aria-label={room.name} data-room-progress={progress(room.id)}
        aria-description={progress(room.id)==="confirmed"?"Beurt afgerond":undefined} onClick={()=>onRoom(room.id)}><span aria-hidden="true"/></button>
    </div>)}
  </div>;
}

// The overview fits the same local floor plates into the architectural
// cutaway with one common scale and a height shift. Masks belong to the model.
function FamilyRoomSurface({room, onError}: {room:LayoutRoom; onError:()=>void}) {
  const group = room.level===0 ? "beneden" : "boven";
  const {frame}=levelViews[group];
  const {groups,scale,origin:[ox,oy],offsets}=familyCutaway;
  const plates:Readonly<Record<string,readonly Point[] | undefined>>=groups[group];
  const mask=plates[room.kind];
  if (!mask) return null;
  const yOffset=oy+scale*offsets[room.level];
  const position=([x,y]:Point)=>[x*scale+ox,y*scale+yOffset];
  const clipPath="polygon("+mask.map(point=>position(point).map(n=>n/10+"%").join(" ")).join(",")+")";
  const [left,top]=position(frame);
  return <span className="dollhouseSurface" data-art-room={room.id} style={{clipPath}}>
    <img className="dollhouseSurfaceArt" src={`/scenes/gezin-laag-${room.kind}-840.webp`} alt=""
      style={{left:left/10+"%",top:top/10+"%",width:scale*frame[2]/10+"%",height:scale*frame[3]/10+"%"}}
      onError={onError}/>
  </span>;
}

export function Cutaway({model,shell, open, onOpen, onRoom, failed, sky, light, cat, plant, progress, materials, storey, onStorey, storeyMaterials}: {
  model:HouseProjection; shell:PaintedHouse; open:boolean; onOpen:()=>void; onRoom:(id:string)=>void; failed:()=>void;
  sky?:string; light:string; cat?:boolean;
  materials: Parameters<typeof MasterFinish>[0]["materials"];
  progress:(id:string)=>"quiet"|"open"|"confirmed";
  plant:PlantLayer; storey?:number|"all"; onStorey?:(level:number|"all")=>void;
  storeyMaterials?:Parameters<typeof MasterFinish>[0]["materials"];
}) {
  const style = interiorID(useContext(Neighbourhood)?.facade);
  const modern = style==="modernpvc";
  const paint = interiors[style];
  const floor = useId();
  const state = open ? "open" : "gesloten";
  const [failedFamily,setFailedFamily]=useState<string>();
  const familyArt=open && shell.id==="gezinsrijhuis" && failedFamily!==shell.id;
  const sources = familyArt ? "/scenes/gezin-open" : `/scenes/${shell.id}-${state}`;
  const section = paintedSection(shell,model).filter(({room})=>indoor.has(room.kind));
  const master = section.some(({key})=>key);
  const catRoom = cat && (section.find(({key})=>proefwoningCamera(key ?? "")?.cat) ?? section.find(({room})=>room.kind==="woonkamer"));
  const catCamera = catRoom ? proefwoningCamera(catRoom.key ?? "") : undefined;
  const catPoint = catCamera?.cat;
  const hasStoreys=!!onStorey && (shell.id==="proefwoning" || shell.id==="gezinsrijhuis") && open;
  const [failedViews, setFailedViews]=useState<ReadonlySet<string>>(()=>new Set());
  const markFailed=(id: string) => setFailedViews(previous=>new Set([...previous,id]));
  const picked=typeof storey==="number" && storey<shell.levels ? storey : 0;
  const storeyKey=shell.id+":"+picked;
  const missingStorey=failedViews.has(storeyKey);
  const showStorey=hasStoreys && storey!=="all" && !missingStorey;
  const level=showStorey ? picked : "all";
  const usesReference=referenceMatches(model,shell.id,style);
  const reference=usesReference ? referenceSection(open ? level : "closed") : undefined;
  const painted=reference && !failedViews.has(reference.asset) ? reference : undefined;
  const outsideLayers=(windows: readonly Point[])=><>
    <SceneWeather cloud={sky}/>
    {["schemer","avond","nacht"].includes(light) && <div className="dollhouseLights" aria-hidden="true">
      {windows.map(([x,y,width,height])=>
        <span key={`${x}:${y}`} style={{left:x+"%",top:y+"%",width:width+"%",height:height+"%"}}/>)}
    </div>}
  </>;
  const entrance=<button type="button" className="dollhouseEnter" onClick={onOpen}>
    <span><ArrowUpRight aria-hidden="true"/>Bekijk binnen</span>
  </button>;
  return <>
    {hasStoreys && <label className="storeyPicker">Woonlaag
      <select aria-label="Zichtbare woonlaag" value={storey==="all" || missingStorey ? "all" : picked}
        onChange={event=>onStorey!(event.target.value==="all"?"all":Number(event.target.value))}>
        {Array.from({length:shell.levels},(_,level)=><option key={level} value={level}>{level===0?"Begane grond":`Verdieping ${level}`}{usesReference ? " · uitsnede" : ""}</option>)}
        <option value="all">Hele huis</option>
      </select>
    </label>}
    <div className="dollhouse" data-cutaway={state} data-diorama-light={light} data-shell={shell.id} data-cutaway-levels={shell.levels} data-room-interior={style}>
    {painted ? <div key={painted.asset} className="referencePlate" data-reference-view={painted.asset}
      style={{position:"relative",aspectRatio:painted.width+"/"+painted.height}} data-visible-level={level==="all"?undefined:level}>
      <img className="dollhouseImage" src={`/scenes/${painted.asset}-480.webp`}
        srcSet={`/scenes/${painted.asset}-480.webp 480w, /scenes/${painted.asset}-${painted.width}.webp ${painted.width}w`}
        sizes="(max-width: 640px) calc(100vw - 32px), 600px" width={painted.width} height={painted.height} alt=""
        onError={()=>markFailed(painted.asset)}/>
      {!open && <>{outsideLayers(painted.lights ?? [])}{entrance}</>}
      {open && section.filter(({room})=>level==="all" || room.level===level).map(({room})=>{
        const anchors=painted.rooms[room.kind];
        if (!anchors) return null;
        const [left,top]=anchors.target;
        const progressState=progress(room.id);
        return <div key={room.id}>
          {cat && anchors.cat && <span className="dollhouseCat" style={{left:anchors.cat[0]+"%",top:anchors.cat[1]+"%",width:painted.catWidth+"%",translate:"-50% -89%"}}><SceneTabby/></span>}
          <div className="masterInventory">{plant(room,anchors,undefined,painted.propWidth)}</div>
          <div className="dollhouseAnchor" style={{left:left+"%",top:top+"%"}}>
            <button className="dollhouseTarget" type="button" aria-label={room.name} data-room-progress={progressState}
              aria-description={progressState==="confirmed"?"Beurt afgerond":undefined} onClick={()=>onRoom(room.id)}><span aria-hidden="true"/></button>
          </div>
        </div>;
      })}
    </div> : showStorey ? <Storey key={storeyKey} model={model} shell={shell} level={picked} onRoom={onRoom} failed={()=>markFailed(storeyKey)}
      progress={progress} plant={plant} cat={cat} materials={storeyMaterials}/> : <>
    <img key={state} className="dollhouseImage" src={sources+"-480.webp"}
      srcSet={sources+"-480.webp 480w, "+sources+"-880.webp 880w"}
      sizes="(max-width: 540px) 100vw, 600px" width="480" height="480" alt="" onLoad={open?undefined:()=>warmFacade(shell.id)} onError={familyArt ? ()=>setFailedFamily(shell.id) : failed}/>
    {!open && outsideLayers(shell.litWindows)}
    {open ? <>
      {familyArt && section.filter(({key})=>key).map(({room})=><FamilyRoomSurface key={room.id} room={room} onError={()=>setFailedFamily(shell.id)}/>)}
      {familyArt && <img className="dollhouseImage dollhouseRoomLayer" data-family-cut-edge alt=""
        src="/scenes/gezin-snijlijnen-480.webp" srcSet="/scenes/gezin-snijlijnen-480.webp 480w, /scenes/gezin-snijlijnen-880.webp 880w"
        sizes="(max-width: 540px) 100vw, 600px" onError={()=>setFailedFamily(shell.id)}/>}
      {!familyArt && section.map(({room,key})=>{
        const camera=proefwoningCamera(key ?? "");
        if (!camera?.full || !camera.visible) return null;
        const [left,top,width,height]=camera.full.frame;
        const occlusion="polygon("+camera.visible.map(point=>point.map(n=>n+"%").join(" ")).join(",")+")";
        return <span key={room.id} className="dollhouseSurface" style={{clipPath:occlusion}}>
          <img className="dollhouseSurfaceArt" src={`/scenes/${camera.full.detail.asset}-256.webp`} alt=""
            style={{left:left+"%",top:top+"%",width:width+"%",height:height+"%"}}
            onError={event=>{event.currentTarget.style.visibility="hidden";}}/>
        </span>;
      })}
      {!familyArt && master && section.map(({room,key})=>{
        const camera=proefwoningCamera(key ?? "");
        if (!camera?.structure || !camera.overview) return null;
        const path=`/scenes/${camera.overview}`;
        const mask="polygon("+camera.structure.map(point=>point.map(n=>n+"%").join(" ")).join(",")+")";
        return <img key={room.id} className="dollhouseImage dollhouseRoomLayer" data-art-room={room.id} alt=""
          src={path+"-480.webp"} srcSet={path+"-480.webp 480w, "+path+"-880.webp 880w"}
          sizes="(max-width: 540px) 100vw, 600px" style={{clipPath:mask}}
          onError={event=>{event.currentTarget.style.visibility="hidden";}}/>;
      })}
      {master ? <MasterFinish kinds={section.flatMap(({key})=>key ? [key] : [])} materials={materials}/> : <svg className="dollhouseLayers" viewBox="0 0 100 100" aria-hidden="true">
        {modern && <FloorPattern id={floor}/>}
        {section.map(({room,column,level})=>{
          const x = shell.left[column];
          const y = shell.top[level];
          const scale = shell.spriteScale/.21;
          return <g key={room.id} transform={`translate(${x} ${y}) scale(${scale} 1)`}>
            {style!=="basis" &&
              <path d="M0 6l10 3h13v14H10L0 26Z" fill={paint.wall} opacity={modern?".63":".46"}/>}
            {modern && <>
              {room.kind!=="badkamer" && room.kind!=="toilet" &&
                <path d="M0 25l9-3h14v4H0Z" fill={`url(#${floor})`}/>}
              {room.kind==="woonkamer" && <path d="M13 10h10v11H13Z" fill="#866748" stroke="#594738" strokeWidth=".2"/>}
              {room.kind==="woonkamer" && <path d="M14.5 13h6.6v4.7h-6.6Z" fill="#242325"/>}
            </>}
            <g transform="translate(1 7) scale(.21)"><Furnishing kind={room.kind}/></g>
          </g>;
        })}
      </svg>}
      {catRoom && <div className="dollhouseCat" data-shared={!!catPoint} style={{
        left:(catPoint?.[0] ?? shell.left[catRoom.column]+7)+"%",
        top:(catPoint?.[1] ?? shell.top[catRoom.level]+22)+"%",
        width:catCamera ? catCamera.frame[2]*.088+"%" : undefined,
      }}>
        <SceneTabby/>
      </div>}
      {section.map(({room,column,level,key})=>{
        const target = proefwoningCamera(key ?? "")?.target;
        return <div key={room.id} className="dollhouseAnchor"
        style={{left:(target?.[0] ?? shell.targetX[column])+"%",top:(target?.[1] ?? shell.targetY[level])+"%"}}>
        {!key && plant(room)}
        <button className="dollhouseTarget" data-room-progress={progress(room.id)}
          type="button" aria-label={room.name} aria-description={progress(room.id)==="confirmed"?"Beurt afgerond":undefined} onClick={()=>onRoom(room.id)}><span aria-hidden="true"/></button>
      </div>;})}
      {section.filter(({key})=>key).map(({room})=><div key={room.id} className="masterInventory">{plant(room)}</div>)}
    </> : entrance}
    </>}
    </div>
  </>;
}

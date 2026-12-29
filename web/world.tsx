import { Neighbourhood, interiorID, interiors, type StyleID } from "./facade";
import { useContext, useId, type ReactNode } from "react";
import { Street } from "./Street";
import { WindowCat } from "./windowArt";
import type { Pose } from "./vitality";

export type Chapter = {
  ID: string;
  Name: string;
  Room: string;
  Scene: Scene;
  Cat: Pose;
  Completed: number;
  Mature: number;
  Unlocked: boolean;
  Slots: { ID: string; Label: string; X: number; Y: number; Floor?: boolean }[];
};

type Scene = "window"|"shelf"|"sofa"|"counter"|"balcony"|"garden"|"roof"|"bath"|"bed";
const rooms:Record<string,Scene>={Woonkamer:"sofa",Keuken:"counter",Badkamer:"bath",Slaapkamer:"bed",Balkon:"balcony",Tuin:"garden"};
const anchors:Record<string,number[]>={plank:[26,49],hanger:[74,38],aanrecht:[64,52],"keuken-rek":[80,39],badrek:[74,54],badkast:[37,61],nachtkast:[77,65],"slaap-venster":[65,45],balkon:[50,79],dak:[19,60],dakrand:[80,51],tuinbed:[18,74],terras:[49,80],tuinvaas:[78,62]};
const oak="#c28a5c", pine="#376960", cream="#fff9eb", ink="#365269";

function Herb({x,y,size=1,bloom=false}:{x:number;y:number;size?:number;bloom?:boolean}) {
  return <g transform={`translate(${x} ${y}) scale(${size})`}>
    {[-50,-22,10,39,63].map((angle,i)=><g key={angle} transform={`rotate(${angle})`}>
      <path d="M0 0Q-9-15 1-29Q10-17 0 0" fill={i%2?pine:"#68a376"}/>
      {bloom && <circle cy="-26" r="4" fill={i%2?"#ef966a":"#ffda85"}/>}
    </g>)}
    <path d="M-13-3H13L10 13Q0 16-10 13Z" fill="#b95f40"/><rect x="-15" y="-6" width="30" height="6" rx="2" fill="#e69c70"/>
  </g>;
}
function Materials({style}:{style:StyleID}) {
  const id = useId();
  const p = interiors[style];
  const tile = style === "retro" ? 38 : 28;
  return <>
    <defs>
      <pattern id={id} width={tile} height={tile} patternUnits="userSpaceOnUse">
        {style === "retro" && <>
          <path d="M0 38Q0 0 38 0V9Q9 9 9 38Z" fill={p.fabric}/>
          <path d="M14 38Q14 14 38 14V24Q24 24 24 38Z" fill={p.deep}/>
          <circle cx="35" cy="35" r="6" fill={p.accent}/>
        </>}
        {style === "flora" && <g fill={p.deep}>
          <path d="M13 26Q5 10 20 1Q27 14 13 26M9 21Q0 20 1 9Q9 11 9 21"/>
          <path d="M12 27L19 7" stroke={p.wall} fill="none"/>
        </g>}
        {style === "hoeve" && <path d="M2 0V28M8 0V28" stroke={p.wood} strokeWidth="2"/>}
        {style === "nord" && <path d="M0 12L14 4L28 12" stroke={p.deep} strokeWidth="2" fill="none"/>}
      </pattern>
    </defs>
    <path d="M0 0H360V161H0Z" fill={`url(#${id})`} opacity={style==="retro" ? .29 : .15}/>
    {style==="hoeve" && <path d="M0 6H360M7 0V165M352 0V165" stroke={p.wood} strokeWidth="12"/>}
    {style==="nord" && <path d="M0 4H360" stroke={p.wood} strokeWidth="7"/>}
    {style==="flora" && <g transform="translate(252 0)">
      <path d="M0 0Q-7 33 8 58" stroke={p.deep} strokeWidth="2" fill="none"/>
      {[8,20,32,44].map((y,i)=><path key={y} transform={`translate(${i*i-2} ${y})`}
        fill={i%2?p.fabric:p.deep} d="M0 0Q-15-3-13 10Q-4 10 0 0Q1 10 11 8Q10-2 0 0"/>)}
    </g>}
  </>;
}

function Textile({style}:{style:StyleID}) {
  const p = interiors[style];
  return <g transform="translate(70 185)">
    <rect width="205" height="29" rx={style==="retro"?15:4} fill={p.frame}/>
    {style==="nord" && Array.from({length:10},(_,i)=>
      <path key={i} transform={`translate(${i*20+2})`} d="M0 14L10 4L20 14L10 24Z" fill={i%2?p.fabric:p.deep}/>)}
    {style==="flora" && <>
      <rect x="3" y="3" width="199" height="23" rx="5" fill={p.deep}/>
      {Array.from({length:10},(_,i)=><path key={i} transform={`translate(${i*19+8})`}
        d="M0 22Q-1 6 17 6Q17 22 0 22" fill={i%2?p.fabric:p.frame}/>)}
    </>}
    {style==="retro" && [p.deep,p.accent,p.fabric,p.deep,p.accent,p.fabric].map((color,i)=>
      <rect key={i} x={i*33+4} y="3" width="31" height="23" rx="12" fill={color}/>)}
    {style==="hoeve" && <g stroke={p.fabric} strokeWidth="7" opacity=".8">
      <path d="M0 7H205M0 21H205"/>
      {Array.from({length:13},(_,i)=><path key={i} d={`M${i*16+6} 0v29`}/>)}
    </g>}
  </g>;
}

function Interior({scene,style}:{scene:Scene;style:StyleID}){
  const p = style === "basis" ? undefined : interiors[style];
  const oak = p?.wood ?? "#c28a5c";
  const pine = p?.deep ?? "#376960";
  const kitchen=scene==="counter", bath=scene==="bath", bed=scene==="bed";
  return <>
    <rect width="360" height="226" fill={p?.wall ?? (bath?"#cbe4e9":bed?"#e9dfeb":kitchen?"#f5ecd8":"#f5e8d6")}/>
    <path d="M0 163H360V226H0Z" fill={p?.floor ?? (bath?"#94b9bf":"#e3bc94")}/>
    <path d="M0 163H360" stroke={cream} strokeWidth="8"/>
    {[-80,0,80,160,240,320,400].map(x=><path key={x} d={`M${x} 226L${x*.65+63} 168`} stroke="#88593a" opacity=".22"/>)}
    {p && <Materials style={style}/>}
    {(kitchen||bath)&&<g stroke="#fff" opacity=".75">
      {[52,74,96,118,140].map(y=><path key={y} d={`M0 ${y}H360`}/>)}
      {Array.from({length:17},(_,i)=><path key={i} d={`M${i*22} 52V140`}/>)}
    </g>}
    {kitchen ? <>
      <rect x="16" y="12" width="101" height="48" rx="4" fill={pine}/>
      <path d="M66 13V60M26 72H110" stroke={oak} strokeWidth="5"/>
      <path d="M56 43V52M76 43V52M39 72V92M62 72V90" stroke="#f6cc83" strokeWidth="4" strokeLinecap="round"/>
      <circle cx="39" cy="92" r="6" fill={oak}/><rect x="57" y="86" width="10" height="13" rx="3" fill={oak}/>
      <path d="M270 49H350M269 86H351" stroke={oak} strokeWidth="6"/>
      <Herb x={291} y={34} size={.78}/><Herb x={329} y={31} size={1}/>
      {[282,306,330].map(x=><g key={x}><rect x={x} y="63" width="15" height="20" rx="4" fill="#dea86c"/><rect x={x} y="61" width="15" height="5" rx="2" fill={ink}/></g>)}
      <rect x="8" y="120" width="344" height="58" rx="3" fill={p?.deep ?? "#54867e"}/>
      <path d="M3 118H357" stroke={oak} strokeWidth="10"/>
      <rect x="19" y="123" width="86" height="52" rx="4" fill={ink}/><rect x="26" y="136" width="72" height="32" rx="4" fill="#233a4b"/>
      <path d="M32 141H92" stroke="#c2d7df" strokeWidth="3"/>
      {[34,51,68,85].map(x=><circle key={x} cx={x} cy="129" r="3" fill={cream}/>)}
      <path d="M21 112H102M150 112V101Q150 93 163 97V103" stroke={ink} strokeWidth="5" fill="none"/>
      <path d="M44 95H82V103Q82 112 74 112H52Q44 112 44 103Z" fill={p?.accent ?? "#d97853"}/>
      <path d="M40 95H86M58 91H68" stroke="#84452e" strokeWidth="4" strokeLinecap="round"/>
      {[114,174,234,294].map(x=><g key={x}><rect x={x} y="125" width="54" height="49" rx="3" fill={p?.fabric ?? "#74a497"}/><path d={`M${x+19} 132h16`} stroke={cream} strokeWidth="3"/></g>)}
      <path d="M131 113h50v17q0 6-7 6h-36q-7 0-7-6Z" fill={cream}/>
      <Herb x={324} y={101} size={.8}/>
    </> : bath ? <>
      <ellipse cx="76" cy="64" rx="41" ry="47" fill="#e3f2fa" stroke="white" strokeWidth="7"/>
      <path d="M20 127H330" stroke={oak} strokeWidth="9"/>
      <path d="M30 110h100q-5 27-50 25t-50-25" fill="white"/><Herb x={319} y={102} size={1.45}/>
    </> : bed ? <>
      <rect x="20" y="85" width="190" height="85" rx="18" fill={p?.deep ?? "#936854"}/>
      <rect x="30" y="99" width="92" height="35" rx="12" fill={cream}/>
      <rect x="14" y="123" width="206" height="54" rx="12" fill={p?.fabric ?? "#8995c7"}/>
      <path d="M16 145H218" stroke="#c9c9ed" strokeWidth="14"/>
      <rect x="236" y="145" width="84" height="33" rx="4" fill={oak}/>
    </> : scene==="shelf" ? <>
      {[66,108,150].map(y=><path key={y} d={`M21 ${y}H198`} stroke={oak} strokeWidth="8"/>)}
      <path d="M30 30V179M188 30V179" stroke={ink} strokeWidth="5"/>
      <Herb x={63} y={43} size={1.25} bloom/><Herb x={156} y={87}/><Herb x={53} y={133} size={.9}/>
      <Herb x={252} y={153} size={1.68}/>
    </> : <>
      <rect x="111" y="99" width="205" height="68" rx="19" fill={pine}/>
      {[120,212].map(x=><rect key={x} x={x} y="103" width="86" height="45" rx="12" fill={p?.fabric ?? "#72a999"}/>)}
      <rect x="105" y="140" width="217" height="26" rx="10" fill={p?.floor ?? "#90c2af"}/>
      <rect x="228" y="117" width="36" height="30" rx="7" fill={p?.accent ?? "#f3ac67"} transform="rotate(12 246 132)"/>
      <path d="M112 127V164M315 127V164" stroke={pine} strokeWidth="19" strokeLinecap="round"/>
      <path d="M63 158V181M135 158V181M40 68V172" stroke={ink} strokeWidth="5"/>
      <path d="M26 40H54L67 76H13Z" fill={p?.accent ?? "#efb662"}/>
      <ellipse cx="100" cy="158" rx="54" ry="9" fill={oak}/>
    </>}
    {p ? <Textile style={style}/> : <>
    <ellipse cx="174" cy="199" rx="104" ry="15" fill={kitchen?"#bd6952":"#e6a16f"}/>
    <ellipse cx="174" cy="199" rx="89" ry="11" stroke="#ffdaac" strokeWidth="2" fill="none"/>
    </>}
  </>;
}
function Outdoors({scene}:{scene:Scene}){
  const garden=scene==="garden",roof=scene==="roof";
  return <>
    <path d="M0 135H360V226H0Z" fill={garden?"#8eb87d":"#dfb792"}/>
    {garden ? <>
      <path d="M0 144Q4 57 60 102Q101 78 144 132Q196 91 238 130Q288 54 360 115V159H0Z" fill="#62956b"/>
      <path d="M147 226L189 150H218L233 226" fill="#e9d3a5"/>
      <path d="M18 165H118V194H18ZM246 139H338V170H246Z" fill={oak}/>
      <path d="M78 146H172M78 130H172M78 115H172" stroke="#ae6944" strokeWidth="10"/>
      <path d="M87 111V161M164 111V161" stroke="#82533c" strokeWidth="5"/>
      <Herb x={103} y={158} bloom/><Herb x={321} y={131} bloom/>
    </> : <>
      {Array.from({length:15},(_,i)=><path key={i} d={`M${i*25} 88V147`} stroke={ink} strokeWidth="4"/>)}
      <path d="M0 88H360M0 146H360" stroke={ink} strokeWidth="7"/>
      {roof ? <>
        <path d="M0 12Q180 81 360 12" stroke={ink} strokeWidth="2" fill="none"/>
        {Array.from({length:9},(_,i)=><circle key={i} cx={20+40*i} cy={21+31*Math.sin((i+.5)*Math.PI/9)} r="6" fill="#fff2a8"/>)}
        <path d="M200 149V184M284 149V184" stroke={ink} strokeWidth="6"/>
        <ellipse cx="242" cy="148" rx="61" ry="11" fill={oak}/>
      </> : <>
        <rect x="99" y="107" width="126" height="66" rx="10" fill="#326d70"/>
        <path d="M100 124H224M100 141H224M100 158H224" stroke="#8fbcad" strokeWidth="9"/>
        <path d="M96 170H232" stroke={oak} strokeWidth="12"/>
      </>}
      {roof && <>
        <rect x="10" y="127" width="123" height="42" rx="4" fill="#ae674b"/>
        <path d="M18 137H124M18 148H124M18 159H124" stroke="#de9267" strokeWidth="4"/>
        <Herb x={48} y={109} size={1.25} bloom/><Herb x={98} y={101} size={1.8}/>
      </>}
      {!roof&&<Herb x={42} y={150} size={1.9} bloom/>}
    </>}
    <Herb x={342} y={166} size={1.55} bloom/>
  </>;
}
export function ChapterScene({ chapter, room, slots, objectAt, pick, focus, preview }: {
  preview?:boolean;
  chapter?:Chapter; room:string; slots:{ID:string;Label:string;Gate:number}[];
  pick:(slot:string)=>void; focus:string;
  objectAt:(slot:string)=>{name:string; art:ReactNode}|undefined;
}) {
  const style = interiorID(useContext(Neighbourhood)?.facade);
  const scene=chapter?.Scene ?? rooms[room];
  const outside=["garden","roof","balcony"].includes(scene);
  return <div className={"chapterScene scene-"+scene} data-interior={outside ? undefined : style}>
    <div className="roomWindow" style={outside || style==="basis" ? undefined : {borderColor:interiors[style].frame,boxShadow:"0 4px "+interiors[style].wood}}><Street interior/></div>
    <svg viewBox="0 0 360 226" aria-hidden="true">{outside?<Outdoors scene={scene}/>:<Interior scene={scene} style={style}/>}</svg>
    <WindowCat pose={chapter?.Cat ?? "sleeping"}/>
    {slots.map(slot=>{
      const pin=chapter?.Slots.find(s=>s.ID===slot.ID);
      const [x,y]=pin?[pin.X,pin.Y]:anchors[slot.ID] ?? [50,65];
      const object=objectAt(slot.ID);
      const position = {left:x+"%",top:y+"%"};
      if (preview) return <span key={slot.ID} className="roomSpot" style={position}>{object?.art}</span>;
      return <button key={slot.ID} className="roomSpot" style={position}
        aria-pressed={focus===slot.ID} aria-label={slot.Label+" · "+(object?.name??"Vrije plek")} onClick={()=>pick(slot.ID)}>
        {object?.art ?? <span>+</span>}
      </button>;
    })}
  </div>;
}

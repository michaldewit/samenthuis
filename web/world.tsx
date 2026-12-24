import type { ReactNode } from "react";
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
  Slots: { ID: string; Label: string; X: number; Y: number }[];
};

type Scene = "window"|"shelf"|"sofa"|"counter"|"balcony"|"garden"|"roof"|"bath"|"bed";
const rooms:Record<string,Scene>={Woonkamer:"sofa",Keuken:"counter",Badkamer:"bath",Slaapkamer:"bed",Balkon:"balcony",Tuin:"garden"};
const anchors:Record<string,number[]>={plank:[26,49],hanger:[74,38],aanrecht:[64,52],badrek:[74,54],nachtkast:[77,65],balkon:[50,79],dak:[19,60],dakrand:[80,51],tuinbed:[18,74],terras:[49,80],tuinvaas:[78,62]};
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
function Interior({scene}:{scene:Scene}){
  const kitchen=scene==="counter", bath=scene==="bath", bed=scene==="bed";
  return <>
    <rect width="360" height="226" fill={bath?"#cbe4e9":bed?"#e9dfeb":kitchen?"#f5ecd8":"#f5e8d6"}/>
    <path d="M0 163H360V226H0Z" fill={bath?"#94b9bf":"#e3bc94"}/>
    <path d="M0 163H360" stroke={cream} strokeWidth="8"/>
    {[-80,0,80,160,240,320,400].map(x=><path key={x} d={`M${x} 226L${x*.65+63} 168`} stroke="#88593a" opacity=".22"/>)}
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
      <rect x="8" y="120" width="344" height="58" rx="3" fill="#54867e"/>
      <path d="M3 118H357" stroke={oak} strokeWidth="10"/>
      <rect x="19" y="123" width="86" height="52" rx="4" fill={ink}/><rect x="26" y="136" width="72" height="32" rx="4" fill="#233a4b"/>
      <path d="M32 141H92" stroke="#c2d7df" strokeWidth="3"/>
      {[34,51,68,85].map(x=><circle key={x} cx={x} cy="129" r="3" fill={cream}/>)}
      <path d="M21 112H102M150 112V101Q150 93 163 97V103" stroke={ink} strokeWidth="5" fill="none"/>
      <path d="M44 95H82V103Q82 112 74 112H52Q44 112 44 103Z" fill="#d97853"/>
      <path d="M40 95H86M58 91H68" stroke="#84452e" strokeWidth="4" strokeLinecap="round"/>
      {[114,174,234,294].map(x=><g key={x}><rect x={x} y="125" width="54" height="49" rx="3" fill="#74a497"/><path d={`M${x+19} 132h16`} stroke={cream} strokeWidth="3"/></g>)}
      <path d="M131 113h50v17q0 6-7 6h-36q-7 0-7-6Z" fill={cream}/>
      <Herb x={324} y={101} size={.8}/>
    </> : bath ? <>
      <ellipse cx="76" cy="64" rx="41" ry="47" fill="#e3f2fa" stroke="white" strokeWidth="7"/>
      <path d="M20 127H330" stroke={oak} strokeWidth="9"/>
      <path d="M30 110h100q-5 27-50 25t-50-25" fill="white"/><Herb x={319} y={102} size={1.45}/>
    </> : bed ? <>
      <rect x="20" y="85" width="190" height="85" rx="18" fill="#936854"/>
      <rect x="30" y="99" width="92" height="35" rx="12" fill={cream}/>
      <rect x="14" y="123" width="206" height="54" rx="12" fill="#8995c7"/>
      <path d="M16 145H218" stroke="#c9c9ed" strokeWidth="14"/>
      <rect x="236" y="145" width="84" height="33" rx="4" fill={oak}/>
    </> : scene==="shelf" ? <>
      {[66,108,150].map(y=><path key={y} d={`M21 ${y}H198`} stroke={oak} strokeWidth="8"/>)}
      <path d="M30 30V179M188 30V179" stroke={ink} strokeWidth="5"/>
      <Herb x={63} y={43} size={1.25} bloom/><Herb x={156} y={87}/><Herb x={53} y={133} size={.9}/>
      <Herb x={252} y={153} size={1.68}/>
    </> : <>
      <rect x="111" y="99" width="205" height="68" rx="19" fill={pine}/>
      {[120,212].map(x=><rect key={x} x={x} y="103" width="86" height="45" rx="12" fill="#72a999"/>)}
      <rect x="105" y="140" width="217" height="26" rx="10" fill="#90c2af"/>
      <rect x="228" y="117" width="36" height="30" rx="7" fill="#f3ac67" transform="rotate(12 246 132)"/>
      <path d="M112 127V164M315 127V164" stroke={pine} strokeWidth="19" strokeLinecap="round"/>
      <path d="M63 158V181M135 158V181M40 68V172" stroke={ink} strokeWidth="5"/>
      <path d="M26 40H54L67 76H13Z" fill="#efb662"/>
      <ellipse cx="100" cy="158" rx="54" ry="9" fill={oak}/>
    </>}
    <ellipse cx="174" cy="199" rx="104" ry="15" fill={kitchen?"#bd6952":"#e6a16f"}/>
    <ellipse cx="174" cy="199" rx="89" ry="11" stroke="#ffdaac" strokeWidth="2" fill="none"/>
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
export function ChapterScene({ chapter, room, slots, objectAt, pick, focus }: {
  chapter?:Chapter; room:string; slots:{ID:string;Label:string;Gate:number}[];
  pick:(slot:string)=>void; focus:string;
  objectAt:(slot:string)=>{name:string; art:ReactNode}|undefined;
}) {
  const scene=chapter?.Scene ?? rooms[room];
  const outside=["garden","roof","balcony"].includes(scene);
  return <div className={"chapterScene scene-"+scene}>
    <div className="roomWindow"><Street interior/></div>
    <svg viewBox="0 0 360 226" aria-hidden="true">{outside?<Outdoors scene={scene}/>:<Interior scene={scene}/>}</svg>
    <WindowCat pose={chapter?.Cat ?? "sleeping"}/>
    {slots.map(slot=>{
      const pin=chapter?.Slots.find(s=>s.ID===slot.ID);
      const [x,y]=pin?[pin.X,pin.Y]:anchors[slot.ID] ?? [50,65];
      const object=objectAt(slot.ID);
      return <button key={slot.ID} className="roomSpot" style={{left:x+"%",top:y+"%"}}
        aria-pressed={focus===slot.ID} aria-label={slot.Label+" · "+(object?.name??"Vrije plek")} onClick={()=>pick(slot.ID)}>
        {object?.art ?? <span>+</span>}
      </button>;
    })}
  </div>;
}

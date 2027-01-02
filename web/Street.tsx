import { referenceMatches, referenceMiniature, referenceExterior, exteriorAsset } from "./referenceHouse";
import {FacadeMiniature} from "./facadeMiniature";
import { paintedHouse, type HouseProjection } from "./houseProjection";
import { useWarmFacade } from "./warmFacade";
import {SceneTabby} from "./tabby";
import {Cottage} from "./Cottage";
import {useContext, useState} from "react";
import {Architecture,Door,facadePaint,interiorID,Neighbourhood,useLight,type StreetHome,type Paint} from "./facade";
export type {StreetHome} from "./facade";
const navy = "#244573";
function House({
  x,
  y,
  c,
  shade,
  roof,
  kind = 0,
  growing = false,
  windows, paint,
}: {
  x: number;
  y: number;
  c: string;
  shade: string;
  roof: string;
  kind?: number;
  growing?: boolean;
  paint?:Paint;
  windows?: Record<string,string>;
}) {
  const top = [
    "M0 0L45 -45L90 0",
    "M0 0v-10h11v-10h11v-10h11v-10h24v10h11v10h11v10h11V0",
    "M0 0H7C34 0 14-38 35-38Q45-55 55-38C76-38 56 0 83 0H90",
  ][kind];
  return (
    <g transform={`translate(${x} ${y})`}>
      {(!paint || paint.shape==="gracht") && <path d="M-1 0L45-44h52L126 0V175H0Z" fill={roof} />}
      <path d="M90 0h36v175H90Z" fill={shade} />
      {[9, 48, 87].map((n) => (
        <g key={n}>
          <rect x="101" y={n} width="12" height="22" rx="1" fill={navy} />
          <path d={`M101 ${n + 7}h12`} stroke={c} strokeWidth="2" />
        </g>
      ))}
      {paint && paint.shape!=="gracht" ? <>
        <rect width="90" height="150" fill={c}/><Architecture paint={paint}/>
      </> : <>
      <path d={top + "V175H0Z"} fill={c} />
      <path
        d={top}
        stroke={roof}
        strokeWidth="5"
        strokeLinejoin="round"
        fill="none"
      />
      <rect x="37" y="-24" width="16" height="19" rx="1" fill={navy} />
      <path d="M45-24v19m-8-12h16" stroke="#fff9e6" strokeWidth="2" />
      </>}
      {[9, 48, 87, 126].map((n) =>
        [9, 36, 63].map((s) => paint && s===63 && n>=87 ? null : (
          <g key={s + n} transform={`translate(${s} ${n})`}>
            <rect width="18" height="26" fill="#fffae9" rx="1.5" />
            <rect className={(s+n+x)%4 ? "litPane":"quietPane"} x="2" y="2" width="14" height="22" fill={navy} />
            {paint?.accent && n===87 && <path d="M2 16h14v8H2Z" fill={paint.accent}/>}
            {paint?.curtain && <path d="M2 2h6L4 17l1 7H2Zm14 0h-6l4 15-1 7h3Z" fill={paint.curtain}/>}
            <path d="M9 2v22M2 9h14" stroke="#fff9ee" strokeWidth="1.5" />
            <path d="M-2 26h22" stroke={shade} strokeWidth="3" />
            {n === 48 && (windows?.[s] || (growing && s === 36)) && (
              <g><path d="M9 22v-9m0 6q-9 0-6-6 5-2 6 5m0 2q8-10 9-3 0 5-9 5" fill={windows?.[s] === "albo" ? "#e4e4aa" : windows?.[s] === "calathea" ? "#a2c5ae" : "#78c9a2"} stroke="#78c9a2"/><path d="M5 21h9l-2 5H7Z" fill="#f89c79"/></g>
            )}
            {(paint ? paint.box!=="vrij" && n===9 && s!==36 : (s + n + x) % 5 === 0) && (
              <>
                <path d="M1 22q-5-12 5-6 2-10 7-1 10-5 5 7Z" fill="#258a7f" />
                <path d="M-1 20h20v6H-1" fill="#fb8265" />
                {paint?.box==="bloei" && <path d="M2 16h4m2-3h4m1 4h4" stroke="#ffe49f" strokeWidth="5"/>}
              </>
            )}
          </g>
        )),
      )}
      {paint && <Door paint={paint}/>}
    </g>
  );
}
function Tree({
  x,
  y,
  s = 1,
  dark = false,
}: {
  x: number;
  y: number;
  s?: number;
  dark?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M-39-56Q-52-76-29-112C-21-170 24-164 31-109Q62-50 13-38Q-23-30-39-56"
        className={dark?"deepTree":"lightTree"} fill={dark ? "#238287" : "#64c9ad"}
      />
      <path
        d="M0-145Q24-150 31-109Q62-50 13-38L0-36"
        fill="#165c7e"
        opacity=".17"
      />
      <path
        d="M0 0v-120M0-61l22-25M0-79l-19-24"
        stroke={navy}
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}
export function Street({growing=false, interior=false, home:override, onHouse, cloud, preview, physical}: {growing?:boolean; interior?:boolean; preview?:boolean; home?:StreetHome; cloud?:string; onHouse?:()=>void; physical?:HouseProjection} = {}) {
  const street=useContext(Neighbourhood);
  const home=override ?? street;
  const paint=home ? facadePaint(home.facade) : undefined;
  const model = preview ? undefined : physical ?? home?.physical;
  const shell = model && paintedHouse(model);
  const smallHouse = useWarmFacade(shell?.id);
  const [failedReference,setFailedReference]=useState<string>();
  const reference=onHouse && !interior && model && shell && referenceMatches(model,shell.id,interiorID(home?.facade)) ? referenceMiniature() : undefined;
  const exterior=onHouse && !interior && model ? referenceExterior(model) : undefined;
  const streetPhoto=exterior && exterior.id!==failedReference ? exterior : undefined;
  const miniature=reference?.path!==failedReference ? reference : undefined;
  const light=useLight();
  const night=light==="nacht" || light==="avond";
  const cat=light==="ochtend" ? "translate(310 233) scale(.72)" :
    night ? "translate(560 228) scale(-.81 .81)" : "translate(550 228)";
  return (
    <svg className="street" data-light={home?light:undefined} data-season={home?.season} data-facade={paint?.shape}
      viewBox={preview?"302 15 350 225":interior?"140 0 570 240":"0 0 760 240"} preserveAspectRatio={interior ? "xMidYMid slice" : undefined} aria-hidden="true">
      {!cloud && <>
      <circle cx="257" cy="93" r="52" fill={home && night ? "#fff4d5":"#ffcf59"} />
      <g fill="#fff" opacity=".88">
        <path d="M24 111q4-17 25-15c12-37 63-32 68-4q29-4 33 19Z" />
        <path d="M132 143q3-15 29-14c6-40 57-42 73-10q36-6 42 24Z" />
        <path d="M524 66q4-17 25-15c12-37 63-32 68-4q29-4 33 19Z" />
        <path d="M681 97q2-16 21-15c5-25 34-32 60-18v33Z" />
      </g>
      <g fill="none" stroke="#395581" strokeWidth="3.5" strokeLinecap="round">
        <path d="M109 51q9 0 14 7 3-9 13-11M154 32q7-1 11 5 3-7 10-8M288 27q9 0 13 6 4-9 13-10" />
      </g>
      </>}
      <path
        d="M0 240Q12 180 108 196T249 163T389 177L643 108L780 172V240"
        fill="#b9d6ff"
      />
      <Tree x={315} y={235} s={1.04} />
      <Tree x={702} y={214} s={1.22} />
      <House
        x={325}
        y={126}
        c="#ff986f"
        shade="#de725b"
        roof="#37548e"
        kind={1}
      />
      {!model && !(home && onHouse) && <House growing={growing && !home} windows={home?.windows} x={426} y={86} paint={paint} c={paint?.front ?? "#5c8ef5"} shade={paint?.side ?? "#3967d6"} roof="#244881" />}
      <House
        x={533}
        y={115}
        c="#ffe5ae"
        shade="#ffbf64"
        roof="#ed7758"
        kind={2}
      />
      {model && (streetPhoto ? <g data-physical-facade={model.form.id} data-physical-style={model.skin.id}>
        <image href={exteriorAsset(streetPhoto.id,240)} x="396" y="51" width="174" height="174"
          data-reference-exterior={streetPhoto.id} onError={()=>setFailedReference(streetPhoto.id)}/>
      </g> : shell && (miniature || smallHouse) ? <g data-painted-miniature={shell.id} data-reference-miniature={miniature ? "" : undefined} transform="translate(392 52)">
        <image href={miniature?.path ?? smallHouse} width="190" height="190" onError={()=>miniature && setFailedReference(miniature.path)}/>
        {(miniature ? model.rooms.filter(room=>room.level===(["woonkamer","keuken"].includes(room.kind)?0:1)).map(room=>({room,point:miniature.windows[room.kind]})) :
          model.floors.flatMap(({windows},row)=>windows.map((room,column)=>({room,point:shell.frontWindows[row]?.[column]})))).map(({room,point})=>{
          if (!point || !room?.windowSlot || !home?.planted?.has(room.windowSlot)) return null;
          return <g key={room.id} transform={`translate(${point[0]*1.9} ${point[1]*1.9})`} data-miniature-plant="">
            <path d="M-3 0h6l-1 4h-4Z" fill="#be7654"/>
            <path d="M0 0Q-5-2-4-5q4 0 4 4 0-5 4-6 0 5-4 7" fill="#52775c"/>
          </g>;
        })}
      </g> : <FacadeMiniature model={model} night={night} planted={home?.planted}/>)}
      {home && paint && onHouse && <>
        {!model && <Cottage home={home} paint={paint} night={night}/>}
        {[308,362,587,650].map((x,i)=><g key={x} transform={`translate(${x} ${i%2?179:137})`}>
          <path d="M0 0V78" stroke="#744731" strokeWidth="10"/>
          {[[-14,12,23],[16,4,28],[0,-14,25],[-8,-19,16],[19,-9,14]].map(([cx,cy,r],j)=>
            <circle key={j} cx={cx} cy={cy} r={r} fill={(home.season==="herfst"?["#9b6331","#b77633","#ed9a39","#ffbf54","#df913b"]:["#286459","#4c8049","#7ca546","#b1c957","#96b643"])[j]}/>)}
        </g>)}
      </>}
      {!model && home?.winter && paint?.shape==="gracht" && <path d="M425 86l46-44 50 1-5 5h-44l-40 40Z" fill="#f7fbff"/>}
      {home?.anniversary && <path d="M429 88q52 37 91 0m-78 10 2 10 9-5m11 3 4 10 8-6m12-1 6 8 5-11" stroke="#fbcc75" strokeWidth="3" fill="none"/>}
      {home?.roof && <path transform={paint?.shape==="rij"?"translate(0 6)":paint?.shape==="land"?"translate(-19 1)":undefined} d="M478 49q-5-19 6-16 7-13 11 0 13-4 11 16h-27Z" fill="#63b17e"/>}
      {home?.balcony && <path d="M424 166h94v4h-94zm4-4q5-15 12-13 8 0 10 13zm67 0q7-17 16 0z" fill="#78bea1"/>}
      <g fill="#84cdb4">
        <circle cx="192" cy="221" r="40" />
        <circle cx="239" cy="219" r="32" />
        <circle cx="273" cy="223" r="47" />
      </g>
      <Tree x={280} y={241} s={0.83} dark />
      <Tree x={638} y={243} s={1.18} dark />
      <path
        d="M60 248Q65 219 106 224Q115 193 156 206Q182 190 190 217Q234 198 257 222Q309 188 343 231H525Q554 194 586 216Q600 180 631 209Q681 143 737 198L780 164V260H60Z"
        fill="#41ad94"
      />
      <path
        d="M172 248Q200 218 236 228Q260 210 291 235Q316 216 353 236H570Q584 200 622 222Q645 202 663 224Q716 169 780 218V250"
        fill="#217975"
      />
      <g
        stroke="#223b66"
        fill="none"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="381" cy="218" r="19" />
        <circle cx="450" cy="218" r="19" />
        <path
          d="M381 218l21-28 12 28h-33m33 0 25-25h-35m-3 0-5-12m-7 0h14m47 37-17-44h12"
          stroke="#233f69"
        />
      </g>
      <path d="M423 240h357v-12H423Z" fill="#537bba" />
      {!interior && <g className="streetCat" transform={home?cat:"translate(550 228)"}>
        <g transform="translate(-26 -43) scale(.52)">
          <SceneTabby pose={night ? "sleeping" : "curious"}/>
        </g>
      </g>}
      <g fill="#144967">
        <path d="M711 255Q627 232 659 208Q672 202 696 223Q657 155 690 164Q706 168 714 207Q715 114 744 146Q757 155 735 208Q759 158 785 181V260Z" />
      </g>
      {home?.season && home.season!=="winter" && <g transform="translate(312 211)">
        <path d="M0 21Q-13 2 3 12Q12-3 17 11Q35 1 26 21Z" fill="#367d66"/>
        <g fill={home.season==="lente"?"#ffd0d0":home.season==="zomer"?"#ffdf72":"#ff9763"}>
          <circle r="5" cx="1" cy="8"/><circle r="5" cx="13" cy="3"/><circle r="5" cx="25" cy="9"/>
        </g>
      </g>}
      {home?.garden && <g transform="translate(522 212)"><path d="M0 16h49l-5 8H4Z" fill="#bd805d"/><path d="M8 16v-10m12 12V3m13 14V5m10 11V8" stroke="#46886c" strokeWidth="2"/><g fill="#ef9e93"><circle cx="8" cy="5" r="4"/><circle cx="20" cy="3" r="4"/><circle cx="33" cy="5" r="4"/><circle cx="43" cy="8" r="4"/></g></g>}
      {onHouse && <path className="streetHouseTap" d="M385 118l70-65h64l54 46v126H385Z" fill="transparent" onClick={onHouse}/>}
    </svg>
  );
}

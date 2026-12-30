import { useId } from "react";
import type { HouseProjection } from "./houseProjection";

const materials: Record<string, readonly [string,string,string]> = {
  brick: ["#bb8061", "#885c4d", "#d5a989"],
  plaster: ["#f0dfbf", "#b29978", "#faf0da"],
  timber: ["#b5b3a2", "#848678", "#d6cdb6"],
};

export function FacadeMiniature({ model, night, planted }: {
  model: HouseProjection;
  night: boolean;
  planted?: ReadonlySet<string>;
}) {
  const id = useId();
  const { form, skin, roof, side, floors } = model;
  const [front, shadow, grain] = materials[skin.wall];
  const width = form.columns === 2 ? 97 : 116;
  const step = 30;
  const rise = roof.height * .48;
  const ledge = floors.length * step;
  const widthOfWindow = Math.floor(width / form.columns) - 12;
  const faceWidth = width + side;
  const roofFill = skin.id === "trap" || skin.id === "klok" ? `url(#${id})` : skin.roof === "tiles" ? "#9f604e" : "#677377";
  return <g transform={`translate(${484-width/2} ${228-ledge-24})`}
    data-physical-facade={form.id} data-physical-style={skin.id}>
    <defs>
      <pattern id={id} width="16" height="8" patternUnits="userSpaceOnUse">
        <rect width="16" height="8" fill={front}/>
        <path d={skin.wall === "brick" ? "M0 4h16M4 0v4m7 0v4M0 8h16"
          : skin.wall === "timber" ? "M0 3h16M0 8h16" : "M3 5l2-.3m6-2h2"}
          stroke={grain} strokeWidth={skin.wall === "plaster" ? .5 : .8} opacity=".83"/>
      </pattern>
    </defs>
    <path d={`M-6 ${ledge+24}h${faceWidth+14}`} stroke="#534a45" strokeOpacity=".23" strokeWidth="7" strokeLinecap="round"/>
    <path d={`M${width} 0l${side} -11v${ledge+24}l-${side} 11Z`} fill={shadow}/>
    <rect width={width} height={ledge+24} fill={`url(#${id})`}/>
    <polygon points={roof.points.map(([x,y])=>[x*width/100,(y-100)*rise/100].join(",")).join(" ")}
      fill={roofFill} stroke={shadow} strokeWidth="1.6" strokeLinejoin="round"/>
    <path d={`M0 0h${width}l${side}-11`} stroke={shadow} strokeWidth="2.5" fill="none"/>
    {floors.map(({level, windows},row) => <g key={level} data-miniature-floor={level}>
      {windows.map((room,column)=>{
        const x = width / form.columns * column + 6;
        const y = row * step + 6;
        return <g key={column} transform={`translate(${x} ${y})`}>
          <rect width={widthOfWindow} height="19" rx="1.4" stroke={skin.accent} strokeWidth="2"
            fill={room ? night ? "#f4c67e" : "#b7cbd1" : "#ab9f90"}/>
          <path d={`M${widthOfWindow / 2} 0v19M0 8h${widthOfWindow}`} stroke={skin.accent} strokeWidth="1.1"/>
          <path d={`M-2 20h${widthOfWindow+4}`} stroke={grain} strokeWidth="2"/>
          {room?.windowSlot && planted?.has(room.windowSlot) && <g transform={`translate(${widthOfWindow-9} 14)`} data-miniature-plant="">
            <path d="M0 0h7l-1 4H1Z" fill="#be7654"/>
            <path d="M3.5 0Q-1-2 0-5q3 0 4 4 0-5 4-6 0 5-4 7" fill="#52775c"/>
          </g>}
        </g>;
      })}
    </g>)}
    <path d={`M${width/2-10} ${ledge+24}v-18q10-4 20 0v18Z`} fill={skin.accent}/>
    <path d={`M${width/2-13} ${ledge+24}h26`} stroke={grain} strokeWidth="2"/>
    <circle cx={width/2+6} cy={ledge+16} r="1" fill="#e5ba7c"/>
  </g>;
}

import { createContext, useEffect, useState } from "react";
import catalogue from "./facades.json";
import type { HouseProjection } from "./houseProjection";

export const fields = catalogue.fields;
export const defaults = "gracht.blauw.inkt.open.groen";
export const presets:Record<string,string> = catalogue.presets;
const walls:Record<string,string[]> = catalogue.walls;
const doors:Record<string,string> = catalogue.doors;
const fabric:Record<string,string> = catalogue.fabric;

export type StreetHome = {
  windows:Record<string,string>; facade:string; season:string; winter?:boolean;
  anniversary?:boolean; roof?:boolean; balcony?:boolean; garden?:boolean; cloud?:string;
  physical?:HouseProjection; planted?:ReadonlySet<string>;
};
export const Neighbourhood = createContext<StreetHome|undefined>(undefined);

const clock = new Intl.DateTimeFormat("nl-NL",{timeZone:"Europe/Amsterdam",hour:"2-digit",hourCycle:"h23"});
function currentLight() {
  const hour = Number(clock.format(new Date()));
  return hour<6 || hour>=23 ? "nacht" : hour<10 ? "ochtend" :
    hour<17 ? "dag" : hour<19 ? "schemer" : "avond";
}
export function useLight() {
  const [light,setLight] = useState(currentLight);
  useEffect(()=>{
    let next:number;
    function refresh(){
      clearTimeout(next);
      setLight(currentLight());
      next=window.setTimeout(refresh,3600000-Date.now()%3600000+100);
    }
    refresh();
    document.addEventListener("visibilitychange",refresh);
    return ()=>{clearTimeout(next);document.removeEventListener("visibilitychange",refresh)};
  },[]);
  return light;
}

export function facadePaint(value=defaults){
  const [shape,wall,door,curtain,box]=value.split(".");
  const [front,side]=walls[wall] ?? walls.blauw;
  const style = interiorID(value);
  const accent = style === "basis" ? undefined : interiors[style].fabric;
  return {shape,front,side,accent,door:doors[door],curtain:fabric[curtain],box};
}
export type Paint=ReturnType<typeof facadePaint>;

export function Architecture({paint}:{paint:Paint}) {
  const trim="#fff5df";
  return <>
    {paint.shape==="dertig" && <>
      <path fill="#824748" d="M-11 1 8-43H92L116 1Z"/>
      <path fill="#ba5946" d="M-10 0 10-43H78L101 0Z"/>
      <path fill="#a65640" d="M7-29V-54H19V-29Z"/>
      <path d="M-10 1H111M23-8V-26H66V-8Z" fill="#284964" stroke={trim} strokeWidth="5"/>
      <path d="M37-26V-8M52-26V-8M19-29H70" stroke={trim} strokeWidth="3"/>
      {[8,22,36,50,64,78,92].map(y=><path key={y} d={`M0 ${y}h7m78 0h7`} stroke={paint.side} strokeWidth="3"/>)}
      <path d="M-7 42H98L88 32H4Z" fill="#344764"/>
      <path d="M-3 44H94V82H-3Z" fill={paint.side}/>
      <path d="M-4 44H95M-3 81H95" stroke={trim} strokeWidth="4"/>
    </>}
    {paint.shape==="rij" && <>
      <path d="M0-31H104V7H0Z" fill={paint.front}/>
      <path d="M-3-31H109V-24H-3ZM0-17H85V-4H0ZM0 5H90V37H0ZM0 84H90V119H0Z" fill="#2f4658"/>
      <path d="M9-16H31M35-16H77" stroke="#b5d9e5" strokeWidth="5"/>
      <path d="M0 38H90V43H0Z" fill={trim}/>
      {[4,10,16,22,28,34,40,46,52,58,64,70,76,82].map(x=><path key={x} d={`M${x} 120v22`} stroke="#b58058" strokeWidth="4"/>)}
    </>}
    {paint.shape==="land" && <>
      <path d="M-15 39L2-14L45-48L88-14L109 39Z" fill="#86604a"/>
      <path d="M-9 39L7-10L45-41L83-10L100 39Z" fill="#c6955a"/>
      <path d="M-7 39L45-16L97 39Z" fill={paint.front} stroke={trim} strokeWidth="5"/>
      <path d="M-8 42H99M-3 81H95" stroke="#426557" strokeWidth="5"/>
      <circle cx="45" cy="-26" r="6" fill="#33505a" stroke={trim} strokeWidth="2"/>
      <path d="M0 46V75M90 46V75M0 86V114M90 86V114" stroke="#236253" strokeWidth="9"/>
    </>}
  </>;
}
export function Door({paint}:{paint:Paint}){
  return <g transform="translate(55 99)">
    <path d="M-3 43V0H25V43Z" fill="#fff4d9"/>
    <path d="M0 43V3H22V43Z" fill={paint.door}/>
    <path d="M4 7H18V17H4Z" fill="#ffe2a0"/>
    <path d="M5 25H17" stroke="#f7c668" strokeWidth="2"/>
    <circle cx="17" cy="31" r="1.7" fill="#fff4c6"/>
    <path d="M-6 43H27" stroke="#284563" strokeWidth="4"/>
  </g>
}

export const interiors = catalogue.interiors;
export type StyleID = keyof typeof interiors;
export function interiorID(value = defaults): StyleID {
  const id = value.split(".")[5];
  return Object.hasOwn(interiors, id) ? id as StyleID : "basis";
}

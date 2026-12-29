import { plantSnapshot, starterFor, type Garden } from "./features/growth";
import type { House, HouseObject } from "./house";

export const rooms = ["Woonkamer","Keuken","Badkamer","Slaapkamer","Balkon","Tuin"];
export const corners = [[-2.45,-2.05],[2.45,-2.05],[-2.45,2.05],[2.45,2.05]];
type Point = [number,number,number];
export const anchors:Record<string,Point> = {
  "raam-1":[-.60,1.2,-1.46],"raam-0":[0,1.2,-1.46],"raam-2":[.60,1.2,-1.46],
  plank:[1.96,2.27,-1.35],hanger:[-1.89,1.96,-1.4],
  aanrecht:[1.49,1.1,-.86],"keuken-venster":[-.48,1.2,-1.49],
  "keuken-rek":[1.93,1.85,-1.45],badkast:[1.35,1.2,-1.02],"slaap-venster":[1.62,1.2,-1.5],
  badrek:[-1.92,1.66,1.31],nachtkast:[.87,.98,-.99],
  "hoek-laag":[.95,.32,-1.05],"tafel-woon":[.17,.70,.69],
  balkon:[-.97,.61,-.8],dak:[-.75,.11,-.5],dakrand:[1.55,.11,-1.4],
  tuinbed:[-1.34,.25,-.8],terras:[.48,.12,.99],tuinvaas:[.9,.69,-.97],
  "balkon-hoek":[1.35,.33,-.56],"tuin-bank":[-1.43,.12,.61],daktafel:[.86,.69,-.66],
};

export function roomViews(house:House) {
  const chapterSlots = (house.Chapters ?? []).filter(chapter=>chapter.Unlocked)
    .flatMap(chapter=>chapter.Slots.map(slot=>({...slot,Room:chapter.Room,Gate:0})));
  const slots = [...house.Slots.filter(slot=>slot.Gate<=house.Mature),...chapterSlots];
  const roof = (id:string) => ["dak","dakrand","daktafel"].includes(id);
  return [...rooms,"Daktuin"].map((name,index)=>({
    name,
    taskRoom:index===6?"Balkon":name,
    slots:slots.filter(slot=>anchors[slot.ID] && (index===6?roof(slot.ID):slot.Room===name && !roof(slot.ID))),
  })).filter((room,index)=>index<6 || room.slots.length>0);
}

export function itemDisplay(garden:Garden,item:HouseObject) {
  const starter=starterFor(garden,item);
  if(!starter) return {level:5,condition:"",pot:"clay",summary:item.Kind==="plant"?"Sierplant":"Decoratie"};
  const snapshot=plantSnapshot(garden,starter);
  return {level:snapshot.level,condition:snapshot.condition?.State??"",
    pot:starter.Pots?.find(p=>p!=="glas")??"clay",summary:snapshot.summary};
}

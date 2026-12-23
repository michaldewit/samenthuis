import { useState } from "react";
import { SpeciesArt } from "./collection";
import { DecorIcon } from "./shop";
import type { Tend } from "./growth";
import { ChapterScene, type Chapter } from "./world";
import "./house.css";

type Slot = { ID:string; Room:string; Label:string; Gate:number };
export type HouseObject = {ID:string;Name:string;Kind:string;Model:string;Slot:string;Seat:number};
export type House = {
  Version:number; Mature:number; Everyday:boolean; FirstContribution:boolean; Anniversary:boolean;
  Season:string; Undo:string; Slots:Slot[]; Objects:HouseObject[];
  Chapters?: Chapter[];
};
const rooms = ["Woonkamer","Keuken","Badkamer","Slaapkamer","Balkon","Tuin"];
const sounds: Record<string,string> = {
  Woonkamer:"Een lichte plek bij het raam en een rustige hoek voor de kat.",
  Keuken:"Het kruidenrek staat naast het aanrecht.",
  Badkamer:"Een varen naast de spiegel.",
  Slaapkamer:"Een plek op het nachtkastje.",
  Balkon:"Een bankje bij de balustrade.",
  Tuin:"Bloemenbed, terras en een plek voor jullie arrangement.",
};
const plantNames: Record<string,string> = {
  pilea:"Pannenkoekplant",calathea:"Calathea",monstera:"Monstera",albo:"Monstera albo",erwtenplant:"Erwtenplant",
  sansevieria:"Sansevieria",graslelie:"Graslelie",alocasia:"Alocasia",orchidee:"Orchidee",bonsai:"Bonsai",
  clay:"Kleipot",blue:"Keramieken pot",hanger:"Hangpot",shelf:"Eiken plank",can:"Gieter",chair:"Tuinbankje",garland:"Raamslinger",lantern:"Seizoenslantaarn",variegated:"Bonte bladvariant",
};
const label = (o:HouseObject) => o.Name || plantNames[o.Model] || (o.Model.startsWith("project-") ? "Projectdecoratie" : o.Model);
export default function HousePanel({ house, seat, tend, back, outside }: {house:House;seat:number;tend:Tend;back:()=>void;outside?:()=>void}) {
 const [chapterID, pickChapter] = useState("");
 const [room, choose] = useState("Woonkamer");
 const [moving, setMoving] = useState("");
 const [selected, setSelected] = useState("opslag");
 const item = house.Objects.find(x=>x.ID===moving);
 const occupied = house.Objects.find(x=>x.Slot===selected);
 const chapters = house.Chapters ?? [];
 const chapter = chapters.find(x=>x.ID===chapterID);
 const expansion = chapters.filter(x=>x.Unlocked).flatMap(x=>x.Slots.map(slot=>({...slot, Gate:0, Room:x.Name})));
 const allSlots = [...house.Slots, ...expansion];
 const shows = allSlots.filter(x=>x.Room===(chapter?.Name ?? room));
 const own = house.Objects.filter(x=>x.Seat===seat || x.Seat===0);
 const art = (o:HouseObject) => o.Kind==="plant" ? <SpeciesArt name={o.Model} level={5}/> : <DecorIcon item={o.Model}/>;
 return <div className="ourHouse">
  <div className="sillButtons"><button onClick={back}>Naar de vensterbank</button>{outside&&<button onClick={outside}>Onze tuin en herinneringen</button>}{house.Undo&&<button onClick={()=>void tend("homeUndo",house.Undo,house.Version,{})}>Verplaatsing ongedaan maken</button>}</div>
  {chapters.length > 0 && <label className="chapterPicker">Hoofdstuk
    <select value={chapterID} onChange={event=>pickChapter(event.target.value)}>
      <option value="">Bestaande kamers</option>
      {chapters.map(c=><option key={c.ID} value={c.ID}>{c.Name}</option>)}
    </select>
  </label>}
  {!chapter && <div className="houseRooms" aria-label="Ruimte kiezen">{rooms.map(r=>
    <button aria-pressed={room===r} key={r} onClick={()=>choose(r)}>{r}</button>
  )}</div>}
  {chapter ? <section data-chapter={chapter.ID}>
    <h3>{chapter.Name}</h3>
    {chapter.Unlocked ?
      <ChapterScene chapter={chapter} objectAt={id=>{const object=house.Objects.find(x=>x.Slot===id);return object && art(object);}}/> :
      <p className="chapterProgress">Beschikbaar na {chapter.Completed} bevestigde beurten en {chapter.Mature} volgroeide planten.</p>}
    {chapter.ID==="vensterbank" && <button className="option" onClick={back}>Open de vensterbank</button>}
  </section> : <section className={"roomScene room-"+room.toLowerCase()}>
    <h3>{room}</h3><p>{sounds[room]}</p>
    <svg viewBox="0 0 330 93" aria-hidden="true" className="roomIllustration">
      <path d="M0 69h330v24H0Z" fill="#dcb989"/>
      {room==="Woonkamer" && <><path d="M38 65V41Q38 27 52 27H172Q185 27 185 41V65Z" fill="#77afac"/><path d="M38 58h147v15H38Z" fill="#578f91"/><path d="M223 70q7-14 29-8l1-7 6 4 7-3 3 8q3 8-14 9h-25q-12 0-10-8" fill="#344965"/></>}
      {room==="Keuken" && <><path d="M30 48h267v27H30Z" fill="#467d81"/><path d="M27 44h273v7H27Z" fill="#d4a975"/><path d="M116 28v16m0-5q-16 0-15-11 10-2 15 11m0-5q5-15 14-13-1 10-14 13m39-1v15m0-6q12-13 14-7-3 8-14 7" stroke="#378163" fill="#65a778" strokeWidth="2"/></>}
      {room==="Badkamer" && <><ellipse cx="97" cy="28" rx="26" ry="23" fill="#c0dbed" stroke="#fff" strokeWidth="4"/><path d="M39 51h114q0 21-28 21H66q-27 0-27-21Z" fill="white"/><path d="M214 62q-19-34-32-35m32 35q21-39 40-40m-40 40V14m0 26-22-4m22 9 24-12m-24 20 28-10" stroke="#4b9777" strokeWidth="3" fill="none"/><path d="M201 61h27l-4 13h-20Z" fill="#c37b5d"/></>}
      {room==="Slaapkamer" && <><path d="M58 33h17v38H58Z" fill="#976950"/><path d="M74 46h126q18 0 18 15v10H74Z" fill="#9b9dc4"/><rect x="78" y="39" width="38" height="16" rx="7" fill="#fff4df"/><path d="M244 48h40v23h-40Z" fill="#b98768"/></>}
      {room==="Balkon" && <><path d="M22 33h286v39H22Zm23 0v39m35-39v39m35-39v39m35-39v39m35-39v39m35-39v39m35-39v39m35-39v39" fill="none" stroke="#587186" strokeWidth="3"/><path d="M103 55h119v10H103Z" fill="#a1724f"/></>}
      {room==="Tuin"&&<><path d="M0 62q90-37 164 0 98-27 166 0v31H0Z" fill="#83b99b"/><path d="M75 89q31-28 77-3t80-7" fill="none" stroke="#efcf9d" strokeWidth="13"/><path d="M48 70v-26m22 25v-25m220 29v-27" stroke="#498a6d" strokeWidth="3"/><g fill="#e4a0ac"><circle cx="48" cy="43" r="7"/><circle cx="70" cy="43" r="6"/><circle cx="290" cy="45" r="7"/></g></>}
    </svg>
  </section>}
  <div className="roomSlots">{shows.map(slot=>{
   const o=house.Objects.find(x=>x.Slot===slot.ID);
   return <section key={slot.ID}><strong>{slot.Label}</strong>{slot.Gate>house.Mature?<p>Beschikbaar bij {slot.Gate} volgroeide {slot.Gate===1?"plant":"planten"}</p>:o?<>{art(o)}<p>{label(o)}</p>{(o.Seat===seat||o.Seat===0)&&<button onClick={()=>{setMoving(o.ID);setSelected("opslag");}}>Verplaatsen</button>}</>:<p>Vrije plek</p>}</section>;
  })}</div>
  <details><summary>Planten en decoratie in opslag</summary>{own.some(o=>!o.Slot)?own.filter(o=>!o.Slot).map(o=><button className="option" key={o.ID} onClick={()=>{setMoving(o.ID);setSelected(shows.find(slot=>slot.Gate<=house.Mature)?.ID ?? "opslag");}}>{label(o)} verplaatsen</button>):<p>Alles heeft al een plek.</p>}</details>
  <div aria-live="polite">{item&&<form className="houseMove" onSubmit={e=>{e.preventDefault();void tend("homeMove",item.ID,house.Version,{Title:selected}).then(()=>setMoving(""));}}>
   <label>Verplaats {label(item)} naar
    <select value={selected} onChange={e=>setSelected(e.target.value)}>
      <option value="opslag">Opslag</option>
      {allSlots.filter(s=>s.Gate<=house.Mature).map(s=><option key={s.ID} value={s.ID}>{s.Room} · {s.Label}</option>)}
    </select>
   </label>
   {occupied && occupied.ID!==item.ID && <p>{label(occupied)} gaat naar {item.Slot?"de oude plek":"opslag"}.</p>}
   <button disabled={selected===(item.Slot||"opslag")}>Verplaats bevestigen</button>
   <button type="button" onClick={()=>setMoving("")}>Terug</button>
  </form>}</div>
  <button className="option" onClick={()=>void tend("homeLook","home",house.Version,{Enabled:!house.Everyday})}>{house.Everyday?"Seizoensuiterlijk tonen":"Dagelijks uiterlijk gebruiken"}</button>
 </div>;
}

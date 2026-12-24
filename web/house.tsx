import { useEffect, useState } from "react";
import { SpeciesArt } from "./collection";
import { DecorIcon } from "./shop";
import { WindowScene, type Garden, type Tend } from "./growth";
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
export default function HousePanel({ house, seat, tend, back, outside, garden, pending, initial }: {garden:Garden; pending:boolean; initial:string; house:House;seat:number;tend:Tend;back:()=>void;outside?:()=>void}) {
 const [chapterID, pickChapter] = useState("");
 const [room, choose] = useState("Woonkamer");
 const [focus, highlight] = useState(initial);
 const [moving, setMoving] = useState("");
 const [selected, setSelected] = useState("opslag");
 const item = house.Objects.find(x=>x.ID===moving);
 const occupied = house.Objects.find(x=>x.Slot===selected);
 const chapters = house.Chapters ?? [];
 const chapter = chapters.find(x=>x.ID===chapterID);
 const expansion = chapters.filter(x=>x.Unlocked).flatMap(x=>x.Slots.map(slot=>({...slot, Gate:0, Room:x.Name})));
 const allSlots = [...house.Slots, ...expansion];
 const windowOnly=chapter?.ID==="vensterbank";
 const shows = allSlots.filter(x=>windowOnly ? x.ID.startsWith("raam-") : x.Room===(chapter?.Name ?? room));
 useEffect(()=>{
   if(initial) document.getElementById("place-"+initial)?.focus();
 },[initial]);
 const pointTo = (slot:string) => {
   highlight(slot);
   document.getElementById("place-"+slot)?.focus();
 };
 const windowScene=<WindowScene garden={garden} pending={pending} arrange={pointTo}/>;
 const own = house.Objects.filter(x=>x.Seat===seat || x.Seat===0);
 const description = (o:HouseObject) => {
   const source = garden.Book?.Plants.find(p=>p.ID===o.ID)?.Source;
   return source ? label(o)+" · "+(source==="starter"?"groeiplant":source) : label(o);
 };
 const art = (o:HouseObject) => o.Kind==="plant" ? <SpeciesArt name={o.Model} level={5}/> : <DecorIcon item={o.Model}/>;
 return <div className="ourHouse">
  <label className="chapterPicker">Ruimte
    <select aria-label="Ruimte of Hoofdstuk" value={chapterID || room} onChange={event=>{
      const value=event.target.value;
      highlight("");setMoving("");
      if(rooms.includes(value)){choose(value);pickChapter("")}
      else pickChapter(value);
    }}>
      <optgroup label="Kamers">{rooms.map(r=><option key={r}>{r}</option>)}</optgroup>
      {chapters.length>0 && <optgroup label="Hoofdstukken">
        {chapters.map(c=><option key={c.ID} value={c.ID}>{c.Name}{c.Unlocked?"":" · nog gesloten"}</option>)}
      </optgroup>}
    </select>
  </label>
  {chapter ? <section data-chapter={chapter.ID}>

    {windowOnly ? <div className="chapterSceneWindow">{windowScene}</div> : chapter.Unlocked ?
      <ChapterScene chapter={chapter} pick={pointTo} objectAt={id=>{const object=house.Objects.find(x=>x.Slot===id);return object && art(object);}}/> :
      <p className="chapterProgress">Beschikbaar na {chapter.Completed} bevestigde beurten en {chapter.Mature} volgroeide planten.</p>}

  </section> : room==="Woonkamer" ? windowScene : <section className={"roomScene room-"+room.toLowerCase()}>
    <h3>{room}</h3><p>{sounds[room]}</p>
    <svg viewBox="0 0 330 93" aria-hidden="true" className="roomIllustration">
      <path d="M0 69h330v24H0Z" fill="#dcb989"/>
      {room==="Keuken" && <><path d="M30 48h267v27H30Z" fill="#467d81"/><path d="M27 44h273v7H27Z" fill="#d4a975"/><path d="M116 28v16m0-5q-16 0-15-11 10-2 15 11m0-5q5-15 14-13-1 10-14 13m39-1v15m0-6q12-13 14-7-3 8-14 7" stroke="#378163" fill="#65a778" strokeWidth="2"/></>}
      {room==="Badkamer" && <><ellipse cx="97" cy="28" rx="26" ry="23" fill="#c0dbed" stroke="#fff" strokeWidth="4"/><path d="M39 51h114q0 21-28 21H66q-27 0-27-21Z" fill="white"/><path d="M214 62q-19-34-32-35m32 35q21-39 40-40m-40 40V14m0 26-22-4m22 9 24-12m-24 20 28-10" stroke="#4b9777" strokeWidth="3" fill="none"/><path d="M201 61h27l-4 13h-20Z" fill="#c37b5d"/></>}
      {room==="Slaapkamer" && <><path d="M58 33h17v38H58Z" fill="#976950"/><path d="M74 46h126q18 0 18 15v10H74Z" fill="#9b9dc4"/><rect x="78" y="39" width="38" height="16" rx="7" fill="#fff4df"/><path d="M244 48h40v23h-40Z" fill="#b98768"/></>}
      {room==="Balkon" && <><path d="M22 33h286v39H22Zm23 0v39m35-39v39m35-39v39m35-39v39m35-39v39m35-39v39m35-39v39m35-39v39" fill="none" stroke="#587186" strokeWidth="3"/><path d="M103 55h119v10H103Z" fill="#a1724f"/></>}
      {room==="Tuin"&&<><path d="M0 62q90-37 164 0 98-27 166 0v31H0Z" fill="#83b99b"/><path d="M75 89q31-28 77-3t80-7" fill="none" stroke="#efcf9d" strokeWidth="13"/><path d="M48 70v-26m22 25v-25m220 29v-27" stroke="#498a6d" strokeWidth="3"/><g fill="#e4a0ac"><circle cx="48" cy="43" r="7"/><circle cx="70" cy="43" r="6"/><circle cx="290" cy="45" r="7"/></g></>}
    </svg>
    <div className="roomSpots">
      {shows.filter(slot=>slot.Gate<=house.Mature).map(slot=>{
        const object=house.Objects.find(x=>x.Slot===slot.ID);
        return <button className="roomSpot" key={slot.ID} onClick={()=>pointTo(slot.ID)}
          aria-label={slot.Label+" · "+(object?label(object):"inrichten")}>{object?art(object):"+"}</button>;
      })}
    </div>
  </section>}
  <div className="sillButtons">
    {(windowOnly || !chapter && room==="Woonkamer") && <button onClick={back}>Open de vensterbank</button>}
    {outside && <button onClick={outside}>Onze tuin en herinneringen</button>}
    {house.Undo && <button onClick={()=>void tend("homeUndo",house.Undo,house.Version,{})}>Verplaatsing ongedaan maken</button>}
  </div>
  <div className="roomSlots">{shows.map(slot=>{
   const o=house.Objects.find(x=>x.Slot===slot.ID);
   return <section key={slot.ID} id={"place-"+slot.ID} tabIndex={-1} data-selected={slot.ID===focus}><div><strong>{slot.Label}</strong>{slot.Gate>house.Mature?<p>Beschikbaar bij {slot.Gate} volgroeide {slot.Gate===1?"plant":"planten"}</p>:o?<p>{label(o)}</p>:<p>Vrije plek</p>}</div>
     {o ? <>{["plank","hanger"].includes(slot.ID) && art(o)}{(o.Seat===seat||o.Seat===0)&&<button onClick={()=>{setMoving(o.ID);setSelected("opslag");}}>Verplaatsen</button>}</> :
      slot.Gate<=house.Mature && <button onClick={()=>highlight(focus===slot.ID?"":slot.ID)} aria-expanded={focus===slot.ID}>Inrichten</button>}
     {!o && focus===slot.ID && slot.Gate<=house.Mature && <div className="placeOptions">{own.map(y=><button key={y.ID} onClick={()=>{setMoving(y.ID);setSelected(slot.ID)}}>{description(y)} · {allSlots.find(s=>s.ID===y.Slot)?.Label || "Opslag"}</button>)}</div>}
   </section>;
  })}</div>
  <details><summary>Planten en decoratie in opslag</summary>{own.some(o=>!o.Slot)?own.filter(o=>!o.Slot).map(o=><button className="option" key={o.ID} onClick={()=>{setMoving(o.ID);setSelected(shows.find(slot=>slot.Gate<=house.Mature)?.ID ?? "opslag");}}>{description(o)} verplaatsen</button>):<p>Alles heeft al een plek.</p>}</details>
  <div aria-live="polite">{item&&<form key={item.ID} className="houseMove" onSubmit={e=>{e.preventDefault();void tend("homeMove",item.ID,house.Version,{Title:selected}).then(()=>setMoving(""));}}>
   <label>Verplaats {label(item)} naar
    <select autoFocus value={selected} onChange={e=>setSelected(e.target.value)}>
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

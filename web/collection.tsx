import { useState } from "react";
import type { Tend } from "./growth";
import { PlantArt } from "./botany";

type Species = {ID:string; Name:string; Botanical:string; Rarity:string; Description:string; Hint:string; Fit:string};
type Specimen = { ID:string; Species:string; Name:string; Resident:string; Source:string; Seat:number; Version:number; Acquired:number; Displayed:boolean };
export type Book = {Catalogue:Species[]; Plants:Specimen[]; Unlocked:string[]; Next:string; FreeCuttings:number[]};
const botanical: Record<string,{leaf:string;color:string;stem:string}> = {
  graslelie: {leaf:"M0 8Q-18 0-24-22Q-9-13 0 8Z",color:"#76a349",stem:"#dce8a3"},
  sansevieria:{leaf:"M0 13Q-8-1-2-25Q6-27 6-10Q8 4 0 13Z",color:"#527953",stem:"#dfc85f"},
  erwtenplant:{leaf:"M0 0Q8 7 12 15",color:"#359473",stem:"#436f55"},
  alocasia:{leaf:"M0 13Q-10 1-10-9L0-17L10-9Q11 1 0 13Z",color:"#316c64",stem:"#c3d6a6"},
  orchidee:{leaf:"M0 8Q-18 7-11-3Q-17-16-7-13Q0-21 7-13Q17-16 11-3Q18 7 0 8Z",color:"#ba71a6",stem:"#f4c1d0"},
  albo:{leaf:"M0 14Q-19 6-15-8Q-11-17 0-11Q12-18 16-8Q20 7 0 14Z",color:"#33795f",stem:"#f1efc8"},
  bonsai:{leaf:"M-18 5Q-21-3-11-8Q-9-19 0-13Q11-16 14-9Q25-7 21 4Z",color:"#598351",stem:"#885945"},
};
export function SpeciesArt({name,level}:{name:string;level:number}) {
  if(name==="pilea" || name==="calathea" || name==="monstera") return <PlantArt seat={name==="pilea"?1:name==="calathea"?2:0} level={level}/>;
  const art=botanical[name];
  if(!art) return null;
  return <svg viewBox="0 0 100 106" aria-hidden="true">
    <ellipse cx="50" cy="100" rx="29" ry="3" fill="#683c2625"/>
    <path d={name==="bonsai"?"M21 83h58l-7 14H28Z":"M28 79h44l-6 19H34Z"} fill="#bc8060"/>
    <ellipse cx="50" cy={name==="bonsai"?83:79} rx={name==="bonsai"?29:22} ry="4" fill="#765346"/>
    {!level && <ellipse cx="50" cy="76" rx="4" ry="2" fill="#dfbb72"/>}
    {Array.from({length:[0,2,3,4,6,8][level]},(_,i)=>{
      const x=50+(i%2 ? -1 : 1)*(7+i*2.5), y=66-i*6;
      return <g key={i}>
        <path d={`M50 80 Q${name==="bonsai"?34:50} ${y+16} ${x} ${y}`} fill="none" stroke={name==="bonsai"?"#885945":"#5c8263"} strokeWidth={name==="bonsai"?4:2}/>
        <g transform={`translate(${x} ${y}) rotate(${(i%2?-1:1)*(name==="sansevieria"?10:25)}) scale(${level===1?.65:.8})`}>
          <path d={art.leaf} fill={name==="erwtenplant"?"none":art.color} stroke={art.stem} strokeWidth="1.3"/>
          {name==="erwtenplant" && [0,4,8,12,17].map((n,j)=><circle key={n} cx={j*3} cy={n} r="3.6" fill={art.color}/>)}
          {name==="orchidee" && <circle cx="0" cy="-3" r="4" fill="#e6c876"/>}
          {name==="albo" && <path d={i%2 ? "M0 12Q-16 4-9-6Q-4-10 0-5Z":"M0 12Q13 5 12-5Q4-5 0 1Z"} fill="#f4edcf"/>}
          {name==="alocasia" && <path d="M0 12V-16m0 12-7-4m7 7 7-5" stroke={art.stem} fill="none"/>}
        </g>
      </g>;
    })}
  </svg>;
}
export function PlantBook({ book, seat, tend }: {book:Book;seat:number;tend:Tend}) {
  const [selected,select] = useState("");
  const species=book.Catalogue.find(x=>x.ID===selected);
  const owned=book.Plants.filter(p=>p.Species===selected);
  const unlocked=book.Unlocked.includes(selected)||owned.some(p=>p.Seat===seat);
  const cycle=book.FreeCuttings[0];
  return <div className="plantBook">
    {species ? <>
      <button className="option" onClick={()=>select("")}>Terug naar het plantenboek</button>
      <section className="bookDetail">
        <SpeciesArt name={species.ID} level={unlocked?5:0}/>
        <div><h3>{species.Name}</h3><em>{species.Botanical}</em><p>{species.Rarity} · {species.Fit}</p></div>
      </section>
      <p>{species.Description}</p>
      <p>{species.Hint}</p>
      {unlocked && <div className="sillButtons">
        <button disabled={book.Next===species.ID} onClick={()=>void tend("bookNext","self",1,{Title:species.ID})}>{book.Next===species.ID?"Gekozen voor je volgende stekje":"Kies voor je volgende stekje"}</button>
        {cycle && book.Unlocked.includes(species.ID) && <button onClick={()=>void tend("bookCutting","self",cycle,{Title:species.ID})}>Kweek met stekje {cycle}</button>}
      </div>}
      {owned.map(p=><section className="bookOwned" key={p.ID}>
        <h4>{p.Name || species.Name}</h4>
        <p>{p.Resident || "Samen"} · {p.Source} · {new Date(p.Acquired).toLocaleDateString("nl-NL",{timeZone:"Europe/Amsterdam"})}</p>
        {p.Seat===seat && <><form key={p.Version} onSubmit={e=>{e.preventDefault();void tend("bookName",p.ID,p.Version,{Title:String(new FormData(e.currentTarget).get("name"))});}}><label>Naam<input name="name" maxLength={32} defaultValue={p.Name}/></label><button>Naam bewaren</button></form>
          <button className="option" disabled={p.Displayed} onClick={()=>void tend("bookDisplay",p.ID,p.Version,{Title:"vensterbank"})}>{p.Displayed?"Staat op de vensterbank":"Zet op de vensterbank"}</button></>}
      </section>)}
    </> : <div className="bookGrid">{book.Catalogue.map(item=>{
      const acquired = book.Plants.some(p=>p.Species===item.ID);
      const ready = book.Unlocked.includes(item.ID);
      return <button className={acquired||ready?"":"lockedPlant"} key={item.ID} onClick={()=>select(item.ID)}>
        <SpeciesArt name={item.ID} level={5}/><strong>{item.Name}</strong><small>{acquired?"In jullie boek":ready?"Beschikbaar":"Nog te ontdekken"}</small>
      </button>;
    })}</div>}
  </div>;
}

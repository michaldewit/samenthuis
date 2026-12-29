import { canPlace } from "./placement";
import type { House } from "./house";
import { Sheet } from "./ui";
import { useState } from "react";
import type { Tend } from "./features/growth";
import type { Climate } from "./vitality";
import { PlantArt } from "./botany";

type Species = {ID:string; Name:string; Botanical:string; Rarity:string; Description:string; Hint:string; Fit:string};
type Specimen = { ID:string; Species:string; Name:string; Resident:string; Source:string; Seat:number; Version:number; Acquired:number; Displayed:boolean; Stored:boolean; Archived:boolean };
export type Book = {
  ArchiveHistory?: { Seat:number; ArchivedAt:number; RestoredAt:number; Reason:string }[];Catalogue:Species[]; Plants:Specimen[]; Unlocked:string[]; Next:string; FreeCuttings:number[]};
const botanical: Record<string,{leaf:string;color:string;stem:string}> = {
  graslelie: {leaf:"M0 8Q-18 0-24-22Q-9-13 0 8Z",color:"#76a349",stem:"#dce8a3"},
  sansevieria:{leaf:"M0 13Q-8-1-2-25Q6-27 6-10Q8 4 0 13Z",color:"#527953",stem:"#dfc85f"},
  erwtenplant:{leaf:"M0 0Q8 7 12 15",color:"#359473",stem:"#436f55"},
  alocasia:{leaf:"M0 13Q-10 1-10-9L0-17L10-9Q11 1 0 13Z",color:"#316c64",stem:"#c3d6a6"},
  orchidee:{leaf:"M0 8Q-18 7-11-3Q-17-16-7-13Q0-21 7-13Q17-16 11-3Q18 7 0 8Z",color:"#ba71a6",stem:"#f4c1d0"},
  albo:{leaf:"M0 14Q-19 6-15-8Q-11-17 0-11Q12-18 16-8Q20 7 0 14Z",color:"#33795f",stem:"#f1efc8"},
  varen:{leaf:"M0 12Q-6-4-21-9Q-12-22 0 12M0 5Q-4-12 1-27Q8-12 0 5M-1 9Q9-15 23-16Q17-1-1 9Z",color:"#69a66d",stem:"#c4d68f"},
  bergpalm:{leaf:"M0 15Q-10-17-23-16Q-21-22-16-22L0 2L-12-26L-5-26L2 0L5-28L11-25L5 1L20-24L23-19L8 4L27-14L27-8L0 15Z",color:"#4c895d",stem:"#afc993"},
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
export function PlantBook({ back, close, message, photos, book, house, seat, tend, climate, pending }: {
  back:()=>void; close:()=>void; message:string; photos?:()=>void; book:Book; house?:House; seat:number; tend:Tend; climate?:Climate; pending:boolean;
}) {
  const [selected,select] = useState("");
  const species=book.Catalogue.find(x=>x.ID===selected);
  const owned=book.Plants.filter(p=>p.Species===selected);
  const unlocked=book.Unlocked.includes(selected)||owned.some(p=>p.Seat===seat);
  const cycle=book.FreeCuttings[0];
  const archived=book.Plants.filter(p=>p.Archived);
  const canDisplay = (id: string) => {
    const object = house?.Objects.find(item => item.ID === id);
    return !house || !object || canPlace(house, object, "raam-" + seat);
  };
  return <Sheet key={selected} back={species?()=>select(""):back} close={close} title="Plantenboek" message={message}>
    <div className="plantBook">
    {species ? <>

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
        {p.Archived && <p>In het herbarium</p>}
        {p.Seat===seat && p.Stored && p.Source!=="starter" && <button className="option"
          onClick={()=>void tend("bookArchive",p.ID,p.Version,{Enabled:!p.Archived})}>
          {p.Archived?"Terug naar opslag":"Bewaar in het herbarium"}
        </button>}
        {p.Seat===seat && !p.Archived && <><form key={p.Version} onSubmit={e=>{e.preventDefault();void tend("bookName",p.ID,p.Version,{Title:String(new FormData(e.currentTarget).get("name"))});}}><label>Naam<input name="name" maxLength={32} defaultValue={p.Name}/></label><button>Naam bewaren</button></form>
          <button className="option" disabled={p.Displayed || !canDisplay(p.ID)} onClick={()=>void tend("bookDisplay",p.ID,p.Version,{Title:"vensterbank"})}>{p.Displayed?"Staat op de vensterbank":canDisplay(p.ID)?"Zet op de vensterbank":"Maak eerst de vensterbank vrij"}</button></>}
      </section>)}
    </> : <>
      {photos&&<button className="option" onClick={photos}>Echte planten en foto’s</button>}
      <details><summary>Herbarium</summary>
        {archived.length ? archived.map(p=><button className="option" key={p.ID} onClick={()=>select(p.Species)}>
          {p.Name || book.Catalogue.find(item=>item.ID===p.Species)?.Name}
        </button>) : !book.ArchiveHistory?.length && <p>Hier kun je een zelfgekweekt stekje uit je opslag bewaren.</p>}
        {!!book.ArchiveHistory?.length && <ul className="plantArchiveHistory">
          {book.ArchiveHistory.map(record => {
            const shared = record.Seat === 0;
            const archive = shared ? climate?.SharedArchive : climate?.PersonalArchive;
            return <li key={record.Seat + ":" + record.ArchivedAt}>
              <p>{shared ? "Jullie plant" : "Mijn plant"} · {new Date(record.ArchivedAt).toLocaleDateString("nl-NL",{timeZone:"Europe/Amsterdam"})}</p>
              {record.RestoredAt ?
                <p>Hersteld op {new Date(record.RestoredAt).toLocaleDateString("nl-NL",{timeZone:"Europe/Amsterdam"})}</p> :
                <><p>Tijdelijk in het archief</p>
                  {!pending && archive?.Archived && <button className="option" onClick={() =>
                    void tend("vitalityArchive", shared ? "shared" : "personal", archive.Revision+1, {Quantity:"restore"})}>
                    Herstel deze plant
                  </button>}
                </>}
            </li>;
          })}
        </ul>}
      </details>
      <div className="bookGrid">{book.Catalogue.map(item=>{
      const acquired = book.Plants.some(p=>p.Species===item.ID);
      const ready = book.Unlocked.includes(item.ID);
      return <button className={acquired||ready?"":"lockedPlant"} key={item.ID} onClick={()=>select(item.ID)}>
        <SpeciesArt name={item.ID} level={5}/><strong>{item.Name}</strong><small>{acquired?"In jullie boek":ready?"Beschikbaar":"Nog te ontdekken"}</small>
      </button>;
    })}</div></>}
  </div></Sheet>;
}

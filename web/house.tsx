import { canPlace } from "./placement";
import { rooms } from "./roomCatalogue";
import { Neighbourhood, fields, presets, defaults, interiors, interiorID } from "./facade";
import { Street } from "./Street";
import { Archive, Fence, Undo2, Settings2 } from "lucide-react";
import { useState, useContext } from "react";
import { SpeciesArt } from "./collection";
import { DecorIcon } from "./shop";
import { PlantArt } from "./botany";
import { starterFor, plantSnapshot, WindowScene, type Garden, type Tend } from "./features/growth";
import { ChapterScene, type Chapter } from "./world";
import { RoomTasks } from "./roomTasks";
import type { ComponentProps } from "react";
import "./house.css";

type Slot = { ID:string; Room:string; Label:string; Gate:number; Floor?:boolean };
export type HouseObject = {ID:string;Name:string;Kind:string;Model:string;Slot:string;Seat:number;ArchivedSlot?:string;FloorFurniture?:boolean};
export type House = {
  Facade:string; FacadeVersion:number;
  Version:number; Mature:number; Everyday:boolean; FirstContribution:boolean; Anniversary:boolean;
  Season:string; Undo:string; Slots:Slot[]; Objects:HouseObject[];
  Chapters?: Chapter[];
};
const plantNames: Record<string,string> = {
  pilea:"Pannenkoekplant",calathea:"Calathea",monstera:"Monstera",albo:"Monstera albo",erwtenplant:"Erwtenplant",
  sansevieria:"Sansevieria",graslelie:"Graslelie",alocasia:"Alocasia",orchidee:"Orchidee",bonsai:"Bonsai",
  clay:"Kleipot",blue:"Keramieken pot",hanger:"Hangpot",shelf:"Eiken plank",can:"Gieter",chair:"Tuinbankje",garland:"Raamslinger",lantern:"Seizoenslantaarn",variegated:"Bonte bladvariant",
};
const label = (o:HouseObject) => o.Name || plantNames[o.Model] || (o.Model.startsWith("project-") ? "Projectdecoratie" : o.Model);
export default function HousePanel({ exterior, edit, house, seat, tend, outside, garden, pending, initial, room, chooseRoom, tasks, waiting, openTask, tasksExpanded }: {exterior:boolean;edit:()=>void;garden:Garden; pending:boolean; initial:string; house:House;seat:number;tend:Tend;outside?:()=>void;
 room:string;chooseRoom:(room:string)=>void;tasks:ComponentProps<typeof RoomTasks>["tasks"];
 waiting:ReadonlySet<string>;openTask:(id:string)=>void;tasksExpanded:boolean;
}) {
 const chapterID = rooms.includes(room) ? "" : room;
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
 const [extra, showExtra] = useState("");
 const selectedSlot=shows.find(s=>s.ID===focus);
 const object=house.Objects.find(o=>o.Slot===selectedSlot?.ID);
 const windowView=windowOnly || (!chapter && room==="Woonkamer");
 const pointTo = (slot:string) => {
   highlight(slot); setMoving(""); showExtra("");
 };
 const stored=house.Objects.filter(o=>!o.Slot && (!o.Seat||o.Seat===seat));
 const own = house.Objects.filter(x=>x.Seat===seat || x.Seat===0);
 const description = (o:HouseObject) => {
   const source = garden.Book?.Plants.find(p=>p.ID===o.ID)?.Source;
   return source ? label(o)+" · "+(source==="starter"?"groeiplant":source) : label(o);
 };
 const selectedPlant=starterFor(garden,object);
 const sceneObject = (o:HouseObject) => {
   const plant=starterFor(garden,o);
   if (!plant) return {name:description(o),art:o.Kind==="plant" ? <SpeciesArt name={o.Model} level={5}/> : <DecorIcon item={o.Model}/>};
   const {level,condition,summary}=plantSnapshot(garden,plant);
   return {name:description(o)+" · "+summary,art:<PlantArt seat={plant.Seat} level={level} state={condition?.State}/>};
 };
 if(exterior) {
   const previewRoom = chapter?.Room ?? room;
   const inside = ["Keuken", "Badkamer", "Slaapkamer"].includes(previewRoom) ? previewRoom : "Woonkamer";
   return <Exterior house={house} pending={pending} tend={tend}>
     <ChapterScene room={inside} focus="" pick={()=>{}} objectAt={id=>{
       const o = house.Objects.find(o=>o.Slot===id);
       return o && sceneObject(o);
     }} slots={house.Slots.filter(s=>s.Room===inside && !s.ID.startsWith("raam-") && s.Gate<=house.Mature && house.Objects.some(o=>o.Slot===s.ID))} preview/>
   </Exterior>;
 }
 return <div className="ourHouse">
  <label className="chapterPicker">Ruimte
    <select aria-label="Ruimte of Hoofdstuk" value={chapterID || room} onChange={event=>{
      const value=event.target.value;
      pointTo("");
      chooseRoom(value);
    }}>
      <optgroup label="Kamers">{rooms.map(r=><option key={r}>{r}</option>)}</optgroup>
      {chapters.length>0 && <optgroup label="Hoofdstukken">
        {chapters.map(c=><option key={c.ID} value={c.ID}>{c.Name}{c.Unlocked?"":" · nog gesloten"}</option>)}
      </optgroup>}
    </select>
  </label>
  {pending && <p role="status" className="sillPending">Je ziet de laatst bevestigde inrichting en plantstatus.</p>}
  <div data-chapter={chapter?.ID} className="roomIllustration">
    {chapter && !chapter.Unlocked ?
      <p className="chapterProgress">Beschikbaar na {chapter.Completed} bevestigde beurten en {chapter.Mature} volgroeide planten.</p> :
      windowView ? <WindowScene garden={garden} pending={pending} arrange={pointTo} selectedSlot={focus}/> :
      <ChapterScene room={room} chapter={chapter} pick={pointTo} focus={focus}
        slots={shows.filter(s=>s.Gate<=house.Mature)}
        objectAt={id=>{
          const o=house.Objects.find(o=>o.Slot===id);
          return o && sceneObject(o);
        }}/> }
    {(!chapter || chapter.Unlocked) && <RoomTasks key={room} room={chapter?.Room ?? room}
      tasks={tasks} waiting={waiting} openTask={openTask} expanded={tasksExpanded}/> }
  </div>
  <div className="roomTools">
    <button aria-label="Planten en decoratie in opslag" aria-expanded={extra==="storage"}
      onClick={()=>{setMoving("");showExtra(extra==="storage"?"":"storage")}}><Archive/>Opslag ({stored.length})</button>
    {outside&&<button aria-label="Onze tuin en herinneringen" onClick={outside}><Fence/>Tuin</button>}
    {house.Undo&&<button aria-label="Verplaatsing ongedaan maken" title="Verplaatsing ongedaan maken"
      onClick={()=>void tend("homeUndo",house.Undo,house.Version,{})}><Undo2/></button>}
    <button aria-label="Uiterlijk" onClick={edit}><Settings2/></button>
  </div>
  {!item && (extra==="storage" ? <section className="roomPanel">
    <strong>Planten en decoratie in opslag</strong>
    {stored.length ? stored.map(o=><button className="option" key={o.ID} onClick={()=>{
      setMoving(o.ID);setSelected(shows.find(s=>s.Gate<=house.Mature && canPlace(house,o,s.ID))?.ID??"");
    }}>{description(o)} verplaatsen</button>):<p>Alles heeft al een plek.</p>}
  </section> :
    shows.length>0 && <div className="roomSlots">
      {shows.length===1 ? !selectedSlot && <button className="singleSpot" onClick={()=>pointTo(shows[0].ID)}>
        {shows[0].Label} · {shows[0].Gate>house.Mature?"nog gesloten":house.Objects.find(o=>o.Slot===shows[0].ID)?.Name || "Vrije plek"}
      </button> : <select aria-label="Plek bekijken" value={selectedSlot?.ID??""} onChange={e=>pointTo(e.target.value)}>
        <option value="">Kies een plek in deze ruimte</option>
        {shows.map(s=><option key={s.ID} value={s.ID}>{s.Label} · {s.Gate>house.Mature?"nog gesloten":house.Objects.find(o=>o.Slot===s.ID)?.Name || "Vrije plek"}</option>)}
      </select>}
      {selectedSlot&&<section data-selected="true" aria-live="polite">
        <strong>{selectedSlot.Label}</strong>
        {selectedSlot.Gate>house.Mature ? <p>Beschikbaar bij {selectedSlot.Gate} volgroeide {selectedSlot.Gate===1?"plant":"planten"}.</p> : object ?
          <><p>{label(object)}</p>
            {selectedPlant && <p className="roomGrowth">{plantSnapshot(garden,selectedPlant).summary}</p>}
            <small>{object.Kind==="decor"?"Decoratie":garden.Book?.Plants.some(p=>p.ID===object.ID&&p.Source==="starter")?"Groeiplant":"Sierplant"} · {garden.Plants.find(p=>p.Seat===object.Seat)?.Resident||"Samen"}</small>
            {(!object.Seat||object.Seat===seat)&&<button className="option" onClick={()=>{setMoving(object.ID);setSelected("opslag")}}>Verplaatsen</button>}
          </> : <div className="placeOptions">
            <p>Vrije plek</p>
            <select aria-label="Plant of decoratie kiezen" value="" onChange={e=>{setMoving(e.target.value);setSelected(selectedSlot.ID)}}>
              <option value="">Kies een plant of decoratie</option>
              {own.filter(y=>canPlace(house,y,selectedSlot.ID)).map(y=><option key={y.ID} value={y.ID}>{description(y)} · {allSlots.find(s=>s.ID===y.Slot)?.Label||"Opslag"}</option>)}
            </select>
          </div>}
      </section>}

    </div>)}
  <div aria-live="polite">{item&&<form key={item.ID} className="houseMove" onSubmit={e=>{e.preventDefault();if(!selected || !canPlace(house,item,selected))return;void tend("homeMove",item.ID,house.Version,{Title:selected}).then(()=>pointTo(shows.some(s=>s.ID===selected)?selected:item.Slot));}}>
   <label>Verplaats {label(item)} naar
    <select autoFocus value={selected} onChange={e=>setSelected(e.target.value)}>
      <option value="" disabled>Kies een passende plek</option>
      {item.Slot && <option value="opslag">Opslag</option>}
      {allSlots.filter(s=>s.Gate<=house.Mature && canPlace(house,item,s.ID)).map(s=><option key={s.ID} value={s.ID}>{s.Room} · {s.Label}</option>)}
    </select>
   </label>
   {occupied && occupied.ID!==item.ID && <p>{label(occupied)} gaat naar {item.Slot?"de oude plek":"opslag"}.</p>}
   <button disabled={!selected || !canPlace(house,item,selected)}>Verplaats bevestigen</button>
   <button type="button" onClick={()=>setMoving("")}>Terug</button>
  </form>}</div>
 </div>;
}

function Exterior({house,pending,tend,children}:{house:House;pending:boolean;tend:Tend;children:React.ReactNode}) {
  const [inside, showInside] = useState(false);
  const home=useContext(Neighbourhood)!;
  const [draft,setDraft]=useState({value:house.Facade ?? defaults,version:house.FacadeVersion});
  const parts=draft.value.split(".");
  const style = interiorID(draft.value);
  const changed=draft.value.replace(/\.basis$/, "")!==house.Facade;
  const changedInside=style!==interiorID(house.Facade);
  const stale=draft.version!==house.FacadeVersion && changed;
  function update(index:number,value:string){
    const next=[...parts];
    next[index]=value;
    if(index===0 && parts[1]===presets[parts[0]]) next[1]=presets[value];
    if (next[5]==="basis" && interiorID(house.Facade)==="basis") next.pop();
    setDraft({value:next.join("."),version:changed?draft.version:house.FacadeVersion});
  }
  return <div className="ourHouse exterior">

    <div className="lookSwitch" role="group" aria-label="Uiterlijk aanpassen">
      <button aria-pressed={!inside} onClick={()=>showInside(false)}>Buiten</button>
      <button aria-pressed={inside} onClick={()=>showInside(true)}>Binnen</button>
    </div>
    {inside ? <>
      <div role="img" aria-label={"Voorbeeld · "+interiors[style].name}>
        <Neighbourhood.Provider value={{...home,facade:draft.value}}>
          {children}
        </Neighbourhood.Provider>
      </div>
      <div className="styleChoices" role="group" aria-label="Interieurstijl">
        {Object.entries(interiors).map(([id,p])=>
          <button key={id} aria-pressed={id===style} onClick={()=>update(5,id)}>
            <span aria-hidden="true" style={{background:`linear-gradient(105deg,${p.floor} 31%,${p.fabric} 32% 65%,${p.deep} 66%)`}}/>
            {p.name}
          </button>)}
      </div>
    </> : <>
    <div className="facadePreview" aria-label="Voorbeeld van de gevel" role="img">
      <Street preview home={{...home,facade:draft.value}}/>
    </div>
    <div className="finishOptions">
      {fields.map((field,i)=><label key={field.label}>{field.label}
        <select autoFocus={i===0} aria-label={field.label} value={parts[i]} onChange={e=>update(i,e.target.value)}>
          {Object.entries(field.choices).map(([key,name])=><option value={key} key={key}>{name}</option>)}
        </select>
      </label>)}
    </div>
    </>}
    {stale ? <button className="option" onClick={()=>setDraft({value:house.Facade,version:house.FacadeVersion})}>
      {inside?"Uiterlijk":"Gevel"} gewijzigd · nieuwste versie laden
    </button> : <button className="primary" disabled={pending || !changed || !draft.version}
      onClick={()=>void tend("facade","home",draft.version,{Quantity:draft.value})}>
      {pending?"Wacht op synchronisatie":changed?(changedInside || inside ? "Uiterlijk opslaan" : "Gevel opslaan"):inside?"Huidig interieur":"Huidige gevel"}
    </button>}
    {!inside && <button className="option" disabled={pending} onClick={()=>void tend("homeLook","home",house.Version,{Enabled:!house.Everyday})}>
      {house.Everyday?"Seizoensuiterlijk tonen":"Dagelijks uiterlijk gebruiken"}
    </button>}
  </div>;
}

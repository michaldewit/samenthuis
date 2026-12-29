import { SeasonArt } from "./seasonArt";
import { useState } from "react";
import { CalendarDays, Flower2, Sprout } from "lucide-react";
import type { Tend } from "./features/growth";
import "./outside.css";

export type Outside = {
 Projects:{ID:string; Title:string; Creator:string; Count:number; Done:number; Awarded:boolean}[];
 Memories:{ID:string;Kind:string;Title:string;At:number;Starred:boolean}[];
 Years:{Year:number;Chores:number;Drops:number;Days:number;Sun:number;Flowers:number;Plants:number;Projects:number}[];
 Since:number; Anniversary:boolean;
};
const titles:Record<string,string> = {lente:"Lente",zomer:"Zomer",herfst:"Herfst",winter:"Winter"};
export default function OutsidePanel({ model, season, everyday, tasks, tend, back, memories, photos }: {
  model:Outside; season:string; everyday:boolean; tasks:{id:string;title:string;status:string;care:number}[];
  tend:Tend; back:()=>void; memories:()=>void; photos:()=>void;
}){
 const [selected,choose]=useState<string[]>([]);
 const [screen,show]=useState("Tuin");
 const [year,setYear]=useState(0);
 const [favourites,filterFavourites]=useState(false);
 const stats=model.Years[year];
 const active=tasks.filter(x=>x.status==="open" && !x.care);
 const samples:Record<string,string[]>={lente:["tulp","hyacint","narcis"],zomer:["zonnebloem","citrus","lavendel"],herfst:["pompoen","herfstblad","herfstlamp"],winter:["amaryllis","miniatuurboom","lichtjes"]};
 return <div className="outside">
  <button className="option" onClick={back}>Terug naar Ons huis</button>
  <div className="houseRooms">{["Tuin","Herinneringen","Jaaroverzicht"].map(tab=><button aria-pressed={screen===tab} key={tab} onClick={()=>show(tab)}>{tab}</button>)}</div>
  {screen==="Tuin"&&<>
   <div className="seasonScene"><h3>{everyday?"Onze tuin":titles[season]+" in de tuin"}</h3><div>{(everyday?["citrus","lavendel"]:samples[season]??[]).map(item=><SeasonArt key={item} item={item}/>)}</div></div>
   <button className="option" onClick={back}><Sprout/>Bloemenbed, terras en daktuin inrichten</button>
   <h3>Samen aan een project</h3>
   <p>Bundel twee tot acht open beurten. De bestaande planning en verantwoordelijkheden lopen door.</p>
   {active.length>=2 ? <details><summary>Nieuw project maken</summary><form onSubmit={event=>{
    event.preventDefault();
    const form=event.currentTarget;
    void tend("project","new",1,{Title:String(new FormData(form).get("title")),Targets:selected}).then(()=>{choose([]);form.reset();});
   }}>
    <label>Projectnaam<input name="title" required maxLength={70}/></label>
    <fieldset><legend>Open taken</legend>{active.map(task=><label key={task.id}><input type="checkbox" checked={selected.includes(task.id)} disabled={selected.length===8&&!selected.includes(task.id)} onChange={e=>choose(e.target.checked?[...selected,task.id]:selected.filter(x=>x!==task.id))}/>{task.title}</label>)}</fieldset>
    <button disabled={selected.length<2}>Project bewaren</button>
   </form></details> : <p>Er zijn nu minder dan twee geschikte open beurten.</p>}
   {model.Projects.map(p=><section key={p.ID} className="bookOwned"><h4>{p.Title}</h4><p>{p.Creator} · {p.Done} van {p.Count} bevestigd</p>{p.Awarded&&<p>Projectdecoratie beschikbaar bij Ons huis.</p>}</section>)}
  </>}
  {screen==="Herinneringen"&&<>
    {model.Anniversary&&<div className="seasonScene"><h3>Jullie groeiverjaardag</h3><p>De bonsai markeert het jaar sinds jullie eerste groei.</p></div>}
    <button className="option" onClick={photos}><Flower2/>Echte planten en foto’s</button>
    <button className="option" onClick={memories}><CalendarDays/>Week in bloei</button>
    <button className="option" aria-pressed={favourites} onClick={()=>filterFavourites(!favourites)}>{favourites?"Alle herinneringen":"Mijn favorieten tonen"}</button>
    {!model.Memories.length ? <p>Hier verschijnen jullie eigen momenten zodra er iets te bewaren is.</p> : <ol className="memoryList">{model.Memories.filter(m=>!favourites || m.Starred).map(m=><li key={m.ID}><time dateTime={new Date(m.At).toISOString()}>{new Date(m.At).toLocaleDateString("nl-NL",{timeZone:"Europe/Amsterdam",day:"numeric",month:"long",year:"numeric"})}</time><div>{m.Title}</div><button className="option" aria-pressed={m.Starred} onClick={()=>void tend("memoryStar",m.ID,1,{Enabled:!m.Starred})}>{m.Starred?"Favoriet wissen":"Bewaar als favoriet"}</button></li>)}</ol>}
  </>}
  {screen==="Jaaroverzicht"&&stats&&<>
    <label>Jaar<select value={year} onChange={e=>setYear(Number(e.target.value))}>{model.Years.map((y,i)=><option value={i} key={y.Year}>{y.Year}</option>)}</select></label>
    {stats.Chores+stats.Flowers+stats.Projects===0 ? <p>Een rustig jaar. Er zijn nog geen bevestigde groeimomenten in dit overzicht.</p> :
    <dl className="outsideYear">{([[stats.Chores,"Bevestigde taken"],[stats.Drops,"Druppels"],[stats.Days,"Groeidagen"],[stats.Sun,"Zonnedagen"],[stats.Flowers,"Bloemen"],[stats.Plants,"Volgroeide planten"],[stats.Projects,"Projecten"]] as const).map(([n,word])=><div key={word}><dt>{word}</dt><dd>{n}</dd></div>)}</dl>}
  </>}
 </div>;
}

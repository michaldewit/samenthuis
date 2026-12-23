import { useState } from "react";
import { CalendarDays, Flower2, Sprout } from "lucide-react";
import type { Tend } from "./growth";
import "./outside.css";

export type Outside = {
 Projects:{ID:string; Title:string; Creator:string; Count:number; Done:number; Awarded:boolean}[];
 Memories:{ID:string;Kind:string;Title:string;At:number;Starred:boolean}[];
 Years:{Year:number;Chores:number;Drops:number;Days:number;Sun:number;Flowers:number;Plants:number;Projects:number}[];
 Since:number; Anniversary:boolean;
};
const titles:Record<string,string> = {lente:"Lente",zomer:"Zomer",herfst:"Herfst",winter:"Winter"};
export function SeasonArt({ item }: {item:string}){
 return <svg viewBox="0 0 80 68" aria-hidden="true" className="seasonArt">
  <ellipse cx="39" cy="62" rx="29" ry="4" fill="#294f4928"/>
  {item==="pompoen" ? <><ellipse cx="38" cy="46" rx="25" ry="15" fill="#e5974e"/><ellipse cx="38" cy="46" rx="12" ry="15" fill="#edab5e"/><path d="M38 32q-1-8 6-9" fill="none" stroke="#466d54" strokeWidth="4"/></> :
   ["miniatuurboom","citrus"].includes(item) ? <><path d="M37 34h6v25h-6Z" fill="#916849"/>{item==="miniatuurboom"?<path d="M40 4 23 28h9L19 44h42L48 28h9Z" fill="#368365"/>:<><circle cx="40" cy="24" r="20" fill="#62a165"/><g fill="#eaa545"><circle cx="31" cy="17" r="4"/><circle cx="46" cy="13" r="4"/><circle cx="51" cy="28" r="4"/><circle cx="34" cy="31" r="4"/></g></>}</> :
   ["lichtjes","lentevlag"].includes(item) ? <><path d="M9 18q31 40 63 0" stroke="#48667c" fill="none" strokeWidth="3"/>{[15,26,40,54,66].map((x,i)=><path key={x} d={`M${x} ${19+12*Math.sin(i*.8)}v13l7-4Z`} fill={i%2?"#d48779":"#f4c968"}/>)}</> :
   item==="zomerstoel" ? <path d="M20 16h7l9 21h28v6H54l9 18h-6L46 43H33L22 61h-6l13-22Z" fill="#bc845c"/> :
   item==="herfstlamp" ? <><path d="M29 26h23l4 30H24Z" fill="#b36f55"/><rect x="31" y="34" width="18" height="16" rx="4" fill="#ffd28b"/><path d="M34 26q-1-15 5-15 8 0 7 15" fill="none" stroke="#725344" strokeWidth="3"/></> :
   <>{[24,41,57].map((x,i)=>{
    const y=15+i*6;
    const fill=item==="lavendel"||item==="hyacint"?"#9979ad":item==="herfstblad"?"#cc8052":item==="narcis"||item==="zonnebloem"?"#edb848":item==="amaryllis"?"#bd526d":"#dd687f";
    return <g key={x}><path d={`M39 59Q${x} 46 ${x} ${y}m3 19q13-8 13-2-4 7-13 7`} fill="none" stroke="#4e926e" strokeWidth="2"/>
     {item==="hyacint"||item==="lavendel"?[0,4,8,12].map(n=><ellipse key={n} cx={x+(n%8?2:-2)} cy={y+n} rx="4" ry="3" fill={fill}/>):<path d={`M${x} ${y+9}q-13-3-8-14l6 3 3-7 4 6 6-2q3 11-11 14`} fill={fill}/>}
    </g>;
   })}</>}
 </svg>;
}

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

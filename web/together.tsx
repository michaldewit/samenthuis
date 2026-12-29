import { useState } from "react";
import type { Tend } from "./features/growth";

const flowers = {
  tulp: ["Tulp","#dd6170"],
  roos: ["Roos","#bb446b"],
  zonnebloem: ["Zonnebloem","#df9c25"],
  madelief: ["Madelief","#f5eee3"],
  korenbloem: ["Korenbloem","#5682c1"],
};
type Kind = keyof typeof flowers;
type Flower = { Sender: string; Recipient: string; Kind: Kind; Note: string; Sent: number };
export type Week = {Start:string; Closed:boolean; Chores:number; Drops:number; Sun:number; Chains:number; Flowers:number; Open:number; Planned:number; Mature:number; Highlight:string; Pot:string };
export type Together = { Days: number; Flowers: Flower[]; Weeks: Week[] };
export function Bloom({ kind }: { kind: Kind }) {
  const [,color] = flowers[kind];
  return <svg className="bloom" viewBox="0 0 38 54" aria-hidden="true">
    <path d="M19 48V21m0 17q-13 0-13-9 9 1 13 9m0 4q10-13 14-7-2 6-14 7" fill="#7ba989" stroke="#467c61"/>
    {kind === "tulp" ? <path d="M19 25Q5 23 6 6l7 4 6-6 6 6 7-4Q33 23 19 25Z" fill={color}/> :
     kind === "roos" ? <><path d="M19 27Q5 28 5 16Q2 8 10 6Q13 0 20 5Q30 0 32 10Q38 19 28 24Z" fill={color}/><path d="M12 16q3-12 12-6 7 6-3 10-7 0-4-5" fill="none" stroke="#f3a8b7" strokeWidth="2"/></> :
     <>{Array.from({length:kind === "zonnebloem" ? 12 : kind === "madelief" ? 9 : 6},(_,i)=><ellipse key={i} rx="3.2" ry={kind === "korenbloem" ? 6 : 7} cx="19" cy="9" fill={color} stroke={kind === "madelief" ? "#d8ccbb" : color} transform={`rotate(${i*360/(kind === "zonnebloem" ? 12 : kind === "madelief" ? 9 : 6)} 19 17)`}/>)}<circle cx="19" cy="17" r="5" fill={kind === "zonnebloem" ? "#734b39" : "#e6b950"}/></>}
  </svg>;
}
const date = (d: Date) => d.toLocaleDateString("nl-NL",{timeZone:"Europe/Amsterdam",day:"numeric",month:"long",year:"numeric"});

export function Appreciation({ model, recipient, task, tend }: {model:Together; recipient:string; task:string; tend:Tend}) {
  const [kind,select] = useState<Kind>("tulp");
  return <div className="appreciation">
    <p>Een bedankje voor {recipient}. Ook voor iets dat niet op de takenlijst staat.</p>
    <form onSubmit={event=>{
      event.preventDefault();
      const form = event.currentTarget;
      void tend("flower",task || "partner",1,{Title:kind,Quantity:String(new FormData(form).get("note"))});
      form.reset();
    }}>
      <fieldset><legend>Kies een bloem</legend><div className="flowerOptions">{(Object.keys(flowers) as Kind[]).map(value=><button type="button" aria-pressed={kind===value} onClick={()=>select(value)} key={value}><Bloom kind={value}/>{flowers[value][0]}</button>)}</div></fieldset>
      <label>Bericht (optioneel)<input name="note" maxLength={180}/></label>
      <button>Verstuur naar {recipient}</button>
    </form>
    <h3>Jullie vaas</h3>
    <div className="vase" aria-hidden="true">{model.Flowers.slice(0,5).map((f,i)=><Bloom kind={f.Kind} key={i}/>)}<div/></div>
    {model.Flowers.length ? <ul>{model.Flowers.map((f,i)=><li key={i}><Bloom kind={f.Kind}/><div><strong>{f.Sender} voor {f.Recipient}</strong><p>{f.Note || flowers[f.Kind][0]}</p><small>{date(new Date(f.Sent))}</small></div></li>)}</ul> : <p>Er staat nog geen bloem in de vaas.</p>}
  </div>;
}
export function Recap({ model,tend,today,loadWeek }: {model:Together;tend:Tend;today:string;loadWeek:(day:string)=>Promise<Week|undefined>}){
  const [index,choose] = useState(0);
  const [previous,showPrevious] = useState<Week>();
  const w = previous || model.Weeks[index];
  return <div className="recap">
    <label>Week <select value={index} onChange={e=>{showPrevious(undefined);choose(Number(e.target.value));}}>{model.Weeks.map((week,i)=><option key={week.Start} value={i}>{date(new Date(week.Start+"T12:00Z"))}</option>)}</select></label>
    <details><summary>Een oudere week openen</summary><form onSubmit={e=>{e.preventDefault();void loadWeek(String(new FormData(e.currentTarget).get("day"))).then(showPrevious);}}>
      <label>Een datum in die week <input name="day" type="date" max={today} required/></label><button>Week openen</button>
      </form></details>
    {previous && <p>Week vanaf {date(new Date(previous.Start+"T12:00Z"))}</p>}
    <p>{model.Days} groeidagen in totaal</p>
    {!w.Closed && <p>Deze week is nog bezig.</p>}
    {!w.Chores && !w.Planned && !w.Flowers ? <p>Een rustige week. Je vensterbank groeit verder wanneer er weer bijdragen zijn.</p> : <>
      <dl><div><dt>Bevestigde taken</dt><dd>{w.Chores}</dd></div><div><dt>Druppels</dt><dd>{w.Drops}</dd></div><div><dt>Zonnedagen</dt><dd>{w.Sun}</dd></div><div><dt>Samen afgeronde wasketens</dt><dd>{w.Chains}</dd></div><div><dt>Bloemen</dt><dd>{w.Flowers}</dd></div><div><dt>Nieuwe volgroeide planten</dt><dd>{w.Mature}</dd></div></dl>
      {w.Highlight && <p>{w.Highlight} Dat leverde de monstera een nieuw blad op.</p>}
      {!!w.Planned && <p>{w.Planned-w.Open} van {w.Planned} afgesproken beurten afgerond.</p>}
    </>}
    {w.Closed && w.Planned>0 && <details><summary>Een idee voor volgende week</summary><p>{w.Open ? "Kies samen één open beurt die bij jullie tijd en energie past." : "Gebruik dezelfde verdeling als die goed beviel, of kies één klus om samen te doen."}</p></details>}
    {w.Pot && <div className="weekCutting"><h3>Weekstekje</h3>{w.Pot==="glas" ? <><p>Dit stekje wacht in een glas.</p><div className="sillButtons"><button onClick={()=>void tend("weekPot",w.Start,1,{Title:"klei"})}>Terracotta · gratis</button><button onClick={()=>void tend("weekPot",w.Start,1,{Title:"zee"})}>Blauw keramiek · gratis</button></div></> : <p>Geplant in {w.Pot==="zee" ? "blauw keramiek" : "terracotta"}.</p>}</div>}
  </div>;
}

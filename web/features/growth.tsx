import { PlantArt, type Pot } from "../botany";
import { WindowCat, WindowFrame } from "../windowArt";
import { stages as health, CatNotice, GrowthSettings, PlantCondition, type Climate } from "../vitality";
import { ChevronRight, Droplet, Sprout, Sun } from "lucide-react";
import { lazy, Suspense, useContext, useState } from "react";
import { Neighbourhood } from "../facade";
import { SceneWeather } from "../sceneWeather";
import { Street } from "../Street";
import "./growth.css";
import type { Outside } from "../outside";
import type { House, HouseObject } from "../house";
import type { Shop } from "../shop";
import type { Book } from "../collection";
import type { Together } from "../together";

const DecorIcon = lazy(() =>
  import("../shop").then((module) => ({ default: module.DecorIcon })),
);
const SpeciesArt = lazy(() =>
  import("../collection").then((module) => ({ default: module.SpeciesArt })),
);

type Plant = { Seat: number; Total: number; Version: number; Name: string; Resident: string; Pots: string[] | null };
export type Garden = { Seat: number; Version: number; Visible: boolean; Plants: Plant[]; Stages: number[]; SunToday: boolean; SunContributors?: number; Together?: Together; Book?: Book; Shop?: Shop; House?: House; Outside?: Outside; Climate?: Climate };
export type Tend = (kind: string, target: string, version: number, fields: { Title?: string; Enabled?: boolean; Quantity?: string; Minutes?: number; From?: string; Targets?: string[] }) => Promise<void>;
const species = ["Monstera", "Pannenkoekplant", "Calathea"];
const stages = ["Zaadje", "Ontkiemd", "Jong plantje", "In de groei", "Volwassen", "Volgroeid"];
const current = (p: Plant) => Math.max(0, p.Total - (p.Pots?.length ?? 0)*100);

export function SillEntry({ garden, open, pending }: { garden: Garden; open: () => void; pending?: boolean }) {
  const shared = garden.Plants[0];
  const personal = garden.Plants.find(p=>p.Seat===garden.Seat);
  const featured = garden.Climate?.Personal?.State==="critical" && personal ? personal :
    garden.Climate?.Shared?.State==="critical" ? shared : personal && personal.Total>shared.Total ? personal : shared;
  const cutting = [shared, personal].find(p=>p?.Pots?.includes("glas"));
  const critical = !pending && [garden.Climate?.Personal, garden.Climate?.Shared].some(p => p?.State === "critical");
  const sunlight = garden.SunToday
    ? "Vandaag groeide de gezamenlijke plant door jullie allebei"
    : garden.SunContributors === undefined
      ? "Daglichtstatus wordt bijgewerkt"
      : garden.SunContributors > 0
      ? "Nog 1 bijdrage voor 20 zon · geen reeks"
      : "Samen 1 taak per bewoner geeft 20 zon · geen reeks";
  return (
    <button className="sillEntry panel" onClick={event => {
      event.currentTarget.focus({ preventScroll: true });
      open();
    }}>
      <span className="sillThumb">{featured.Total || featured.Pots?.length ?
        <PlantArt seat={featured.Seat} state={plantSnapshot(garden,featured).condition?.State} level={levelOf(featured,garden)}/> :
        <Sprout aria-hidden="true" className="sillStart"/>}</span>
      <span><strong>Onze vensterbank</strong><small>{pending ? "Groei wacht op bevestiging" : critical ? "Een plant kan herstellen" : cutting ? (cutting.Seat ? "Je stekje kan in een pot" : "Jullie stekje kan in een pot") : garden.SunToday ? "Vandaag kreeg de monstera zon" : featured.Seat ? `Jouw plant · ${current(featured)}% tot het volgende stekje` : shared.Total ? `Samen · ${current(shared)}% tot het volgende stekje` : "Bekijk jullie drie planten"}</small><small>{!pending && sunlight}</small></span>
      <ChevronRight aria-hidden="true"/>
    </button>
  );
}

const levelOf = (p:Plant,g:Garden) => p.Pots?.length ? 5 : Math.max(0, g.Stages.filter(n => n <= current(p)).length-1);
const atWindow = (g:Garden,seat:number) => g.House?.Objects.find(o=>o.Slot==="raam-"+seat);
export function starterFor(g:Garden,object?:HouseObject) {
  const starter = g.Book?.Plants.find(p=>p.ID===object?.ID && p.Source==="starter");
  return starter && g.Plants.find(p=>p.Seat===starter.Seat);
};
const starterAt = (g:Garden,seat:number) => g.House ? starterFor(g,atWindow(g,seat)) : g.Plants.find(p=>p.Seat===seat);

export function plantSnapshot(g:Garden,p:Plant) {
  const condition = p.Seat===0 ? g.Climate?.Shared : p.Seat===g.Seat ? g.Climate?.Personal : null;
  const level = levelOf(p,g);
  const label = condition?.State==="dead" ? "In het archief" : condition ? health[condition.State] : "";
  return {condition,level,label,summary:[stages[level],current(p)+"% groei",label].filter(Boolean).join(" · ")};
}

const ownerName = (p:Plant,g:Garden) => !p.Seat ? "Samen" : p.Seat===g.Seat ? "Jij" : p.Resident;

export function WindowScene({garden, pending, active, pick, arrange, selectedSlot}:{
  garden:Garden; pending:boolean; active?:number; selectedSlot?:string;
  pick?:(seat:number)=>void; arrange:(slot:string,object?:HouseObject)=>void;
}) {
  const together = [1,0,2].every(seat=>starterAt(garden,seat));
  const cloud = useContext(Neighbourhood)?.cloud;
  return <div className="sillView">
    <Street interior cloud={cloud}/><SceneWeather cloud={cloud}/><WindowFrame/>
    <div className={together ? "sillForeground sharedBed" : "sillForeground"}>
      {together && <span className="windowBox" aria-hidden="true"/>}
      {[1,0,2].map(seat=>{
        const slot="raam-"+seat;
        const object=atWindow(garden,seat);
        const plant=starterAt(garden,seat);
        const snapshot=plant && plantSnapshot(garden,plant);
        const condition=snapshot?.condition;
        const title=plant ? plant.Name || species[plant.Seat] : object?.Name || garden.Book?.Catalogue.find(s=>s.ID===object?.Model)?.Name || garden.Shop?.Catalogue.find(d=>d.ID===object?.Model)?.Name || (object?"Decoratie":"Vrije plek");
        const name=plant ? ownerName(plant,garden) : object?.Kind==="decor" ? "Decor" : object ? "Plant" : "Vrij";
        const status=plant ? current(plant)+"%" : "";
        const warning=condition?.State==="dead" ? "Archief" : condition && condition.State!=="healthy" ? health[condition.State] : "";
        return <button key={slot} className="windowTarget" aria-pressed={pick && plant ? active===plant.Seat : selectedSlot===undefined?undefined:selectedSlot===slot}
          aria-label={pick && plant ? [title,name,snapshot?.summary].filter(Boolean).join(" · ") : title+" · plek bekijken"}
          onClick={()=>pick && plant ? pick(plant.Seat) : arrange(slot,object)}>
          <span className="plantTag"><b>{name}</b>
            {warning ? <em>{warning}</em> : plant && <small>{plant.Seat ? <Droplet/> : <Sun/>}{status}</small>}
          </span>
          {plant ? <PlantArt container={!together} seat={plant.Seat} state={condition?.State} level={snapshot!.level}/> :
            object?.Kind==="plant" ? <Suspense fallback={<span className="sillObject"/>}><SpeciesArt name={object.Model} level={5}/></Suspense> :
            object ? <span className="sillObject"><Suspense fallback={<span/>}><DecorIcon item={object.Model}/></Suspense></span> : <span className="emptySill">+</span>}
        </button>;
      })}
      <WindowCat pose={pending ? undefined : garden.Climate?.Cat?.Pose}/>
    </div>
  </div>;
}

export function Windowsill({ garden, pending, tend, children, arrange }: { children: React.ReactNode; garden: Garden; pending: boolean; tend: Tend; arrange:(slot:string)=>void }) {
  const [later, setLater] = useState<string[]>([]);
  const [choice, select] = useState("");
  const sharedFirst = !pending && garden.Climate?.Personal?.State!=="critical" &&
    (garden.Climate?.Shared?.State==="critical" || garden.Plants[0].Pots?.includes("glas"));
  const [active,pick] = useState(sharedFirst ? 0 : garden.Seat);
  const elsewhere=garden.Plants.filter(p=>![1,0,2].some(i=>starterAt(garden,i)?.Seat===p.Seat));
  return (
    <div className="sill">
      <WindowScene garden={garden} pending={pending} active={active} pick={pick} arrange={arrange}/>
      {elsewhere.length>0 && <div className="otherPlants">Buiten beeld
        {elsewhere.map(p=><button key={p.Seat} aria-pressed={active===p.Seat} onClick={()=>pick(p.Seat)}>{ownerName(p,garden)} · {current(p)}%</button>)}
      </div>}
      {pending && <p className="sillPending" role="status">Wacht op synchronisatie · je ziet de laatst bevestigde groei en conditie.</p>}
      {!pending && <p className="sunProgress" role="status">{garden.SunToday
        ? "Daglicht verdiend · beide bewoners hebben bijgedragen. Morgen begint opnieuw."
        : garden.SunContributors === undefined
          ? "Daglichtstatus wordt bijgewerkt."
          : `Samen daglicht verdienen · ${garden.SunContributors} van 2 bewoners hebben bijgedragen. Geen reeks of inhaalwerk.`}</p>}
      {!pending && garden.Climate?.Cat && <CatNotice cat={garden.Climate.Cat}/>}
      <div aria-live="polite" className="plantInspector">
      {garden.Plants.filter(p=>p.Seat===active).map(plant => {
        const progress = current(plant);
        const level = levelOf(plant,garden);
        const own = plant.Seat === garden.Seat;
        const editable = own || plant.Seat === 0;
        const {condition,label} = plantSnapshot(garden,plant);
        return <section key={plant.Seat} className="sillPlant">

          <div>
            <div className="plantPortrait">
              <PlantArt seat={plant.Seat} level={level} state={condition?.State}/>
              <h3>{plant.Name || species[plant.Seat]}</h3>
            </div>
            {pending && condition && <p>Laatst bevestigd · {label}</p>}
            {!pending && condition && <PlantCondition condition={condition}
              archive={own ? garden.Climate?.PersonalArchive : garden.Climate?.SharedArchive}
              target={own ? "personal" : "shared"} tend={tend}/>}
            <p>{plant.Seat ? `Van ${plant.Resident}` : "Van jullie samen"} · {stages[level]}</p>
            <progress value={progress} max={100} aria-label={`Groei van ${plant.Name || species[plant.Seat]}`}/>
            <p data-testid={`plant-growth-${plant.Seat}`}>{plant.Seat ? <Droplet/> : <Sun/>} {progress} van 100 {plant.Seat ? "druppels" : "groei"}</p>
            {!!plant.Pots?.length && <p>{plant.Pots.length} {plant.Pots.length === 1 ? "stekje" : "stekjes"} · volgende ronde</p>}
          </div>
          {own && <details><summary>Plant een naam geven</summary><form key={plant.Version} onSubmit={event => {
            event.preventDefault();
            void tend("renamePlant","self",plant.Version,{Title:String(new FormData(event.currentTarget).get("name"))});
          }}><label>Naam <input name="name" defaultValue={plant.Name} maxLength={32} placeholder={species[plant.Seat]}/></label><button>Naam bewaren</button></form></details>}
          {!!plant.Pots?.length && <details key={plant.Pots.length} open={plant.Pots.includes("glas") || choice.startsWith(plant.Seat+"-")}><summary>Stekjes bekijken ({plant.Pots.length})</summary>
          {plant.Pots?.map((pot,i) => {
            const key = plant.Seat + "-" + i;
            if (later.includes(key)) return <button key={key} className="sillAction" onClick={() => setLater(later.filter(x => x !== key))}>Stekje {i+1} bekijken</button>;
            return <div key={key} className="sillCutting">
              <PlantArt seat={plant.Seat} level={1} pot={pot as Pot}/>
              <div><strong>Stekje {i+1}</strong><p>{pot === "glas" ? "In een glas met water" : pot === "klei" ? "In een terracotta pot" : "In een blauwe keramieken pot"}</p>
              {editable && pot === "glas" && (choice === key ?
                <div className="sillButtons">{([["klei","Terracotta"],["zee","Blauw keramiek"]] as const).map(([value,label])=><button key={value} onClick={()=>void tend("pot",own ? "self" : "home",i+1,{Title:value})}>{label} · gratis</button>)}<button onClick={()=>select("")}>Terug</button></div>
                : <div className="sillButtons"><button onClick={()=>select(key)}>Kies een pot</button><button onClick={()=>setLater([...later,key])}>Later</button></div>)}</div>
            </div>;
          })}</details>}
        </section>;
      })}
      </div>
      {children}
    </div>
  );
}
export function SillToggle({ garden, tend }: {garden: Garden; tend: Tend}) {
  return <div className="sillSetting"><button className="option" onClick={()=>void tend("garden","self",garden.Version,{Enabled:!garden.Visible})}><Sprout/>{garden.Visible ? "Samen Groeien verbergen" : "Samen Groeien tonen"}</button><p>Ook als je de planten verbergt, dragen afgeronde taken bij aan jullie gezamenlijke plant.</p>{garden.Climate && <GrowthSettings climate={garden.Climate} tend={tend}/>}</div>;
}

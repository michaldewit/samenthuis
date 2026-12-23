import { CatNotice, GrowthSettings, PlantCondition, type Climate } from "./vitality";
import { ChevronRight, Droplet, Sprout, Sun } from "lucide-react";
import { useState } from "react";
import { Street } from "./Street";
import "./growth.css";
import type { Outside } from "./outside";
import type { House } from "./house";
import type { Shop } from "./shop";
import { SpeciesArt, type Book } from "./collection";
import type { Together } from "./together";

type Plant = { Seat: number; Total: number; Version: number; Name: string; Resident: string; Pots: string[] | null };
export type Garden = { Seat: number; Version: number; Visible: boolean; Plants: Plant[]; Stages: number[]; SunToday: boolean; Together?: Together; Book?: Book; Shop?: Shop; House?: House; Outside?: Outside; Climate?: Climate };
export type Tend = (kind: string, target: string, version: number, fields: { Title?: string; Enabled?: boolean; Quantity?: string; Minutes?: number; From?: string; Targets?: string[] }) => Promise<void>;
const species = ["Monstera", "Pannenkoekplant", "Calathea"];
const stages = ["Zaadje", "Ontkiemd", "Jong plantje", "In de groei", "Volwassen", "Volgroeid"];
const palette = { klei: ["#d78565", "#b76148"], zee: ["#68a6aa", "#397a81"], glas: ["#b5dce4", "#639baa"] };
const leaves = [
  [42,54,-30], [60,50,28], [30,39,-48], [71,34,43], [46,23,-18], [61,16,21], [25,22,-55], [77,18,55], [49,7,1],
];
export function PlantArt({ seat, level, pot = "klei" }: { seat: number; level: number; pot?: keyof typeof palette }) {
  const [base, edge] = palette[pot];
  return (
    <svg viewBox="0 0 100 106" aria-hidden="true">
      <ellipse cx="50" cy="100" rx="33" ry="3" fill="#683c2625" />
      <path d="M29 73h42l-6 25q-15 5-30 0Z" fill={base} fillOpacity={pot === "glas" ? .61 : 1} stroke={edge} />
      <ellipse cx="50" cy="73" rx="23" ry="5" fill={edge} />
      <ellipse cx="50" cy="73" rx="19" ry="2.5" fill={pot === "glas" ? "#b5e3e9" : "#6d4838"} />
      {pot === "glas" && <path d="M36 86q13 4 28 0M46 77l7 8-3 9m2-17 5 9" stroke="#6497a2" fill="none" />}
      {!level && <ellipse cx="50" cy="69" rx="5" ry="3" transform="rotate(-20 50 69)" fill="#ebc277" />}
      {leaves.slice(0, [0,2,3,5,7,9][level]).map(([x,y,rotation], index) => (
        <g key={index}>
          <path d={`M50 73Q${50+(x-50)*.15} ${y+13} ${x} ${y+6}`} fill="none" stroke="#4f765b" strokeWidth="2" />
          <g transform={`translate(${x} ${y}) rotate(${rotation}) scale(${level === 1 ? .65 : 1})`}>
            {seat === 1 ? <><ellipse rx="11.5" ry="9.5" fill={index%2 ? "#539e75":"#398665"}/><path d="M0 6v-8m0 4 6-3m-6 3-5-3" fill="none" stroke="#a4ca9a" strokeWidth="1"/></> :
             seat === 2 ? <><path d="M0 12Q-19 5-6-10Q0-17 6-10Q19 5 0 12Z" fill="#2d786d"/><path d="M0 10V-12M0 4l-8-4m8 1 7-7m-7 1-5-5m5 12 8-4" fill="none" stroke="#d19b9b" strokeWidth="1.2"/></> :
             <><path d="M0 12C-17 9-19-3-9-10Q-5-13 0-9Q6-13 10-9C19-4 16 9 0 12Z" fill={index%2 ? "#35856e":"#1f6f5b"}/><path d="M0 11V-8m-1 12-10-6m12 7 10-7M-1 1l-6-7m8 7 6-7" fill="none" stroke="#a2c98f" strokeWidth="1.1"/>{level >= 3 && <path d="M-16-1l8 4m24-3-7 4" stroke="#e8f6e7" fill="none" strokeWidth="1.8"/>}</>}
          </g>
        </g>
      ))}
    </svg>
  );
}
const current = (p: Plant) => Math.max(0, p.Total - (p.Pots?.length ?? 0)*100);

export function SillEntry({ garden, open, pending }: { garden: Garden; open: () => void; pending?: boolean }) {
  const shared = garden.Plants[0];
  const critical = !pending && [garden.Climate?.Personal, garden.Climate?.Shared].some(p => p?.State === "critical");
  return (
    <button className="sillEntry panel" onClick={open}>
      <span className="sillThumb"><PlantArt seat={0} level={shared.Pots?.length ? 5 : Math.max(0, garden.Stages.filter(n => n <= shared.Total).length - 1)}/></span>
      <span><strong>Onze vensterbank</strong><small>{critical ? "Een plant kan herstellen" : shared.Pots?.includes("glas") ? "Een stekje in het glas" : garden.SunToday ? "Vandaag kreeg de monstera zon" : shared.Total ? `Samen nog ${100-current(shared)} tot een stekje` : "Jullie planten staan klaar"}</small></span>
      <ChevronRight aria-hidden="true"/>
    </button>
  );
}

export function Windowsill({ garden, pending, tend }: { garden: Garden; pending: boolean; tend: Tend }) {
  const [later, setLater] = useState<string[]>([]);
  const [choice, select] = useState("");
  return (
    <div className="sill">
      <div className="sillView">
        <Street interior />
        <span className="sillFrame" aria-hidden="true"/>
        <div className="sillForeground">
          {[1,0,2].map(seat => {
            const p = garden.Plants.find(plant => plant.Seat === seat);
            const object = garden.House?.Objects.find(x=>x.Slot==="raam-"+seat);
            if (garden.House && !object) return <span key={seat} className="emptySill"/>;
            if (object?.Kind==="decor") return <span className="sillObject" key={object.ID}><Sprout/></span>;
            const specimen = garden.Book?.Plants.find(plant=>object ? plant.ID===object.ID && plant.ID!=="starter-"+seat : plant.Seat===seat && plant.Displayed && plant.Source!=="starter");
            if (specimen) return <SpeciesArt key={specimen.ID} name={specimen.Species} level={5}/>;
            return p && <PlantArt key={seat} seat={seat} level={p.Pots?.length ? 5 : Math.max(0, garden.Stages.filter(n => n <= p.Total).length - 1)}/>;
          })}
          <svg className="sillCat" viewBox="0 0 56 30" aria-hidden="true"><path d="M8 22q8-17 26-9l2-8 6 5 7-3 2 8q6 11-9 11H12Q1 26 3 17" fill="#384c67"/><path d="M43 18h2m4 0h1" stroke="#f6d88e" strokeLinecap="round"/></svg>
        </div>
      </div>
      {pending && <p className="sillPending" role="status">Wacht op synchronisatie · je ziet de bevestigde groei.</p>}
      {!pending && garden.Climate?.Cat && <CatNotice cat={garden.Climate.Cat}/>}
      {garden.Plants.map(plant => {
        const progress = current(plant);
        const level = plant.Pots?.length ? 5 : Math.max(0, garden.Stages.filter(n => n <= progress).length - 1);
        const own = plant.Seat === garden.Seat;
        const editable = own || plant.Seat === 0;
        const condition = plant.Seat === 0 ? garden.Climate?.Shared : own ? garden.Climate?.Personal : null;
        return <section key={plant.Seat} className="sillPlant">
          <PlantArt seat={plant.Seat} level={level}/>
          <div>
            <h3>{plant.Name || species[plant.Seat]}</h3>
            {!pending && condition && <PlantCondition condition={condition}/>}
            <p>{plant.Seat ? `Van ${plant.Resident}` : "Van jullie samen"} · {stages[level]}</p>
            <progress value={progress} max={100} aria-label={`Groei van ${plant.Name || species[plant.Seat]}`}/>
            <p data-testid={`plant-growth-${plant.Seat}`}>{plant.Seat ? <Droplet/> : <Sun/>} {progress} van 100 {plant.Seat ? "druppels" : "groei"}</p>
            {!!plant.Pots?.length && <p>{plant.Pots.length} {plant.Pots.length === 1 ? "stekje" : "stekjes"} · volgende ronde</p>}
          </div>
          {own && <details><summary>Plant een naam geven</summary><form key={plant.Version} onSubmit={event => {
            event.preventDefault();
            void tend("renamePlant","self",plant.Version,{Title:String(new FormData(event.currentTarget).get("name"))});
          }}><label>Naam <input name="name" defaultValue={plant.Name} maxLength={32} placeholder={species[plant.Seat]}/></label><button>Naam bewaren</button></form></details>}
          {plant.Pots?.map((pot,i) => {
            const key = plant.Seat + "-" + i;
            if (later.includes(key)) return <button key={key} className="sillAction" onClick={() => setLater(later.filter(x => x !== key))}>Stekje {i+1} bekijken</button>;
            return <div key={key} className="sillCutting">
              <PlantArt seat={plant.Seat} level={1} pot={pot as keyof typeof palette}/>
              <div><strong>Stekje {i+1}</strong><p>{pot === "glas" ? "In een glas met water" : pot === "klei" ? "In een terracotta pot" : "In een blauwe keramieken pot"}</p>
              {editable && pot === "glas" && (choice === key ?
                <div className="sillButtons">{([["klei","Terracotta"],["zee","Blauw keramiek"]] as const).map(([value,label])=><button key={value} onClick={()=>void tend("pot",own ? "self" : "home",i+1,{Title:value})}>{label} · gratis</button>)}<button onClick={()=>select("")}>Terug</button></div>
                : <div className="sillButtons"><button onClick={()=>select(key)}>Kies een pot</button><button onClick={()=>setLater([...later,key])}>Later</button></div>)}</div>
            </div>;
          })}
        </section>;
      })}
    </div>
  );
}
export function SillToggle({ garden, tend }: {garden: Garden; tend: Tend}) {
  return <div className="sillSetting"><button className="option" onClick={()=>void tend("garden","self",garden.Version,{Enabled:!garden.Visible})}><Sprout/>{garden.Visible ? "Samen Groeien verbergen" : "Samen Groeien tonen"}</button><p>Ook als je de planten verbergt, dragen afgeronde taken bij aan jullie gezamenlijke plant.</p>{garden.Climate && <GrowthSettings climate={garden.Climate} tend={tend}/>}</div>;
}

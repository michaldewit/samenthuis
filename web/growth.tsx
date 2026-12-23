import { PlantArt, type Pot } from "./botany";
import { WindowCat, WindowFrame } from "./windowArt";
import { DecorIcon } from "./shop";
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
const current = (p: Plant) => Math.max(0, p.Total - (p.Pots?.length ?? 0)*100);

export function SillEntry({ garden, open, pending }: { garden: Garden; open: () => void; pending?: boolean }) {
  const shared = garden.Plants[0];
  const critical = !pending && [garden.Climate?.Personal, garden.Climate?.Shared].some(p => p?.State === "critical");
  return (
    <button className="sillEntry panel" onClick={open}>
      <span className="sillThumb"><PlantArt seat={0} state={pending ? undefined : garden.Climate?.Shared?.State} level={shared.Pots?.length ? 5 : Math.max(0, garden.Stages.filter(n => n <= shared.Total).length - 1)}/></span>
      <span><strong>Onze vensterbank</strong><small>{critical ? "Een plant kan herstellen" : shared.Pots?.includes("glas") ? "Een stekje in het glas" : garden.SunToday ? "Vandaag kreeg de monstera zon" : shared.Total ? `Samen nog ${100-current(shared)} tot een stekje` : "Jullie planten staan klaar"}</small></span>
      <ChevronRight aria-hidden="true"/>
    </button>
  );
}

export function Windowsill({ garden, pending, tend, children }: { children: React.ReactNode; garden: Garden; pending: boolean; tend: Tend }) {
  const [later, setLater] = useState<string[]>([]);
  const [choice, select] = useState("");
  return (
    <div className="sill">
      <div className="sillView">
        <Street interior />
        <WindowFrame/>
        <div className="sillForeground">
          {[1,0,2].map(seat => {
            const object = garden.House?.Objects.find(x=>x.Slot==="raam-"+seat);
            if (garden.House && !object) return <span key={seat} className="emptySill"/>;
            if (object?.Kind === "decor") {
              return <span className="sillObject" key={object.ID}><DecorIcon item={object.Model}/></span>;
            }
            const specimen = garden.Book?.Plants.find(plant =>
              object ? plant.ID === object.ID : plant.Seat === seat && plant.Displayed);
            if (specimen && specimen.Source !== "starter") {
              return <SpeciesArt key={specimen.ID} name={specimen.Species} level={5}/>;
            }
            const owner = specimen?.Seat ?? seat;
            const plant = garden.Plants.find(p => p.Seat === owner);
            if (!plant) return <span key={seat} className="emptySill"/>;
            const condition = owner === 0 ? garden.Climate?.Shared : owner === garden.Seat ? garden.Climate?.Personal : null;
            const level = plant.Pots?.length ? 5 : Math.max(0, garden.Stages.filter(n => n <= plant.Total).length - 1);
            return <PlantArt key={seat} seat={owner} state={pending ? undefined : condition?.State} level={level}/>;
          })}
          <WindowCat pose={pending ? undefined : garden.Climate?.Cat?.Pose}/>
        </div>
      </div>
      {pending && <p className="sillPending" role="status">Wacht op synchronisatie · je ziet de bevestigde groei.</p>}
      {!pending && garden.Climate?.Cat && <CatNotice cat={garden.Climate.Cat}/>}
      {children}
      {garden.Plants.map(plant => {
        const progress = current(plant);
        const level = plant.Pots?.length ? 5 : Math.max(0, garden.Stages.filter(n => n <= progress).length - 1);
        const own = plant.Seat === garden.Seat;
        const editable = own || plant.Seat === 0;
        const condition = plant.Seat === 0 ? garden.Climate?.Shared : own ? garden.Climate?.Personal : null;
        return <section key={plant.Seat} className="sillPlant">
          <PlantArt seat={plant.Seat} level={level} state={pending ? undefined : condition?.State}/>
          <div>
            <h3>{plant.Name || species[plant.Seat]}</h3>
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
          })}
        </section>;
      })}
    </div>
  );
}
export function SillToggle({ garden, tend }: {garden: Garden; tend: Tend}) {
  return <div className="sillSetting"><button className="option" onClick={()=>void tend("garden","self",garden.Version,{Enabled:!garden.Visible})}><Sprout/>{garden.Visible ? "Samen Groeien verbergen" : "Samen Groeien tonen"}</button><p>Ook als je de planten verbergt, dragen afgeronde taken bij aan jullie gezamenlijke plant.</p>{garden.Climate && <GrowthSettings climate={garden.Climate} tend={tend}/>}</div>;
}

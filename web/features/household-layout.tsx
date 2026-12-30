import { useState } from "react";
import catalogue from "../../data/taakobjecten.json";
import forms from "../../data/woningvormen.json";
import type { PhysicalRoom } from "./task-object";

export type LayoutRoom = PhysicalRoom & { archived?: boolean; level: number; position: number };
export type HouseholdLayout = { dwelling: string; levels: number; revision: number; rooms: LayoutRoom[]; skins: Record<string,string> };

export function LayoutForm({ current, save, restore, edit }: {
  current: HouseholdLayout;
  save: (value: {dwelling: string; skin: string; levels: number; counts: Record<string, number>; confirmArchive: boolean}) => void;
  restore: (roomId: string) => void;
  edit: (roomId: string, values: {name: string; level: number; position: number}) => void;
}) {
  const active = current.rooms.filter(room => !room.archived);
  const initial = Object.fromEntries(catalogue.roomTypes.map(kind => [kind.id, active.filter(room => room.kind === kind.id).length]));
  const [dwelling, setDwelling] = useState(current.dwelling);
  const [levels, setLevels] = useState(current.levels);
  const [skins, setSkins] = useState(current.skins ?? {});
  const [counts, setCounts] = useState(initial);
  const form = forms.dwellings.find(item => item.id === dwelling);
  const maxLevels = form?.levels ?? 3;
  const skin = skins[dwelling] ?? form?.styles[0] ?? "";
  const retiring = Object.keys(counts).flatMap(kind => active.filter(room => room.kind === kind).slice(counts[kind]));
  const archived = current.rooms.filter(room => room.archived);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  const countField = ({id, label}: {id:string; label:string}) => <label key={id}>Aantal {label.toLowerCase()}
    <select aria-label={"Aantal " + label.toLowerCase()} value={counts[id]} onChange={event => setCounts({...counts, [id]:Number(event.target.value)})}>
      {Array.from({length:7}, (_, index) => <option key={index} value={index}>{index}</option>)}
    </select>
  </label>;
  return <>
    <form data-layout-revision={current.revision} onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      save({dwelling, skin, levels, counts, confirmArchive: fields.has("confirmArchive")});
    }}>
      <label>Woningtype
        <select aria-label="Woningtype" value={dwelling} onChange={event => {
          const target = event.target.value;
          const max = forms.dwellings.find(item => item.id === target)?.levels ?? 3;
          setDwelling(target);
          setLevels(Math.min(levels, max));
        }}>
          {forms.dwellings.map(({id, label}) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <label>Aantal woonlagen
        <select aria-label="Aantal woonlagen" value={levels} onChange={event => setLevels(Number(event.target.value))}>
          {Array.from({length:maxLevels}, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Ruimtes</legend>
        {catalogue.roomTypes.slice(0,6).map(countField)}
        <details><summary>Meer kamertypes</summary>
          {catalogue.roomTypes.slice(6).map(countField)}
        </details>
      </fieldset>
      <details><summary>Uiterlijk van de gevel</summary>
        <label>Gevelstijl
          <select aria-label="Gevelstijl" value={skin} onChange={event => setSkins({...skins,[dwelling]:event.target.value})}>
            {form?.styles.map(id => <option key={id} value={id}>{forms.styles.find(item=>item.id===id)?.label}</option>)}
          </select>
        </label>
      </details>
      {levels < current.levels && <p>Actieve kamers van hogere woonlagen gaan naar de bovenste gekozen woonlaag.</p>}
      {retiring.length > 0 && <label>
        <input type="checkbox" name="confirmArchive" required />
        Archiveer {retiring.map(room => room.name).join(", ")}. Open beurten vind je bij Niet toegewezen.
      </label>}
      <button disabled={total < 1 || total > 24}>Woning opslaan</button>
    </form>
    <details>
      <summary>Namen, woonlagen en volgorde</summary>
      {active.map(room => <details key={room.id}><summary>{room.name}</summary>
        <form onSubmit={event => {
          event.preventDefault();
          const fields = new FormData(event.currentTarget);
          edit(room.id,{name:String(fields.get("name")),level:Number(fields.get("level")),position:Number(fields.get("position"))});
        }}>
          <label>Kamernaam <input name="name" defaultValue={room.name} maxLength={80} required/></label>
          <label>Woonlaag
            <select aria-label="Woonlaag" name="level" defaultValue={room.level}>
              <option value={-1}>Buiten</option>
              <option value={0}>Begane grond</option>
              {Array.from({length:current.levels-1},(_,i)=><option key={i} value={i+1}>Verdieping {i+1}</option>)}
            </select>
          </label>
          <label>Positie op de woonlaag <input name="position" type="number" min="0" max="255" defaultValue={room.position} required/></label>
          <button>Bewaar kamer</button>
        </form>
      </details>)}
    </details>
    {archived.length > 0 && <details>
      <summary>Gearchiveerde ruimtes ({archived.length})</summary>
      {archived.map(room => <button key={room.id} onClick={() => restore(room.id)}>Herstel {room.name}</button>)}
    </details>}
  </>;
}

export default LayoutForm;

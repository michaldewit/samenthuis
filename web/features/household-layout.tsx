import { useState } from "react";
import { roomIDs } from "../roomCatalogue";
import type { PhysicalRoom } from "./task-object";

export type LayoutRoom = PhysicalRoom & { archived?: boolean; level: number };
export type HouseholdLayout = { dwelling: string; levels: number; revision: number; rooms: LayoutRoom[] };
const dwellings = [
  ["studio", "Studio", 1], ["appartement-klein", "Klein appartement", 2],
  ["appartement-gezin", "Gezinsappartement", 2], ["bungalow", "Bungalow", 1],
  ["rij-compact", "Compact rijtjeshuis", 3], ["rij-gezin", "Gezinsrijtjeshuis", 3],
  ["hoekwoning", "Hoekwoning", 3], ["twee-onder-een-kap", "Twee-onder-een-kap", 3],
  ["vrijstaand", "Vrijstaand huis", 3], ["woonboerderij", "Woonboerderij", 2],
] as const;

export function LayoutForm({ current, save, restore }: {
  current: HouseholdLayout;
  save: (value: {dwelling: string; levels: number; counts: Record<string, number>; confirmArchive: boolean}) => void;
  restore: (roomId: string) => void;
}) {
  const active = current.rooms.filter(room => !room.archived);
  const initial = Object.fromEntries(Object.values(roomIDs).map(kind => [kind, active.filter(room => room.kind === kind).length]));
  const [dwelling, setDwelling] = useState(current.dwelling);
  const [levels, setLevels] = useState(current.levels);
  const [counts, setCounts] = useState(initial);
  const maxLevels = dwellings.find(item => item[0] === dwelling)?.[2] ?? 3;
  const retiring = Object.keys(counts).flatMap(kind => active.filter(room => room.kind === kind).slice(counts[kind]));
  const archived = current.rooms.filter(room => room.archived);
  const total = Object.values(counts).reduce((sum, count) => sum + count, 0);
  return <>
    <form onSubmit={event => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      save({dwelling, levels, counts, confirmArchive: fields.has("confirmArchive")});
    }}>
      <label>Woningtype
        <select aria-label="Woningtype" value={dwelling} onChange={event => {
          const target = event.target.value;
          const max = dwellings.find(item => item[0] === target)?.[2] ?? 3;
          setDwelling(target);
          setLevels(Math.min(levels, max));
        }}>
          {dwellings.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <label>Aantal woonlagen
        <select aria-label="Aantal woonlagen" value={levels} onChange={event => setLevels(Number(event.target.value))}>
          {Array.from({length:maxLevels}, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
        </select>
      </label>
      <fieldset>
        <legend>Ruimtes</legend>
        {Object.entries(roomIDs).map(([label, kind]) => <label key={kind}>Aantal {label.toLowerCase()}
          <select aria-label={"Aantal " + label.toLowerCase()} value={counts[kind]} onChange={event => setCounts({...counts, [kind]:Number(event.target.value)})}>
            {Array.from({length:7}, (_, index) => <option key={index} value={index}>{index}</option>)}
          </select>
        </label>)}
      </fieldset>
      {levels < current.levels && <p>Actieve kamers van hogere woonlagen gaan naar de bovenste gekozen woonlaag.</p>}
      {retiring.length > 0 && <label>
        <input type="checkbox" name="confirmArchive" required />
        Archiveer {retiring.map(room => room.name).join(", ")}. Open beurten vind je bij Niet toegewezen.
      </label>}
      <button disabled={total < 1 || total > 24}>Woning opslaan</button>
    </form>
    {archived.length > 0 && <details>
      <summary>Gearchiveerde ruimtes ({archived.length})</summary>
      {archived.map(room => <button key={room.id} onClick={() => restore(room.id)}>Herstel {room.name}</button>)}
    </details>}
  </>;
}

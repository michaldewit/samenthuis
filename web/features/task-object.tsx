import { useState } from "react";
import catalogue from "../../data/taakobjecten.json";

export type ObjectBinding = { roomId: string; kind: string; label?: string; objectId?: string | null };
export type PhysicalPlace = { id: string; anchor: string; label: string; floor?: boolean };
export type PhysicalRoom = { places?: readonly PhysicalPlace[]; id: string; kind: string; name: string; legacyId?: string; windowSlot?: string };

const normal = (text: string) => text.slice(0, 160).normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("nl").replace(/[^a-z0-9]+/g, " ").trim();

export function TaskObjectForm({ rooms, title, template, saved, save }: {
  rooms: readonly PhysicalRoom[];
  title: string;
  template?: string;
  saved?: ObjectBinding | null;
  save: (value: ObjectBinding) => void;
}) {
  const [roomId, setRoom] = useState(saved?.roomId ?? "");
  const [kind, setKind] = useState(saved?.kind ?? "");
  const selected = rooms.find(room => room.id === roomId);
  const objects = catalogue.objects.filter(object => !selected || object.rooms.includes(selected.kind));
  const titleWords = " " + normal(title) + " ";
  const ranked = objects.map(object => ({...object, score: Math.max(0, ...object.words.map(word => {
    const phrase = normal(word);
    return titleWords.includes(" " + phrase + " ") ? phrase.length : 0;
  }))}));
  const score = Math.max(0, ...ranked.map(object => object.score));
  const fallback = template ? (catalogue.templates as Record<string, string | null>)[template] : null;
  const suggestions = ranked.filter(object => score > 0 ? object.score === score : object.id === fallback);
  const roomHints = !selected ? rooms.filter(room => suggestions.some(object => object.rooms.includes(room.kind))) : [];
  return <form onSubmit={event => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    save({roomId, kind, ...(kind === "custom" ? {label: String(data.get("label")).trim()} : {})});
  }}>
    <label>Kies een fysieke kamer
      <select value={roomId} onChange={event => { setRoom(event.target.value); setKind(""); }}>
        <option value="">Bestaande ruimtekeuze gebruiken</option>
        {roomId && !selected && <option value={roomId} disabled>Gearchiveerde ruimte</option>}
        {rooms.map(room => <option key={room.id} value={room.id}>{room.name}</option>)}
      </select>
    </label>
    {suggestions.length > 0 && <small>{score ? "Voorstel op basis van de taaknaam" : "Voorstel voor dit sjabloon"}: {suggestions.map(object => object.label).join(", ")}{roomHints.length ? " · " + roomHints.map(room => room.name).join(", ") : ""}.</small>}
    {selected && <label>Voorwerp
      <select aria-label="Voorwerp" value={kind} onChange={event => setKind(event.target.value)}>
        <option value="">Alleen aan de ruimte koppelen</option>
        {objects.map(object => <option key={object.id} value={object.id}>{object.label}</option>)}
        <option value="custom">Eigen voorwerp</option>
      </select>
    </label>}
    {kind === "custom" && <label>Naam voorwerp
      <input name="label" maxLength={80} defaultValue={saved?.label} required />
    </label>}
    <button>Ruimte en voorwerp opslaan</button>
  </form>;
}

export default TaskObjectForm;


export function CustomTaskForm({rooms, save}: {
  rooms: readonly PhysicalRoom[];
  save: (task: {Title:string; Minutes:number; Binding:ObjectBinding})=>void;
}) {
  const [roomId, setRoom]=useState("");
  const [kind, setKind]=useState("auto");
  const room=rooms.find(room=>room.id===roomId);
  return <form onSubmit={event=>{
    event.preventDefault();
    const fields=new FormData(event.currentTarget);
    save({
      Title:String(fields.get("title")).trim(), Minutes:Number(fields.get("minutes")),
      Binding:{roomId,kind,...(kind==="custom" ? {label:String(fields.get("label")).trim()} : {})},
    });
  }}>
    <label>Taaknaam<input name="title" maxLength={160} required/></label>
    <label>Kamer<select aria-label="Kamer" value={roomId} required onChange={event=>{setRoom(event.target.value);setKind("auto");}}>
      <option value="">Kies een kamer</option>
      {rooms.map(room=><option key={room.id} value={room.id}>{room.name}</option>)}
    </select></label>
    <label>Voorwerp<select aria-label="Voorwerp" value={kind} onChange={event=>setKind(event.target.value)}>
      <option value="auto">Automatisch kiezen</option>
      <option value="">Alleen de kamer</option>
      {catalogue.objects.filter(object=>room && object.rooms.includes(room.kind)).map(object=>
        <option key={object.id} value={object.id}>{object.label}</option>)}
      <option value="custom">Eigen voorwerp</option>
    </select></label>
    {kind==="custom" && <label>Naam voorwerp<input name="label" maxLength={80} required/></label>}
    <label>Geschatte minuten<input name="minutes" type="number" min={0} max={1440} defaultValue={5} required/></label>
    <button>Eigen taak opslaan</button>
  </form>;
}

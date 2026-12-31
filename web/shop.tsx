import { useState } from "react";
import { DecorIcon } from "./decorArt";
import { DioramaDecor } from "./dioramaDecor";
import { RoomFinish, PaintedRoom, roomArt, placementPoints } from "./paintedRoom";
import catalogue from "../data/planten-en-decor.json";
import { completeRoom, MasterFinish, RoomCrop, proefwoningCamera, roomPoint } from "./proefwoning";
import type { PhysicalRoom } from "./features/task-object";
export { DecorIcon } from "./decorArt";
import type { Tend } from "./features/growth";

type Reward = {ID:string; Scope:string; Name:string; State:string; Cost:number; Version:number};
type Order = {ID:string; Label:string; State:string; Name:string; Cost:number; Wallet:number; Version:number; Mine:boolean};
export type Decor = {ID:string; Item:string; Seat:number};
type Real = {ID:string; Name:string; Notes:string; Acquired:string; Version:number; Photo:boolean};
type Wallet = {Earned:number; Spent:number; Reserved:number; Available:number; Correction:number};
export type Shop = {
  Personal:Wallet; Shared:Wallet; Rewards:Reward[]; Orders:Order[]; Owned:Decor[];
  Real:Real[]; Catalogue:{ID:string;Name:string;Fit:string;Cost:number}[];
};
const states: Record<string,string> = {pending:"Wacht op akkoord",accepted:"Akkoord",declined:"Afgewezen",cancelled:"Geannuleerd · zaden terug",fulfilled:"Uitgevoerd",active:"Beschikbaar",disabled:"Uitgeschakeld",archived:"Gearchiveerd"};
const outdoorFit: Readonly<Record<string,string[]>> = {
  Balkon:["balkon","terras","tuin"],
  Terras:["terras","balkon","tuin"],
  Bloemenbed:["tuin","terras","balkon"],
  Bloemenvaas:["woonkamer","keuken"],
};

function decorPreviews(rooms: readonly PhysicalRoom[], offer: Shop["Catalogue"][number], masterRooms: ReadonlyMap<string,string>) {
  if (offer.Fit==="Dakrand") return [];
  const order = outdoorFit[offer.Fit] ?? (offer.Fit==="Keuken" ? ["keuken"] : ["woonkamer","keuken","slaapkamer"]);
  const floor = catalogue.floorFurniture.includes(offer.ID);
  const window = offer.Fit==="Raam" || offer.Fit==="Vensterbank";
  return order.flatMap(kind=>rooms.filter(room=>room.kind===kind).flatMap(room=>{
    const {asset,scene} = roomArt(room.kind);
    const place = window ? undefined : room.places?.find(item=>!!item.floor===floor);
    if (!scene || (!place && (floor || !room.windowSlot))) return [];
    const camera = completeRoom(proefwoningCamera(masterRooms.get(room.id) ?? ""));
    const point = camera
      ? (place ? camera.places[place.anchor] : camera.plant)
      : (place ? placementPoints[place.anchor] : scene.plant);
    return point ? [{ room,asset,scene,point:camera ? roomPoint(camera,point) : point,camera }] : [];
  }));
}

function DecorPreview({ item, target }: { item:string; target:ReturnType<typeof decorPreviews>[number] }) {
  const [missing, setMissing] = useState(false);
  if (missing) return <p>Voorvertoning niet beschikbaar.</p>;
  return <div className="paintingPreview" role="img" aria-label={"Voorvertoning in " + target.room.name}>
    {target.camera ? <>
      <RoomCrop camera={target.camera} sizes="(max-width: 520px) calc(100vw - 64px), 456px" onError={()=>setMissing(true)}/>
      <MasterFinish room={target.camera}/>
    </> : <>
      <PaintedRoom asset={target.asset} onError={()=>setMissing(true)}/>
      <RoomFinish clip={target.scene.finish}/>
    </>}
    <span className="paintingPreviewObject" style={{left:target.point[0]+"%",top:target.point[1]+"%"}} aria-hidden="true">{target.camera ? <DioramaDecor item={item}/> : <DecorIcon item={item}/>}</span>
  </div>;
}

export function GardenShop({ shop, seat, tend, rooms, masterRooms }: {shop:Shop;seat:number;tend:Tend;rooms:readonly PhysicalRoom[];masterRooms:ReadonlyMap<string,string>}){
  const [item,select] = useState("");
  const [confirming,confirm] = useState("");
  const [preview,setPreview] = useState("");
  const [previewRoom, choosePreviewRoom] = useState("");
  const offer = shop.Catalogue.find(d=>d.ID===item);
  const targets = offer ? decorPreviews(rooms,offer,masterRooms) : [];
  const target = targets.find(candidate=>candidate.room.id===previewRoom) ?? targets[0];
  const owned = shop.Owned.some(d=>d.Item===item&&d.Seat===seat);
  function editor(reward?:Reward){
    return <form key={reward?.Version} onSubmit={e=>{
      e.preventDefault();
      const form=new FormData(e.currentTarget);
      void tend("rewardSave",reward?.ID ?? "new",reward?.Version ?? 1,{Title:String(form.get("title")),Minutes:Number(form.get("cost")),Quantity:String(form.get("scope"))});
    }}>
      <label>Naam <input name="title" required maxLength={64} defaultValue={reward?.Name}/></label>
      <label>Prijs in zaden <input name="cost" type="number" min={0} max={5000} defaultValue={reward?.Cost ?? 10} required/></label>
      <label>Portemonnee <select name="scope" defaultValue={reward?.Scope ?? "personal"}><option value="personal">Persoonlijk</option><option value="shared">Samen</option></select></label>
      <button>Beloning bewaren</button>
    </form>;
  }
  return <div className="gardenShop">
    <div className="wallets">{([[shop.Personal,"Jouw zaden"],[shop.Shared,"Jullie zaden"]] as const).map(([wallet,label])=><section key={label}>
      <h3>{label}</h3>
      <p><strong>{wallet.Available}</strong> beschikbaar</p>
      <small>{wallet.Earned} verdiend · {wallet.Spent} gebruikt{wallet.Reserved ? ` · ${wallet.Reserved} gereserveerd` : ""}</small>
      {wallet.Correction>0 && <p>Door correcties vullen de volgende {wallet.Correction} zaden eerst het verschil aan.</p>}
    </section>)}</div>
    <p>Inwisselen en akkoord geven werkt met verbinding. Jullie regelen echte beloningen zelf.</p>
    <h3>Decoratie</h3>
    <div className="decorList">{shop.Catalogue.map(d=>{
      const chosen=d.ID===offer?.ID;
      const purchased=shop.Owned.some(x=>x.Item===d.ID&&x.Seat===seat);
      return <div key={d.ID}>
        <button className="decorRow" aria-expanded={chosen} onClick={e=>{
          setPreview("");
          choosePreviewRoom("");
          select(chosen?"":d.ID);
          const row=e.currentTarget;
          if(!chosen) requestAnimationFrame(()=>row.parentElement?.scrollIntoView({block:"nearest"}));
        }}>
          <DecorIcon item={d.ID}/><strong>{d.Name}</strong>
          <small>{purchased?"In bezit":d.Cost ? d.Cost+" zaden":"Gratis"}</small>
        </button>
        {chosen && <div id="decorOffer">
          <DecorIcon item={d.ID}/><p>Past bij {d.Fit.toLowerCase()}.</p>
          {target && <button type="button" className="option" aria-expanded={preview===d.ID}
            onClick={()=>setPreview(preview===d.ID ? "" : d.ID)}>Bekijk in {target.room.name}</button>}
          {target && preview===d.ID && <>
            {targets.length>1 && <label className="decorPreviewRoom">Ruimte
              <select aria-label="Ruimte voor de voorvertoning" value={target.room.id} onChange={event=>choosePreviewRoom(event.target.value)}>
                {targets.map(candidate=><option key={candidate.room.id} value={candidate.room.id}>{candidate.room.name}</option>)}
              </select>
            </label>}
            <DecorPreview key={d.ID+":"+target.room.id} item={d.ID} target={target}/>
          </>}
          {owned ? <p>Deze decoratie staat in je verzameling.</p> :
            <button className="option" disabled={shop.Personal.Available<d.Cost} onClick={()=>void tend("decor",d.ID,1,{})}>
              {shop.Personal.Available<d.Cost ? "Nog onvoldoende zaden" : `Bevestig · ${shop.Personal.Available-d.Cost} zaden over`}
            </button>}
        </div>}
      </div>;
    })}</div>
    <h3>Beloningen thuis</h3>
    <details><summary>Beloning toevoegen</summary>{editor()}</details>
    {shop.Rewards.map(r=><details key={r.ID}><summary>{r.Name} · {r.Cost} zaden · {r.Scope==="shared"?"Samen":"Persoonlijk"}{r.State!=="active"&&" · "+states[r.State]}</summary>
      {r.State==="active" && <div className="sillButtons"><button disabled={(r.Scope==="shared"?shop.Shared:shop.Personal).Available<r.Cost} onClick={()=>confirming===r.ID ? void tend("redeem",r.ID,r.Version,{}).then(()=>confirm("")) : confirm(r.ID)}>{confirming===r.ID ? "Inwisselen bevestigen" : r.Scope==="shared" ? "Samen voorstellen" : "Inwisselen"}</button>{confirming===r.ID && <button onClick={()=>confirm("")}>Terug</button>}</div>}
      {r.State!=="archived" && <><details><summary>Bewerken</summary>{editor(r)}</details>
        <div className="sillButtons"><button onClick={()=>void tend("rewardState",r.ID,r.Version,{Title:r.State==="active"?"disabled":"active"})}>{r.State==="active"?"Uitschakelen":"Inschakelen"}</button>
        <button onClick={()=>void tend("rewardState",r.ID,r.Version,{Title:"archived"})}>Archiveren</button></div></>}
    </details>)}
    <h3>Geschiedenis</h3>
    {shop.Orders.length ? shop.Orders.map(o=><div className="bookOwned" key={o.ID}><strong>{o.Label}</strong><p>{o.Name} · {o.Cost} zaden · {states[o.State]}</p>
      <div className="sillButtons">
        {o.State==="pending"&&!o.Mine&&<><button onClick={()=>void tend("redemption",o.ID,o.Version,{Title:"accepted"})}>Akkoord</button><button onClick={()=>void tend("redemption",o.ID,o.Version,{Title:"declined"})}>Afwijzen</button></>}
        {["pending","accepted"].includes(o.State)&&o.Mine&&<button onClick={()=>void tend("redemption",o.ID,o.Version,{Title:"cancelled"})}>Annuleren</button>}
        {o.State==="accepted"&&<button onClick={()=>void tend("redemption",o.ID,o.Version,{Title:"fulfilled"})}>Markeer uitgevoerd</button>}
      </div>
    </div>) : <p>Er is nog niets ingewisseld.</p>}
  </div>;
}
export function RealPlants({ shop,today,tend,photo }: {shop:Shop;today:string;tend:Tend;photo:(id:string,v:number,file?:File)=>Promise<void>}){
  const editor=(plant?:Real)=><form key={plant?.Version} onSubmit={e=>{
    e.preventDefault();
    const f=new FormData(e.currentTarget);
    void tend("realPlant",plant?.ID ?? "new",plant?.Version ?? 1,{Title:String(f.get("name")),Quantity:String(f.get("notes")),From:String(f.get("acquired"))});
  }}>
    <label>Naam <input name="name" maxLength={64} required defaultValue={plant?.Name}/></label>
    <label>In huis sinds <input name="acquired" type="date" max={today} defaultValue={plant?.Acquired ?? today} required/></label>
    <label>Notities <textarea name="notes" maxLength={700} defaultValue={plant?.Notes}/></label>
    <button>Plant bewaren</button>
  </form>;
  return <div className="realPlants">
    <details><summary>Een echte plant toevoegen</summary>{editor()}</details>
    {shop.Real.map(p=><details key={p.ID}><summary>{p.Name} · {p.Acquired}</summary>
      {p.Photo&&<img loading="lazy" alt={p.Name} src={`/api/v1/plant-photo/${encodeURIComponent(p.ID)}?v=${p.Version}`}/>}
      <p>{p.Notes}</p>
      <details><summary>Naam, datum en notities bewerken</summary>{editor(p)}</details>
      <form onSubmit={e=>{e.preventDefault();const file=new FormData(e.currentTarget).get("photo");if(file instanceof File&&file.size)void photo(p.ID,p.Version,file);}}>
        <label>Foto kiezen (JPEG of PNG, maximaal 2 MB en 2048 × 2048)<input name="photo" type="file" accept="image/jpeg,image/png" required/></label>
        <button>Foto bewaren</button>
      </form>
      {p.Photo&&<button className="option" onClick={()=>void photo(p.ID,p.Version)}>Foto verwijderen</button>}
    </details>)}
  </div>;
}

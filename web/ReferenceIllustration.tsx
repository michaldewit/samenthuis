import {useState} from "react";
import type {HouseProjection} from "./houseProjection";
import {illustrationView, matchingIllustration} from "./referenceHouse";
import {MasterCropImage} from "./proefwoning";

export function ReferenceIllustration({pack, model, storey, onStorey, onRoom, progress}: {
  pack: NonNullable<ReturnType<typeof matchingIllustration>>;
  model: HouseProjection;
  storey?: number|"all";
  onStorey?: (level:number|"all")=>void;
  onRoom: (id:string)=>void;
  progress: (id:string)=>"open"|"quiet"|"confirmed";
}) {
  const [failed, setFailed]=useState<string>();
  const level=typeof storey==="number" && storey<pack.levels.length ? storey : "all";
  const {master,rooms}=illustrationView(pack,level);
  const view=pack.id+":"+level;
  return <>
    <label className="storeyPicker">Woonlaag
      <select aria-label="Zichtbare woonlaag" value={level}
        onChange={event=>onStorey?.(event.target.value==="all" ? "all" : Number(event.target.value))}>
        {pack.levels.map((_,index)=><option value={index} key={index}>{index===0?"Begane grond":`Verdieping ${index}`} · uitsnede</option>)}
        <option value="all">Hele huis</option>
      </select>
    </label>
    {failed===view ? <p role="status">De illustratie kon niet laden. Kies een kamer hieronder.</p> :
      <div className="dollhouse" data-illustration={pack.id} data-illustration-level={level}>
        <MasterCropImage key={view} master={master} onError={()=>setFailed(view)} />
        {model.rooms.filter(room=>(level==="all" || room.level===level) &&
          pack.levels[room.level]?.includes(room.kind)).map(room=>{
          const [x,y]=rooms[room.kind];
          const status=progress(room.id);
          return <div key={room.id} className="dollhouseAnchor" style={{left:x+"%",top:y+"%"}}>
            <button type="button" className="dollhouseTarget" aria-label={room.name} data-room-progress={status}
              aria-description={status==="confirmed"?"Beurt afgerond":undefined}
              onClick={()=>onRoom(room.id)}><span aria-hidden="true"/></button>
          </div>;
        })}
      </div>}
  </>;
}

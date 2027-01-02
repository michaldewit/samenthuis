import { useState } from "react";
import manifest from "./room-props.json";
import { DecorIcon } from "./decorArt";

type Registration = {
  id: string;
  asset: string;
  dimensions: number[];
  receiver: {
    scene: string; room: string; anchor: string; pivot: number[];
    widthRatio: number; widthBounds: number[];
  };
};

const registered: Registration[] = manifest.props.flatMap(entry=>
  entry.status==="approved" && entry.asset && entry.dimensions && entry.receiver
    ? [{id:entry.id,asset:entry.asset,dimensions:entry.dimensions,receiver:entry.receiver}] : []);

export function roomProp(id:string, scene:string|undefined, room:string, anchor:string) {
  return registered.find(({id:item,receiver})=>item===id && receiver.scene===scene &&
    receiver.room===room && receiver.anchor===anchor);
}

export function RoomProp({prop,width,preview=false}:{prop:Registration;width:number;preview?:boolean}) {
  const [failed, setFailed] = useState(false);
  if (failed) return preview ? null : <DecorIcon item={prop.id}/>;
  const {pivot,widthRatio,widthBounds} = prop.receiver;
  return <img className="roomRegisteredProp" src={"/scenes/"+prop.asset} alt=""
    width={prop.dimensions[0]} height={prop.dimensions[1]} data-room-prop={prop.id}
    data-prop-preview={preview || undefined} onError={()=>setFailed(true)}
    style={{width:Math.max(widthBounds[0],Math.min(widthBounds[1],width*widthRatio)),
      transform:`translate(-${pivot[0]*100}%, -${pivot[1]*100}%)`}}/>;
}

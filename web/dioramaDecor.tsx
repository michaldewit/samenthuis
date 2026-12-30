import { useState } from "react";
import { DecorIcon } from "./decorArt";

const paintedDecor = new Set(["blue","clay","can"]);

/** Optional painted equipment for the shared architectural camera. */
export function DioramaDecor({item}:{item:string}) {
  const [failed,setFailed] = useState("");
  if (failed===item || !paintedDecor.has(item)) return <DecorIcon item={item}/>;
  return <img className="dioramaDecorSprite" src={`/scenes/inrichting-${item}.webp`} alt=""
    data-decor-sprite={item} width="180" height="180" onError={()=>setFailed(item)}/>;
}

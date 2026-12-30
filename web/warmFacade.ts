import { useEffect, useState } from "react";

const warmed = new Map<string,string>();
const warming = new Set<string>();
const changes = new EventTarget();
const pathFor = (id:string) => `/scenes/${id}-mini-280.webp`;

async function remember(id:string,response?:Response) {
  if (!response?.ok || warmed.has(id)) return;
  const url = URL.createObjectURL(await response.blob());
  const sample = new Image();
  sample.src = url;
  try {
    await sample.decode();
    if (!warmed.has(id)) {
      warmed.set(id,url);
      changes.dispatchEvent(new Event(id));
      return;
    }
  } catch {
    // Keep the vector facade when the picture cannot be decoded.
  }
  URL.revokeObjectURL(url);
}

// Called only when the full exterior view has already loaded.
export function warmFacade(id:string) {
  if (warmed.has(id) || warming.has(id)) return;
  warming.add(id);
  void fetch(pathFor(id)).then(response=>remember(id,response)).catch(()=>{}).finally(()=>warming.delete(id));
}

export function useWarmFacade(id?:string) {
  const [, refresh] = useState(0);
  useEffect(()=>{
    if (!id) return;
    const update = () => refresh(value=>value+1);
    changes.addEventListener(id,update);
    // Reading the optional offline cache never starts a network request.
    if (!warmed.has(id)) void Promise.resolve()
      .then(()=>window.caches?.match(pathFor(id)))
      .then(response=>remember(id,response))
      .catch(()=>{});
    return ()=>changes.removeEventListener(id,update);
  },[id]);
  return id ? warmed.get(id) : undefined;
}

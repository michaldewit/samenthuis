import { useEffect, useState } from "react";

const warmed = new Map<string,string>();
const warming = new Set<string>();
const changes = new EventTarget();
const pathFor = (id:string) => `/scenes/${id}-mini-280.webp`;

// The regular same-origin path lets the browser reuse its decoded image and
// keeps the application's content security policy intact.
export function warmFacade(id:string) {
  if (warmed.has(id) || warming.has(id)) return;
  warming.add(id);
  const source = pathFor(id);
  const sample = new Image();
  sample.src = source;
  void sample.decode().then(()=>{
    warmed.set(id,source);
    changes.dispatchEvent(new Event(id));
  }).catch(()=>{
    // Keep the vector facade when the picture cannot be decoded.
  }).finally(()=>warming.delete(id));
}

export function useWarmFacade(id?:string) {
  const [, refresh] = useState(0);
  useEffect(()=>{
    if (!id) return;
    const update = () => refresh(value=>value+1);
    changes.addEventListener(id,update);
    // Only a controlling worker can serve an already cached optional image.
    // Without such a worker, the ordinary entry never requests artwork.
    if (!warmed.has(id) && navigator.serviceWorker?.controller) void Promise.resolve()
      .then(()=>window.caches?.match(pathFor(id)))
      .then(response=>{ if (response?.ok) warmFacade(id); })
      .catch(()=>{});
    return ()=>changes.removeEventListener(id,update);
  },[id]);
  return id ? warmed.get(id) : undefined;
}

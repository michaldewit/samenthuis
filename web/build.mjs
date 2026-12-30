import {createHash} from "node:crypto";
import {readFileSync, readdirSync, writeFileSync} from "node:fs";

const assets = readdirSync("dist/assets").map(file => "/assets/" + file);
// The 3D renderer can be downloaded on first use. Its availability must not
// determine whether the household can install or reopen the task app offline.
const artwork = readdirSync("dist/scenes").sort().map(file => "/scenes/" + file);
const optional = [...assets.filter(file => /^\/assets\/(miniature|roomScene|taakobjecten|woningvormen)-/.test(file)), ...artwork];
const core = ["/", "/manifest.webmanifest", "/icon.svg", ...assets.filter(file => !optional.includes(file))];
const shellHash = createHash("sha256")
  .update(JSON.stringify({core, optional}))
  .update(readFileSync("dist/index.html"));
for (const path of artwork) shellHash.update(readFileSync("dist" + path));
const revision = shellHash.digest("hex").slice(0, 24);

writeFileSync("dist/sw.js", `
const core=${JSON.stringify(core)}, optional=${JSON.stringify(optional)}, key="st-shell-v2-${revision}";
self.onpush=e=>e.waitUntil(self.registration.showNotification('SamenThuis',{body:'Je dagoverzicht staat klaar.',tag:'dag'}));
self.onnotificationclick=e=>{e.notification.close();e.waitUntil(clients.openWindow('/'));};
self.oninstall=e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(core)));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('st-')&&k!==key).map(k=>caches.delete(k)))));
self.onfetch=e=>{
  const url=new URL(e.request.url);
  if(url.origin!==location.origin||e.request.method!=="GET")return;
  const path=url.pathname;
  if(!core.includes(path)&&!optional.includes(path))return;
  e.respondWith((async()=>{
    const cache=await caches.open(key).catch(()=>null);
    const saved=await cache?.match(path).catch(()=>null);
    if(saved)return saved;
    const response=await fetch(e.request);
    if(response.ok&&optional.includes(path)){
      try{await cache?.put(path,response.clone());}catch{} // Storage can be denied or full.
    }
    return response;
  })());
};
`);

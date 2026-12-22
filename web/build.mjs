import {readdirSync,writeFileSync} from "node:fs"
const files=["/","/manifest.webmanifest","/icon.svg",...readdirSync("dist/assets").map(x=>"/assets/"+x)]
writeFileSync("dist/sw.js",`
const files=${JSON.stringify(files)}, key="st-"+files.join("-")
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('st-')&&k!==key).map(k=>caches.delete(k)))))
self.onfetch=e=>{
 const u=new URL(e.request.url)
 if(u.origin===location.origin&&files.includes(u.pathname)&&e.request.method==="GET")
 e.respondWith(caches.open(key).then(c=>c.match(u.pathname)).then(r=>r||fetch(e.request)))
}
`)

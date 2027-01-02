import {createHash} from "node:crypto";
import {readFileSync, readdirSync, statSync, writeFileSync} from "node:fs";

const assets = readdirSync("dist/assets").map(file => "/assets/" + file);
// The 3D renderer can be downloaded on first use. Its availability must not
// determine whether the household can install or reopen the task app offline.
const artwork = readdirSync("dist/scenes").sort().map(file => "/scenes/" + file);
const roomProps = JSON.parse(readFileSync("room-props.json","utf8"));
const propHashes = new Set();
const propIDs = new Set();
if (roomProps.version!==1) throw new Error("Onbekende voorwerpregistratie");
for (const prop of roomProps.props) {
  if (propIDs.has(prop.id)) throw new Error("Dubbele voorwerpregistratie: "+prop.id);
  propIDs.add(prop.id);
  if (prop.status==="reserved" && !prop.asset) continue;
  if (prop.status!=="approved" || !artwork.includes("/scenes/"+prop.asset) || propHashes.has(prop.sha256)) {
    throw new Error("Ongeldig voorwerpbeeld: "+prop.id);
  }
  const bytes = readFileSync("dist/scenes/"+prop.asset);
  if (bytes.length!==prop.bytes || createHash("sha256").update(bytes).digest("hex")!==prop.sha256) {
    throw new Error("Voorwerpbeeld wijkt af van registratie: "+prop.id);
  }
  propHashes.add(prop.sha256);
}
const shells = JSON.parse(readFileSync("house-shells.json", "utf8"));
const reference = JSON.parse(readFileSync("reference-scenes.json", "utf8"));
for (const [view,{crop:[x,y,width,height],sourceWidth=reference.master.width,width:large,rooms,lights=[]}] of Object.entries(reference.plates)) {
  if (x<0 || y<0 || width<=0 || height<=0 || x+width>800 || y+height>800 ||
      large<=480 || large>width*sourceWidth/800) throw new Error("Ongeldige bronuitsnede: "+view);
  for (const size of [480,large]) {
    if (!artwork.includes(`/scenes/${reference.id}-${view}-${size}.webp`)) {
      throw new Error("Referentieplaat ontbreekt: "+view);
    }
  }
  if (lights.some(([px,py,w,h])=>w<=0 || h<=0 || px-w/2<x || px+w/2>x+width ||
      py-h/2<y || py+h/2>y+height)) throw new Error("Raamanker valt buiten beeld: "+view);
  for (const kind of rooms) {
    const room=reference.rooms[kind];
    if (!room) throw new Error("Onbekende kamerregistratie: "+kind);
    const points=[room.target,room.plant,...Object.values(room.places),
      ...(room.cat?[room.cat]:[]),...Object.values(room.objects??{}),...(room.glass??[])];
    if (points.some(([px,py])=>px<=x || px>=x+width || py<=y || py>=y+height)) {
      throw new Error("Referentieanker valt buiten beeld: "+view);
    }
  }
}
if (!artwork.includes(`/scenes/${reference.id}-mini-${reference.miniature.width}.webp`)) {
  throw new Error("Referentie-miniatuur ontbreekt");
}
const dwellings = JSON.parse(readFileSync("../data/woningvormen.json", "utf8"));
const facadeReferences = JSON.parse(readFileSync("facade-references.json","utf8"));
if (facadeReferences.version!==1) throw new Error("Onbekende gevelregistratie");
for (const entry of facadeReferences.exteriors) {
  const dwelling = dwellings.dwellings.find(item=>item.id===entry.dwelling);
  if (!dwelling?.styles.includes(entry.skin) || entry.levels.some(level=>level<1 || level>dwelling.levels) ||
      !entry.widths.every(width=>artwork.includes(`/scenes/${entry.id}-${width}.webp`))) {
    throw new Error("Ongeldige gevelregistratie: "+entry.id);
  }
}
const illustrated=JSON.parse(readFileSync("reference-illustrations.json","utf8"));
function insideCrop([x,y], [left,top,width,height]) {
  return x>left && x<left+width && y>top && y<top+height;
}
for (const pack of illustrated) {
  const dwelling=dwellings.dwellings.find(form=>form.id===pack.dwelling);
  const kinds=pack.levels.flat();
  if (!dwelling || dwelling.levels<pack.levels.length || pack.storeys.length!==pack.levels.length ||
      new Set(kinds).size!==kinds.length || kinds.length!==Object.keys(pack.rooms).length) {
    throw new Error("Ongeldige woningillustratie: "+pack.id);
  }
  for (const width of pack.widths) {
    if (!artwork.includes(`/scenes/${pack.id}-master-${width}.webp`)) throw new Error("Bronplaat ontbreekt: "+pack.id);
  }
  for (const crop of [pack.overview,...pack.storeys,...Object.values(pack.rooms).map(room=>room.crop)]) {
    const [x,y,w,h]=crop;
    if (x<0 || y<0 || w<=0 || h<=0 || x+w>800 || y+h>800) throw new Error("Ongeldige uitsnede: "+pack.id);
  }
  pack.levels.forEach((rooms,level)=>rooms.forEach(kind=>{
    const room=pack.rooms[kind];
    if (!room || !insideCrop(room.target,pack.overview) || !insideCrop(room.target,pack.storeys[level]) ||
        [room.target,room.plant,...Object.values(room.objects)].some(point=>!insideCrop(point,room.crop))) {
      throw new Error("Kameranker valt buiten de bron: "+pack.id+"/"+kind);
    }
  }));
}

const shellIDs = new Set();
if (shells.version !== 1) throw new Error("Onbekende versie van de cascatalogus");
for (const shell of shells.cases) {
  const dwelling = dwellings.dwellings.find(form=>form.id===shell.dwelling);
  if (shellIDs.has(shell.id) || !dwelling?.styles.includes(shell.skin) || shell.levels<1 || shell.levels>dwelling.levels ||
      shell.top.length!==shell.levels || shell.targetY.length!==shell.levels ||
      shell.left.length!==shell.targetX.length || shell.left.length>dwelling.columns ||
      !Number.isFinite(shell.spriteScale) || shell.spriteScale<=0 || shell.spriteScale>.3 ||
      shell.litWindows.some(window=>!Array.isArray(window)||window.length!==4) ||
      [...shell.top,...shell.targetY,...shell.left,...shell.targetX,...shell.litWindows.flat()].some(value=>!Number.isFinite(value)||value<=0||value>=100)) {
    throw new Error("Ongeldig casco " + shell.id);
  }
  shellIDs.add(shell.id);
  if (shell.frontWindows.length!==shell.levels ||
      shell.frontWindows.flat().some(point=>point!==null && (!Array.isArray(point) || point.length!==2 ||
        point.some(value=>!Number.isFinite(value)||value<=0||value>=100)))) {
    throw new Error("Raamkaart van het casco is ongeldig: " + shell.id);
  }
  if (!artwork.includes(`/scenes/${shell.id}-mini-280.webp`)) throw new Error("Gevelminiatuur ontbreekt: " + shell.id);
  for (const state of ["gesloten","open"]) {
    for (const width of [480,880]) {
      if (!artwork.includes(`/scenes/${shell.id}-${state}-${width}.webp`)) throw new Error("Casco ontbreekt: " + shell.id);
    }
  }
}
for (const width of [400,800]) {
  if (!artwork.includes(`/scenes/woonkamer-casco-${width}.webp`)) throw new Error("Woonkamercasco ontbreekt");
}
for (const model of ["zitbank","bed","keukenblok","boekenkast"]) {
  if (!artwork.includes(`/scenes/meubel-${model}.webp`)) throw new Error("Proefmeubel ontbreekt: " + model);
}
for (const item of ["blue","clay","can"]) {
  if (!artwork.includes(`/scenes/inrichting-${item}.webp`)) throw new Error("Geschilderde inrichting ontbreekt: "+item);
}
const scenes = JSON.parse(readFileSync("scenes.json", "utf8"));
const objectCatalogue = JSON.parse(readFileSync("../data/taakobjecten.json", "utf8"));
const roomCatalogue = JSON.parse(readFileSync("../data/ruimtes.json", "utf8"));
const point = value => Array.isArray(value) && value.length === 2 &&
  value.every(coordinate => Number.isFinite(coordinate) && coordinate > 0 && coordinate < 100);
const master = JSON.parse(readFileSync("proefwoning-camera.json", "utf8"));
if (master.version!==1) throw new Error("Onbekende versie van de woningcamera");
for (const [key,camera] of Object.entries(master.rooms)) {
  const kind = camera.kind ?? key;
  const [x,y,width,height] = camera.frame;
  const inside = value => point(value) && value[0]>x && value[0]<x+width && value[1]>y && value[1]<y+height;
  const detail = camera.detail;
  if (camera.full) {
    const {frame,detail:full}=camera.full;
    if (frame.length!==4 || frame.some(n=>!Number.isFinite(n) || n<=0) ||
        frame[0]+frame[2]>100 || frame[1]+frame[3]>100 ||
        Math.abs(frame[2]/frame[3]-full.width/full.height)>.006 ||
        full.width<800 || ![256,480,full.width].every(size=>artwork.includes(`/scenes/${full.asset}-${size}.webp`))) {
      throw new Error("Onvolledige kamerschil: "+kind);
    }
  }
  if (camera.overview && ![480,880].every(size=>artwork.includes(`/scenes/${camera.overview}-${size}.webp`))) {
    throw new Error("Casco voor kameruitsnede ontbreekt: "+kind);
  }
  if (detail && ((!detail.asset.match(/^[a-z]+(?:-[a-z0-9]+)+$/) || !detail.asset.endsWith(`-${kind}`)) ||
      !Number.isInteger(detail.width) || detail.width<640 ||
      !Number.isInteger(detail.height) || detail.height<=0 ||
      Math.abs(detail.width/detail.height-width/height)>.005 ||
      [480,detail.width].some(size=>!artwork.includes(`/scenes/${detail.asset}-${size}.webp`)))) {
    throw new Error("Ongeldige kameruitsnede: "+kind);
  }
  if (camera.frame.length!==4 || camera.frame.some(value=>!Number.isFinite(value) || value<=0) ||
      x+width>100 || y+height>100 ||
      (camera.cat && !inside(camera.cat)) ||
      (camera.cutawayPlant && !point(camera.cutawayPlant)) ||
      (camera.visible && (camera.visible.length<3 || !camera.visible.every(inside))) ||
      (camera.structure && (!camera.overview || !camera.structure.every(inside))) ||
      ![camera.target,camera.plant,...camera.glass,...Object.values(camera.objects),...Object.values(camera.places)].every(inside) ||
      Object.keys(camera.places).some(id=>!roomCatalogue.physicalPlaces.some(place=>place.id===id && place.kinds.includes(kind))) ||
      Object.entries(camera.materials ?? {}).some(([id,layer])=>!Object.hasOwn(camera.objects,id) ||
        !objectCatalogue.objects.some(object=>object.id===id && object.rooms.includes(kind)) ||
        !layer.panel?.startsWith("M") || !layer.grain?.startsWith("M") || !/^#[0-9a-f]{6}$/i.test(layer.color) ||
        [layer.opacity,layer.grainOpacity].some(value=>value!==undefined && (!Number.isFinite(value) || value<0 || value>1)))) {
    throw new Error("Ongeldig camerakader: "+kind);
  }
}
const storeys = JSON.parse(readFileSync("verdiepingscamera.json", "utf8"));
for (const [group, names] of Object.entries({beneden:["woonkamer","keuken"],boven:["slaapkamer","hal"]})) {
  const {frame,rooms}=storeys[group];
  const inside = ([x,y])=>Number.isFinite(x) && Number.isFinite(y) &&
    x>frame[0] && x<frame[0]+frame[2] && y>frame[1] && y<frame[1]+frame[3];
  if (frame.length!==4 || !frame.every(Number.isFinite) || frame[2]<=0 || frame[3]<=0 ||
      !artwork.includes(`/scenes/laag-${group}-840.webp`)) throw new Error("Ongeldige woonlaag: "+group);
  for (const kind of names) {
    const {target,plant,cat,places,detail:camera}=rooms[kind];
    const {detail}=camera;
    if (![target,plant,...(cat?[cat]:[]),...Object.values(places)].every(inside) ||
        !artwork.includes(`/scenes/laag-${kind}-840.webp`) ||
        detail.asset!==`laag-detail-${kind}` || detail.width!==960 ||
        Math.abs(detail.width/detail.height-camera.frame[2]/camera.frame[3])>.006 ||
        ![480,960].every(size=>artwork.includes(`/scenes/${detail.asset}-${size}.webp`))) {
      throw new Error("Ongeldig woonlaagbeeld: "+kind);
    }
  }
}
const family = JSON.parse(readFileSync("gezinswoning-beelden.json", "utf8"));
for (const [kind,{asset,width,height}] of Object.entries(family.details)) {
  const frame=storeys.beneden.rooms[kind]?.detail.frame;
  if (!frame || Math.abs(width/height-frame[2]/frame[3])>.006 ||
      ![480,width].every(size=>artwork.includes(`/scenes/${asset}-${size}.webp`))) {
    throw new Error("Onvolledig geschilderd kamerdetail: "+kind);
  }
}
for (const file of ["gezin-open-480","gezin-open-880","gezin-snijlijnen-480","gezin-snijlijnen-880",
  ...["beneden","boven","woonkamer","keuken","slaapkamer","hal"].map(kind=>`gezin-laag-${kind}-840`),
  ...["slaapkamer","hal"].flatMap(kind=>[480,960].map(size=>`gezin-detail-${kind}-${size}`))]) {
  if (!artwork.includes(`/scenes/${file}.webp`)) throw new Error("Gezinswoninglaag ontbreekt: "+file);
}
if (scenes.version !== 1) throw new Error("Onbekende versie van de scènecatalogus");
const kinds = new Set(objectCatalogue.roomTypes.map(room => room.id));
for (const kind of kinds) {
  const scene = scenes.aliases[kind] ?? kind;
  if (!Object.hasOwn(scenes.rooms, scene)) throw new Error("Kamerbeeld ontbreekt voor " + kind);
}
for (const [kind, scene] of Object.entries(scenes.rooms)) {
  if (!kinds.has(kind) || !point(scene.plant)) throw new Error("Ongeldige kamerverankering voor " + kind);
  for (const width of [400, 800]) {
    if (!artwork.includes(`/scenes/${kind}-${width}.webp`)) throw new Error("Kamerbeeld ontbreekt voor " + kind);
  }
  const objectIDs = new Set(objectCatalogue.objects.filter(object=>object.rooms.includes(kind)).map(object=>object.id));
  for (const [id, appearance] of Object.entries(scene.materials ?? {})) {
    if (!Object.hasOwn(scene.points,id) || !appearance.panel || !appearance.grain || !/^#[0-9a-f]{6}$/i.test(appearance.color)) {
      throw new Error(`Ongeldige materiaaltoestand ${kind}/${id}`);
    }
  }
  for (const [id, position] of Object.entries(scene.points)) {
    if (!objectIDs.has(id) || !point(position)) throw new Error(`Ongeldig voorwerpanker ${kind}/${id}`);
  }
}
for (const [alias, scene] of Object.entries(scenes.aliases)) {
  if (!kinds.has(alias) || !Object.hasOwn(scenes.rooms, scene)) throw new Error("Onbekende kamer of beeld voor " + alias);
}
for (const anchor of roomCatalogue.physicalPlaces) {
  if (!point(scenes.placement[anchor.id]) || anchor.kinds.some(kind => !kinds.has(kind))) {
    throw new Error("Ongeldig plaatsingsanker " + anchor.id);
  }
}

const optional = assets.filter(file => /^\/assets\/(miniature|roomScene|proefwoning|taakobjecten|woningvormen|scenes|paintedRoom)-/.test(file));
const artSizes = Object.fromEntries(artwork.map(path=>[path,statSync("dist"+path).size]));
const core = ["/", "/manifest.webmanifest", "/icon.svg", ...assets.filter(file => !optional.includes(file))];
const shellHash = createHash("sha256")
  .update(JSON.stringify({core, optional, artSizes}))
  .update(readFileSync("dist/index.html"));
for (const path of artwork) shellHash.update(readFileSync("dist" + path));
const revision = shellHash.digest("hex").slice(0, 24);

writeFileSync("dist/sw.js", `
const core=${JSON.stringify(core)}, optional=${JSON.stringify(optional)}, key="st-shell-v2-${revision}";
const artSizes=${JSON.stringify(artSizes)}, artKey="st-art-v1-${revision}";
const artByteLimit=16*1024*1024, artEntryLimit=96;
let artWrites=Promise.resolve();

async function saveArt(cache,path,response) {
  const entries=await cache.keys();
  const size=request=>artSizes[new URL(request.url).pathname] ?? 0;
  let bytes=entries.reduce((sum,request)=>sum+size(request),0);
  let count=entries.length;
  for(const request of entries){
    if(count<artEntryLimit&&bytes+artSizes[path]<=artByteLimit)break;
    if(!await cache.delete(request))return;
    count--;
    bytes-=size(request);
  }
  if(count<artEntryLimit&&bytes+artSizes[path]<=artByteLimit)await cache.put(path,response);
}

async function illustration(request,path) {
  const cache=await caches.open(artKey).catch(()=>null);
  const saved=await cache?.match(path).catch(()=>null);
  if(saved)return saved;
  const response=await fetch(request);
  if(cache&&artSizes[path]<=artByteLimit&&response.ok&&!response.redirected&&Number(response.headers.get("content-length"))===artSizes[path]){
    const copy=response.clone();
    artWrites=artWrites.then(async()=>{
      if(!await cache.match(path))await saveArt(cache,path,copy);
    }).catch(()=>{}); // A denied or full cache must not hide a network image.
    await artWrites;
  }
  return response;
}
self.onpush=e=>e.waitUntil(self.registration.showNotification('SamenThuis',{body:'Je dagoverzicht staat klaar.',tag:'dag'}));
self.onnotificationclick=e=>{e.notification.close();e.waitUntil(clients.openWindow('/'));};
self.oninstall=e=>e.waitUntil(caches.open(key).then(cache=>cache.addAll(core)));
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>/^st-(shell-v2|art-v1)-[a-f0-9]{24}$/.test(k)&&k!==key&&k!==artKey).map(k=>caches.delete(k)))));
self.onfetch=e=>{
  const url=new URL(e.request.url);
  if(url.origin!==location.origin||e.request.method!=="GET")return;
  const path=url.pathname;
  if(!url.search&&Object.hasOwn(artSizes,path)){
    e.respondWith(illustration(e.request,path));
    return;
  }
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

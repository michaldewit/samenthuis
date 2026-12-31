import {execFileSync} from "node:child_process";
import {readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";

const [open,closed,output,upper] = process.argv.slice(2);
if (!open || !closed || !output) throw new Error("Gebruik: node art/exporteer-warme-woning.mjs OPEN.png DICHT.png UITVOERMAP [BOVEN.png]");
const web = new URL("../web/",import.meta.url);
const scenes = new URL("public/scenes/",web).pathname;
execFileSync(process.execPath,[new URL("warme-woning.mjs",import.meta.url).pathname,output]);
const use = (program,args) => execFileSync(program,args);
const convert = (...args) => use("magick",args);
const mark = JSON.parse(readFileSync(join(output,"camera.json"),"utf8"));
const cameraPath = new URL("proefwoning-camera.json",web);
const metadata = JSON.parse(readFileSync(cameraPath,"utf8"));
const source = Number(execFileSync("magick",["identify","-format","%w",open],{encoding:"utf8"}));
const closedSource = Number(execFileSync("magick",["identify","-format","%w",closed],{encoding:"utf8"}));
if (source!==1254 || closedSource!==source) throw new Error("Bronplaten moeten beide 1254 × 1254 zijn.");
const registered = join(output,"gesloten-gekaderd.png");
// Surveyed registration, same scale in both directions, 14px right and 27px down.
convert("-size",`${source}x${source}`,"xc:#f4e5c8",closed,"-geometry","+14+27","-composite",registered);
for(const [state,input] of [["open",open],["gesloten",registered]]) {
  for(const size of [480,880]) convert(input,"-resize",`${size}x`, "-quality","82",
    join(scenes,`proefwoning-${state}-${size}.webp`));
}
if (upper) {
  if (execFileSync("magick",["identify","-format","%wx%h",upper],{encoding:"utf8"})!=="1254x1254") throw new Error("Bovenlaag moet dezelfde bronmaat gebruiken");
  for(const size of [480,880]) convert(upper,"-resize",`${size}x`,"-quality","81",
    join(scenes,`proefwoning-bovenlaag-${size}.webp`));
}
const silhouette=join(output,"silhouet.png");
use("inkscape",[join(output,"silhouet.svg"),"--export-filename="+silhouette]);
convert(registered,silhouette,"-alpha","on","-compose","CopyAlpha","-composite",
  "-resize","280x","-quality","84",join(scenes,"proefwoning-mini-280.webp"));

for(const [kind,room] of Object.entries(mark.rooms)) {
  if(room.structure && !upper) continue;
  const [x,y,w,h]=room.frame.map(value=>Math.round(value*source/100));
  const width=Math.max(652,w), left=x-Math.round((width-w)/2);
  const pct = value => Number((value/source*100).toFixed(5));
  room.frame=[left,y,width,h].map(pct);
  room.detail={asset:"proefwoning-"+kind,width,height:h};
  const crop=`${width}x${h}+${left}+${y}`;
  for(const size of [480,width])convert(room.structure ? upper : open,"-crop",crop,"+repage","-resize",`${size}x`, "-quality",size===480?"81":"85",
    join(scenes,`proefwoning-${kind}-${size}.webp`));
  metadata.rooms[kind]=room;
}
writeFileSync(cameraPath,JSON.stringify(metadata,null,2)+"\n");

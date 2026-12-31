import {execFileSync} from "node:child_process";
import {readFileSync,writeFileSync} from "node:fs";
import {join} from "node:path";

const [paint,output]=process.argv.slice(2);
if (!paint || !output) throw new Error("Geef de geschilderde atlas en een uitvoermap.");
execFileSync(process.execPath,[new URL("warme-woning.mjs",import.meta.url).pathname,output]);
const atlas=JSON.parse(readFileSync(join(output,"volledige-kamers.json"),"utf8"));
const [w,h]=execFileSync("magick",["identify","-format","%w %h",paint],{encoding:"utf8"}).split(" ").map(Number);
if (Math.abs(w/atlas.width-h/atlas.height)>.012) throw new Error("De atlas moet dezelfde camera en beeldverhouding houden.");
const scale=w/atlas.width;
const web=new URL("../web/",import.meta.url);
const scenes=new URL("public/scenes/",web).pathname;
const path=new URL("proefwoning-camera.json",web);
const data=JSON.parse(readFileSync(path,"utf8"));
for(const {kind,frame,atlas:region} of atlas.rooms){
  const [x,y,width,height]=region.map(value=>Math.round(value*scale));
  const asset="proefwoning-"+kind+"-schil";
  data.rooms[kind].full={
    frame:frame.map(value=>value/10),detail:{asset,width,height},
  };
  const crop=`${width}x${height}+${x}+${y}`;
  for(const size of [256,480,width]) {
    execFileSync("magick",[paint,"-crop",crop,"+repage","-resize",size+"x","-quality",size===width?"84":"79",
      join(scenes,`${asset}-${size}.webp`)]);
  }
}
writeFileSync(path,JSON.stringify(data,null,2)+"\n");

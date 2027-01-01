import {execFileSync} from "node:child_process";
import {mkdirSync, readdirSync, readFileSync, writeFileSync} from "node:fs";
import {join} from "node:path";
import {registerFamilyShell} from "./registreer-gezinscasco.mjs";
import {detailCamera, projector} from "./projectie.mjs";

const [output]=process.argv.slice(2);
if(!output) throw new Error("Geef een werkmap voor de beeldproef.");
mkdirSync(output,{recursive:true});
const source=name=>new URL(name,import.meta.url).pathname;
const web=new URL("../web/",import.meta.url);
const scene=name=>new URL("public/scenes/"+name,web).pathname;
const magick=(...args)=>execFileSync("magick",args,{encoding:"utf8"});
for(const [id,offset] of Object.entries({eiken:"+0+0",kalk:"+256+0",linnen:"+0+256",steen:"+256+256"})){
  magick(source("gezinswoning-materialen.webp"),"-crop","256x256"+offset,"+repage","-colorspace","Gray",
    "-level","0%,100%,1.22","-resize","128x","-quality","78",join(output,id+".jpg"));
}
execFileSync(process.execPath,[source("warme-woning.mjs"),output,output],{encoding:"utf8"});
for(const file of readdirSync(output).filter(name=>/^gezin-.*\.svg$/.test(name))){
  const id=file.slice(0,-4);
  if (id==="gezin-casco-dicht" || id==="gezin-snijlijnen") continue;
  const sizes=id==="gezin-open" ? [480,880]:id.startsWith("gezin-detail-")?[480,960]:[840];
  for(const size of sizes){
    const png=join(output,`${id}-${size}.png`);
    execFileSync("inkscape",[join(output,file),`--export-width=${size}`,`--export-filename=${png}`],{encoding:"utf8"});
    magick(png,"-quality","83",scene(`${id}-${size}.webp`));
  }
}
registerFamilyShell(output,source,scene);
const read=path=>JSON.parse(readFileSync(path,"utf8"));
const metadata=read(join(output,"verdiepingscamera.json"));
const survey=read(source("gezinswoning-meetpunten.json"));
const details={};
const project=projector(detailCamera);
const image=source("gezinswoning-verfplaat.webp");
if(magick("identify","-format","%wx%h",image)!=="1713x918") throw new Error("Onverwachte afmetingen van de verfplaat.");
for(const [kind,{offset,width,marks}] of Object.entries(survey)){
  const [x,y,w,h]=metadata.beneden.rooms[kind].detail.frame;
  const height=Math.round(width*h/w);
  for(const {name,world,pixel} of marks){
    const projected=project(world).map((v,i)=>(v/10-[x,y][i])*width/w+(i===0?offset:0));
    const error=Math.hypot(pixel[0]-projected[0],pixel[1]-projected[1]);
    if(error>9) throw new Error(`${kind}/${name}: ${error.toFixed(2)} bronpixels afwijking`);
  }
  const asset="gezin-detail-"+kind;
  details[kind]={asset,width,height};
  for(const size of [480,width]){
    magick(image,"-crop",`${width}x${height}+${offset}+0`,"+repage","-resize",size+"x","-quality","86",scene(`${asset}-${size}.webp`));
  }
}
const model=read(join(output,"gezinswoning-kaders.json"));
writeFileSync(new URL("gezinswoning-beelden.json",web),JSON.stringify({...model,details},null,2)+"\n");

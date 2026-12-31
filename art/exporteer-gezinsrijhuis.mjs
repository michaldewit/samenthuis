import {readFileSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {join} from "node:path";
import {axes,camera,familyProjection,percent,round} from "./projectie.mjs";

const [open,closed,output,upper]=process.argv.slice(2);
if (!open||!closed||!output||!upper) throw new Error("Gebruik OPEN.png DICHT.png UITVOERMAP BOVEN.png");
const web=new URL("../web/",import.meta.url);
const scenes=new URL("public/scenes/",web).pathname;
const run=(...args)=>execFileSync("magick",args);
execFileSync(process.execPath,[new URL("warme-woning.mjs",import.meta.url).pathname,output]);
for(const image of [open,closed,upper]){
  if (execFileSync("magick",["identify","-format","%wx%h",image],{encoding:"utf8"})!=="1254x1254") throw new Error("Bronplaat moet 1254 × 1254 zijn");
}
for(const [state,image] of [["open",open],["gesloten",closed]]) {
  for(const size of [480,880]) run(image,"-resize",size+"x","-quality","82",join(scenes,`gezinsrijhuis-${state}-${size}.webp`));
}
const alpha=join(output,"gezinsrijhuis-alpha.png");
execFileSync("inkscape",[join(output,"gezinsrijhuis-silhouet.svg"),"--export-filename="+alpha]);
run(closed,alpha,"-alpha","on","-compose","CopyAlpha","-composite","-resize","280x","-quality","83",join(scenes,"gezinsrijhuis-mini-280.webp"));

const {scale,origin,floors}=familyProjection;
const stage=origin.map(value=>value/10);
const at=point=>point.map((n,i)=>round(n*scale+stage[i]));
const world=point=>at(percent(point));
const delta=extent=>round(extent*scale);
const convertPath=path=>path.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,(_,x,y)=>at([Number(x),Number(y)]).join(" "));
const points=record=>Object.fromEntries(Object.entries(record).map(([key,p])=>[key,at(p)]));
const base=JSON.parse(readFileSync(join(output,"camera.json"),"utf8")).rooms;
const cameraPath=new URL("proefwoning-camera.json",web);
const cameraModel=JSON.parse(readFileSync(cameraPath,"utf8"));
for(const kind of ["woonkamer","keuken"]){
  const c=base[kind], id="gezinsrijhuis-"+kind;
  const [left,top]=at(c.frame.slice(0,2));
  const [w,h]=c.frame.slice(2).map(delta);
  const [x1,y1,w1,h1]=[left,top,w,h].map(value=>Math.round(value*1254/100));
  const width=Math.max(652,w1), x=x1-Math.round((width-w1)/2);
  const frame=[x,y1,width,h1].map(n=>round(n*100/1254));
  const materials=Object.fromEntries(Object.entries(c.materials).map(([key,material])=>
    [key,{...material,panel:convertPath(material.panel),grain:convertPath(material.grain)}]));
  cameraModel.rooms[id]={
    kind,overview:"gezinsrijhuis-open",frame,
    detail:{asset:id,width,height:h1},
    visible:c.visible.map(at),target:at(c.target),plant:at(c.plant),cat:c.cat&&at(c.cat),
    places:points(c.places),objects:points(c.objects),glass:c.glass.map(at),
    floor:convertPath(c.floor),rug:c.rug&&convertPath(c.rug),materials,
  };
  const crop=`${width}x${h1}+${x}+${y1}`;
  for(const size of [480,width]) run(open,"-crop",crop,"+repage","-resize",size+"x","-quality",size===480?"81":"85",join(scenes,`${id}-${size}.webp`));
}
for(const level of [1,2]){
  const shift = (floors[level]+.01-2.69)*axes[2][1]*camera.scale*scale/10;
  const layer = "gezinsrijhuis-boven-"+level;
  const x=Math.round(1254*stage[0]/100), y=Math.round(1254*(stage[1]+shift)/100);
  const registered=join(output,layer+".png");
  // The room design, scale and orientation remain the same. Move it only along the height axis.
  run("-size","1254x1254","xc:none","(",upper,"-resize",Math.round(1254*scale)+"x",")",
    "-geometry",`${x<0?"":"+"}${x}${y<0?"":"+"}${y}`,"-composite",registered);
  for(const size of [480,880]) run(registered,"-resize",size+"x","-quality","80",join(scenes,`${layer}-${size}.webp`));
  for(const kind of ["slaapkamer","hal"]){
    const c=cameraModel.rooms[kind];
    const adjust=point=>{
      const [u,v]=at(point);
      return [u,round(v+shift)];
    };
    const [left,top]=adjust(c.frame.slice(0,2));
    cameraModel.rooms[`gezinsrijhuis-${level}-${kind}`]={
      ...c,kind,overview:layer,
      frame:[left,top,...c.frame.slice(2).map(delta)],
      structure:c.visible.map(adjust),visible:c.visible.map(adjust),
      target:adjust(c.target),plant:adjust(c.plant),glass:c.glass.map(adjust),
      places:Object.fromEntries(Object.entries(c.places).map(([id,p])=>[id,adjust(p)])),
      objects:Object.fromEntries(Object.entries(c.objects).map(([id,p])=>[id,adjust(p)])),
      floor:c.floor.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g,(_,u,v)=>adjust([Number(u),Number(v)]).join(" ")),
    };
  }
}
writeFileSync(cameraPath,JSON.stringify(cameraModel,null,2)+"\n");

const hullPath=new URL("house-shells.json",web);
const hull=readFileSync(hullPath,"utf8");
const model={id:"gezinsrijhuis",dwelling:"rij-gezin",skin:"modern",levels:3,
  left:[25,56],top:[16,38,58],targetX:[37,68],targetY:[30,50,72],spriteScale:.19,
  frontWindows:[5.10,2.55,0].map(floor=>[[1.99,floor+.70],[floor?5.97:6.63,floor+.74]].map(([x,z])=>world([x,-.1,z]))),
  litWindows:[5.10,2.55,0].flatMap(floor=>[[1.99,floor+1.38,12],[floor?5.97:6.63,floor+1.4,floor?11:5]].map(([x,z,w])=>
    [...world([x,-.025,z]),w,8])),
};
const blocks=hull.match(/    \{\n[\s\S]*?\n    \}/g) ?? [];
const block=id=>blocks.find(text=>JSON.parse(text).id===id);
const existing=block(model.id);
const anchor=existing ?? block("modernhuis");
if (!anchor) throw new Error("Modern casco ontbreekt in de cascatalogus");
const formatted=JSON.stringify(model,null,2)
  .replace(/\[\s*([\d.,\s]+?)\s*\]/g,(_,numbers)=>"["+numbers.trim().replace(/\s+/g," ")+"]")
  .split("\n").map(line=>"    "+line).join("\n");
writeFileSync(hullPath,hull.replace(anchor,existing ? formatted : formatted+",\n"+anchor));

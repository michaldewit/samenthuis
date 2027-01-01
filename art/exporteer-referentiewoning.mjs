/** Export locally supplied plates; every open view is a crop of the same master. */
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {join} from "node:path";

const [input] = process.argv.slice(2);
if (!input) throw new Error("Geef de map met de lokaal geautoriseerde beeldbronnen.");
const {id,plates,master,miniature} = JSON.parse(readFileSync(new URL("../web/reference-scenes.json",import.meta.url)));
const scene=(view,width)=>new URL(`../web/public/scenes/${id}-${view}-${width}.webp`,import.meta.url).pathname;
function geometry(plate) {
  const {source=master.source,sourceWidth=master.width,crop:[x,y,w,h],width}=plate;
  const image=join(input,source+".webp"),scale=sourceWidth/800;
  if (execFileSync("magick",["identify","-format","%wx%h",image],{encoding:"utf8"}) !== `${sourceWidth}x${sourceWidth}` || width>w*scale) {
    throw new Error("Bronmaat wijkt af: "+source);
  }
  const [left,top,right,bottom]=[x,y,x+w,y+h].map(n=>Math.round(n*scale));
  return [image,"-crop",`${right-left}x${bottom-top}+${left}+${top}`,"+repage"];
}
for (const [view,plate] of Object.entries(plates)) {
  const crop=geometry(plate);
  for (const size of [480,plate.width]) {
    execFileSync("magick",[...crop,"-resize",`${size}x`,"-strip","-quality","79",scene(view,size)]);
  }
}

// This transparent thumbnail shares the exact exterior with the full explorer.
const {crop:[x,y,w,h]}=plates.closed;
const width=miniature.width,height=Math.round(h*width/w);
const outline=miniature.outline.map(([px,py])=>`${(px-x)*width/w},${(py-y)*height/h}`).join(" ");
execFileSync("magick",[
  "(",...geometry(plates.closed),"-resize",`${width}x${height}!`,")",
  "(","-size",`${width}x${height}`,"xc:black","-fill","white","-draw","polygon "+outline,")",
  "-alpha","off","-compose","CopyOpacity","-composite","-strip","-quality","82",scene("mini",width),
]);

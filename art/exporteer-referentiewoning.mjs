/** Export locally supplied working plates. No rotation, warp or upscaling. */
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {join} from "node:path";

const [input] = process.argv.slice(2);
if (!input) throw new Error("Geef de map met de lokaal geautoriseerde beeldbronnen.");
const {id,plates} = JSON.parse(readFileSync(new URL("../web/reference-scenes.json",import.meta.url)));
for (const [view,{source,sourceWidth=1200,crop:[x,y,w,h],width}] of Object.entries(plates)) {
  const image = join(input, source+".webp");
  const scale=sourceWidth/800;
  if (execFileSync("magick",["identify","-format","%wx%h",image],{encoding:"utf8"}) !== `${sourceWidth}x${sourceWidth}` || width>w*scale) {
    throw new Error("Bronmaat wijkt af: "+source);
  }
  const [left,top,right,bottom] = [x,y,x+w,y+h].map(n=>Math.round(n*scale));
  for (const size of [480,width]) {
    const output = new URL(`../web/public/scenes/${id}-${view}-${size}.webp`,import.meta.url).pathname;
    execFileSync("magick",[image,"-crop",`${right-left}x${bottom-top}+${left}+${top}`,"+repage",
      "-resize",`${size}x`,"-strip","-quality","81",output]);
  }
}

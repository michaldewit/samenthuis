import {execFileSync} from "node:child_process";
import {join} from "node:path";
import {familyShell as house, shellFaces, shellStage} from "./gezinswoning-casco.mjs";

const magick=(...args)=>execFileSync("magick",args);
const stage=point=>shellStage(point).map(n=>n*1.254);
const face=(x,y,z,w,h)=>[[x,y,z],[x+w,y,z],[x+w,y,z+h],[x,y,z+h]];
const {side,frontSlope}=shellFaces();
const front=face(0,0,0,house.width,house.eave);
const cutSlope=frontSlope.map((p,i)=>i===0||i===3?[house.width-1.05,p[1],p[2]]:p);

export function registerFamilyShell(output, source, scene) {
  const closed=source("gezinswoning-gesloten-verfbron.webp");
  const timber=source("gezinswoning-snijlijnen-verfbron.webp");
  const render=(id,base)=>{
    const svg=join(output,id+".svg");
    execFileSync("inkscape",[svg,"--export-width=1254",`--export-filename=${base}`]);
  };
  const plane=(base,art,marks,dest,mask=dest)=>{
    const pairs=marks.flatMap(([x,y],i)=>[x*1254/460,y*1254/460,...stage(dest[i])]);
    const vertices=mask.map(p=>stage(p).join(",")).join(" ");
    const warp=join(output,"casco-warp.png");
    const matte=join(output,"casco-matte.png");
    magick(art,"-alpha","on","-virtual-pixel","transparent","-define","distort:viewport=1254x1254+0+0",
      "-distort","Affine",pairs.join(" "),"+repage",warp);
    magick("-size","1254x1254","xc:none","-fill","white","-draw",`polygon ${vertices}`,matte);
    // Intersect the projected plane with the warped source's alpha.
    magick(base,"(",warp,matte,"-compose","DstIn","-composite",")","-compose","Over","-composite",base);
  };
  const applySide=base=>plane(base,closed,[[299,401],[377,331],[299,162]],[side[0],side[1],side[4]],side);
  const applyRoof=(base,mask)=>plane(base,closed,[[37,88],[299,161],[82,4]],
    [frontSlope[0],frontSlope[1],frontSlope[3]],mask);

  const exterior=join(output,"casco-dicht-geregistreerd.png");
  render("gezin-casco-dicht",exterior);
  plane(exterior,closed,[[44,319],[299,401],[44,96]],[front[0],front[1],front[3]],front);
  applySide(exterior);
  applyRoof(exterior,frontSlope);
  for(const size of [480,880]) {
    magick(exterior,"-background","#f6efdf","-alpha","remove","-alpha","off",
      "-resize",size+"x","-quality","84",scene(`gezinsrijhuis-gesloten-${size}.webp`));
  }
  magick(exterior,"-resize","280x","-quality","83",scene("gezinsrijhuis-mini-280.webp"));

  const edge=join(output,"casco-snijrand-geregistreerd.png");
  const guide=join(output,"casco-snijmasker.png");
  render("gezin-snijlijnen",guide);
  magick(guide,edge);
  applySide(edge);
  applyRoof(edge,cutSlope);
  for(const [floor,marks] of [
    [5.10,[[77,146],[311,215],[77,141]]],
    [2.55,[[77,222],[312,290],[77,217]]],
  ]) {
    const beam=face(.04,house.cut-.025,floor-.17,house.width-.08,.17);
    plane(edge,timber,marks,[beam[0],beam[1],beam[3]],beam);
  }
  // Preserve the exported architectural silhouette exactly, including the
  // open bays, instead of accepting the generated cutout's stray pixels.
  magick(edge,guide,"-alpha","on","-compose","CopyAlpha","-composite",edge);
  for(const size of [480,880]) {
    magick(edge,"-resize",size+"x","-quality","84",scene(`gezin-snijlijnen-${size}.webp`));
  }
}

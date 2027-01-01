import {execFileSync} from "node:child_process";
import {mkdirSync} from "node:fs";
import {join} from "node:path";

const [output]=process.argv.slice(2);
if (!output) throw new Error("Geef een werkmap voor de compacte cascoproef.");
mkdirSync(output,{recursive:true});
const scene=name=>new URL("../web/public/scenes/"+name,import.meta.url).pathname;
execFileSync(process.execPath,[new URL("warme-woning.mjs",import.meta.url).pathname,output]);
const raster=(id,width)=>{
  const png=join(output,id+"-"+width+".png");
  execFileSync("inkscape",[join(output,id+".svg"),`--export-width=${width}`,`--export-filename=${png}`]);
  return png;
};
for(const width of [480,880]){
  execFileSync("magick",[scene(`proefwoning-gesloten-${width}.webp`),raster("compact-zijmasker",width),
    "-alpha","on","-compose","CopyAlpha","-composite","-quality","83",scene(`compact-zijgevel-${width}.webp`)]);
  execFileSync("magick",[raster("compact-trap",width),"-quality","83",scene(`compact-trap-${width}.webp`)]);
}
for(const [id,sizes] of [["laag-hal",[840]],["laag-detail-hal",[480,960]]]){
  for(const width of sizes) execFileSync("magick",[raster(id,width),"-quality","85",scene(`${id}-${width}.webp`)]);
}

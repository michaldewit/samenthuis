import {execFileSync} from "node:child_process";
import {copyFileSync,readdirSync} from "node:fs";
import {join} from "node:path";

const [output]=process.argv.slice(2);
if (!output) throw new Error("Geef een werkmap voor de projectie-export.");
execFileSync(process.execPath,[new URL("warme-woning.mjs",import.meta.url).pathname,output]);
const web=new URL("../web/",import.meta.url);
for(const file of readdirSync(output).filter(name=>/^laag-.*\.svg$/.test(name))){
  const id=file.slice(0,-4);
  const sizes=id.startsWith("laag-detail-")?[480,960]:[840];
  for(const size of sizes){
    const raster=join(output,`${id}-${size}.png`);
    execFileSync("inkscape",[join(output,file),`--export-width=${size}`,`--export-filename=${raster}`]);
    execFileSync("magick",[raster,"-quality","85",
      new URL(`public/scenes/${id}-${size}.webp`,web).pathname]);
  }
}
copyFileSync(join(output,"verdiepingscamera.json"),new URL("verdiepingscamera.json",web));

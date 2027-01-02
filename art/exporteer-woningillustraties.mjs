import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const [directory] = process.argv.slice(2);
if (!directory) throw new Error("Geef de map met werkbeelden uit de private handoff.");
const catalogue=JSON.parse(readFileSync(new URL("../web/reference-illustrations.json",import.meta.url)));
for (const {id,source,widths} of catalogue) {
  const input=join(directory,source+".webp");
  for (const width of widths) {
    const dest=new URL(`../web/public/scenes/${id}-master-${width}.webp`,import.meta.url).pathname;
    execFileSync("magick",[input,"-resize",`${width}x`,"-strip","-quality","76",dest]);
  }
}

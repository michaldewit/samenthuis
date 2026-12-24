import assert from "node:assert/strict";
import { chromium } from "../web/node_modules/playwright/index.mjs";

assert.equal(process.env.ST_ORIGIN, "http://127.0.0.1:18080");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const fallback of [false, true]) {
    const page = await browser.newPage({ viewport: {width: 360, height: 850}, reducedMotion: "reduce" });
    if (fallback) await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, ...args) {
        return type.startsWith("webgl") ? null : original.call(this,type,...args);
      };
    });
    const button = (name) => page.getByRole("button", {name, exact: typeof name === "string"});
    await page.goto(process.env.ST_ORIGIN);
    await page.getByLabel("Naam", {exact:true}).fill("Ada");
    await page.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
    await button("Aanmelden").click();
    await button(/^Onze vensterbank/).click();
    await button("Bekijk het huis in 3D").click();
    if (!fallback) {
      const canvas = page.locator(".miniatureCanvas canvas");
      await canvas.waitFor();
      assert.ok(await canvas.evaluate(el => el.getContext("webgl2")?.getParameter(0x1f02)?.includes("WebGL 2")));
      const png = await canvas.screenshot();
      assert.ok(png.length > 3000, "Blank canvas");
      if(process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/miniatuur-buiten.png"});
      await canvas.click();
      await page.locator('[data-view="inside"]').waitFor();
      if(process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/miniatuur-kamers.png"});
    } else {
      await page.locator(".miniatureFallback").waitFor();
      await button("Bekijk de kamers").click();
    }
    const kitchen = button(/^Keuken.*klaar vandaag/);
    await kitchen.focus();
    await page.keyboard.press("Enter");
    assert.equal(await page.getByLabel("Ruimte of Hoofdstuk").inputValue(), "Keuken");
    await button("Terug").click();
    await button("Bekijk de kamers").waitFor();
    await page.close();
  }
  console.log("OK WebGL 2, buiten → kamers → keuken, toetsenbord en terugval");
} finally { await browser.close(); }

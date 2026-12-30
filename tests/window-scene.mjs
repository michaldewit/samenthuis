// Synthetic presentation fixtures only. The real action/queue journey runs separately.
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium, webkit, devices } from "../web/node_modules/playwright/index.mjs";

const origin = process.env.ST_ORIGIN;
assert.equal(origin, "http://127.0.0.1:18080");
const output = process.env.ST_GROWTH_IMAGES;
if (output) await mkdir(output, { recursive: true });
const catalogue = JSON.parse(await readFile("data/kat.json", "utf8"));
const iphone = process.env.PROJECT === "iphone";
const browser = await (iphone ? webkit : chromium).launch({
  executablePath: !iphone && !process.env.CI ? process.env.CHROMIUM : undefined,
});
const states = ["healthy", "thirsty", "drooping", "wilting", "critical", "dead", "healthy"];
const scores = [93, 76, 65, 42, 7, 0, 100];
const poses = ["satisfied", "judging", "curious", "disappointed", "dramatic", "sleeping", "impressed"];
try {
  const page = await browser.newPage({
    ...devices[iphone ? "iPhone 15" : "Pixel 7"],
    reducedMotion: "reduce", serviceWorkers: "block", locale: "nl-NL",
  });
  let index = -1;
  await page.route("**/api/v1/snapshot*", async route => {
    const response = await route.fetch();
    if (index < 0 || !response.ok()) return route.fulfill({response});
    const json = await response.json();
    const garden = json.garden;
    for (const plant of garden.Plants) plant.Total = 85;
    const rule = catalogue.rules.find(r => r.pose === poses[index]);
    const line = rule.lines.find(l => l.tone === "mild");
    const condition = { State: states[index], Score: scores[index] };
    Object.assign(garden.Climate, {
      Personal: condition, Shared: condition,
      Cat: { ID: line.id, Text: line.text, Pose: rule.pose },
    });
    await route.fulfill({response, json});
  });
  await page.goto(origin);
  await page.getByLabel("Naam", { exact: true }).fill("Ada");
  await page.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await page.getByRole("button", { name: "Aanmelden", exact: true }).click();
  const entry = page.getByRole("button", { name: /Onze vensterbank/ });
  await entry.waitFor();
  await page.setViewportSize({width: 360, height: 850});
  assert.ok(await entry.locator(".sillStart").evaluate(el=>el.clientWidth>=44 && el.clientHeight>=44));
  if (output) await page.screenshot({path:join(output,"vandaag-360.png"),scale:"css"});
  await entry.click();
  const seeds = page.locator(".sillForeground [data-stage='0']");
  assert.equal(await seeds.count(), 3);
  assert.equal(await page.locator(".windowBox").count(),1);
  assert.equal(await page.locator(".plantPortrait svg").count(),1);
  if (output) await page.screenshot({path: join(output, "start-360.png"), scale: "css"});
  await page.keyboard.press("Escape");
  await entry.click();
  const targets=page.locator(".windowTarget");
  await targets.nth(1).focus();
  await page.keyboard.press("Enter");
  await page.getByTestId("plant-growth-0").waitFor();
  assert.equal(await page.locator(".sillPlant").count(),1);
  assert.equal(await targets.nth(1).getAttribute("aria-pressed"),"true");
  await targets.last().tap();
  await page.getByTestId("plant-growth-2").waitFor();
  assert.equal(await page.getByText("Plant een naam geven").count(),0);
  await page.getByRole("button",{name:"Plantenboek",exact:true}).tap();
  await page.getByRole("button",{name:"Terug",exact:true}).tap();
  await targets.first().waitFor();
  await page.keyboard.press("Escape");
  const silhouettes = new Set();
  const expressions = new Set();
  for (index = 0; index < poses.length; index++) {
    const width = [360, 400, 900, 360, 400, 400, 1280][index];
    await page.setViewportSize({width, height: 850});
    await page.emulateMedia({colorScheme: index === 3 ? "dark" : "light"});
    await page.reload();
    await entry.click();
    const scene = page.locator(".sillView");
    const cat = scene.locator(`[data-expression="${poses[index]}"]`);
    await cat.waitFor({timeout: 6000});
    assert.equal(await scene.locator('[data-cat="cyperse"]').count(),1);
    assert.equal(await page.locator('.hero [data-cat="cyperse"]').count(),1);
    const foliage = scene.locator("[data-foliage]");
    assert.equal(await foliage.count(), 3);
    assert.equal(await foliage.first().getAttribute("data-foliage"), states[index]);
    assert.equal(await foliage.last().getAttribute("data-foliage"), "healthy");
    silhouettes.add(await foliage.first().innerHTML());
    expressions.add(await cat.innerHTML());
    assert.ok(await scene.evaluate(node => {
      const box = node.getBoundingClientRect();
      return node.closest(".sheetBody").scrollWidth <= node.closest(".sheetBody").clientWidth &&
        [...node.querySelectorAll(".sillForeground svg[data-stage], .sillForeground > svg")].every(svg => {
          const b = svg.getBoundingClientRect();
          return b.left >= box.left && b.right <= box.right && b.top >= box.top && b.bottom <= box.bottom;
        });
    }));
    assert.ok(await page.locator(".sillLinks button").evaluateAll(items =>
      items.length === 6 && items.every(button => button.offsetHeight >= 44)));
    assert.ok(await targets.evaluateAll(nodes => nodes.length===3 && nodes.every(n=>n.offsetHeight>=44 && n.offsetWidth>=44)));
    if (output) {
      const name = `${index}-${states[index]}-${poses[index]}-${width}.png`;
      await page.screenshot({path: join(output, name), scale: "css"});
      await scene.screenshot({path: join(output, "scene-"+name), scale: "css"});
    }
    await page.keyboard.press("Escape");
    await scene.waitFor({state:"detached"});
  }
  assert.equal(silhouettes.size, 6);
  assert.equal(expressions.size, 7);
  console.log("OK zes conditielagen, zeven kattenposes en vensterbank op 360/400/900/1280");
} finally {
  await browser.close();
}

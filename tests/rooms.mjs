// Screenshots with all chapters unlocked in the browser only. No writes to the catalogue.
import {chromium} from "../web/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
const dir=process.env.ST_GROWTH_IMAGES;
if(dir) await mkdir(dir,{recursive:true});
assert.equal(process.env.ST_ORIGIN,"http://127.0.0.1:18080");
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
  const page=await browser.newPage({viewport:{width:360,height:850},locale:"nl-NL",reducedMotion:"reduce",serviceWorkers:"block"});
  page.setDefaultTimeout(5000);
  await page.route("**/api/v1/snapshot*",async route=>{
    const response=await route.fetch();
    if(!response.ok()) return route.fulfill({response});
    const json=await response.json();
    for(const chapter of json.garden.House.Chapters) chapter.Unlocked=true;
    json.garden.House.Mature=20;
    for(const plant of json.garden.Plants) plant.Total=85;
    const garden=json.garden;
    garden.House.Objects.find(o=>o.Slot==="raam-1").Slot="keuken-venster";
    garden.Plants.find(p=>p.Seat===1).Total=25;
    garden.Climate.Personal={State:"thirsty",Score:76};
    await route.fulfill({response,json});
  });
  await page.goto(process.env.ST_ORIGIN);
  await page.getByLabel("Naam",{exact:true}).fill("Ada");
  await page.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  const button=name=>page.getByRole("button",{name,exact:true});
  await button("Aanmelden").click();
  const open=async name=>{
    await page.getByRole("button",{name:/^Onze vensterbank/}).click();
    await button(name).click();
  };
  const shot=async name=>{
    assert.ok(await page.locator(".sheetBody").evaluate(n=>n.scrollWidth<=n.clientWidth));
    if(dir) await page.screenshot({path:dir+"/"+name+".png"});
  };
  await open("Plantenboek");
  await page.getByRole("button",{name:/Pannenkoekplant/}).click();
  await shot("plant");
  await page.keyboard.press("Escape");
  await open("Tuincentrum");
  await page.getByRole("button",{name:/Keramieken pot/}).click();
  await page.locator("#decorOffer").waitFor();
  await shot("winkel");
  await page.keyboard.press("Escape");
  await open("Ons huis");
  const picker=page.getByLabel("Hoofdstuk");
  for(const width of [360,400,900,1280]) {
   await page.setViewportSize({width,height:850});
   await page.emulateMedia({colorScheme:width===400?"dark":"light"});
   for(const id of ["vensterbank","plantenhoek","woonkamer","keuken","balkon","tuin","daktuin","Badkamer","Slaapkamer"]){
    await picker.selectOption(id);
    const spots=page.locator(".roomSpot,.windowTarget");
    await spots.first().waitFor();
    assert.ok(await spots.evaluateAll(nodes=>nodes.every(n=>n.offsetWidth>=44&&n.offsetHeight>=44)));
    await shot(width===360?id:width+"-"+id);
    await spots.first().focus();
    await page.keyboard.press("Enter");
    await page.locator(".roomSlots section[data-selected=true]").waitFor();
    assert.equal(await page.locator(".roomSlots section").count(),1);
    if(id==="keuken") {
      assert.equal(await spots.first().locator('[data-stage="2"][data-foliage="thirsty"]').count(),1);
      assert.match(await page.locator(".roomGrowth").innerText(),/Jong plantje · 25% groei · Dorstig/);
    }
    if(id==="keuken" && width===360) await shot("kruidenrek");
   }
   console.log("OK kamers",width);
  }
} finally {await browser.close()}

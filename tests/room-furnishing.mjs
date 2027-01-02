import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";

const origin = process.env.ST_ORIGIN;
const images = process.env.ST_GROWTH_IMAGES;
assert.equal(origin, "http://127.0.0.1:18080");
assert.match(process.env.ST_DB, /\/tmp\.[A-Za-z0-9]+\/live\.db$/);
if (images) await mkdir(images,{recursive:true});
execFileSync("python3", ["-c", `
import sqlite3, sys
with sqlite3.connect(sys.argv[1]) as db:
    db.execute("insert into growth_credit values(1,'furnishing-fixture',1,'2027-01-01',160)")
`, process.env.ST_DB]);

const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
const button = (page,name) => page.getByRole("button",{name,exact:true});
const snapshot = async page => (await page.request.get(origin+"/api/v1/snapshot")).json();
const action = async (page, state, fields) => page.request.post(origin+"/api/v1/actions",{
  headers:{Origin:origin,"X-CSRF":state.session.CSRF},
  data:{ID:crypto.randomUUID(),Epoch:state.session.Epoch,...fields},
});
const model = process.env.ST_FURNISHING || "vloerlamp";
const registration = JSON.parse(readFileSync("web/room-props.json","utf8")).props.find(item=>item.id===model && item.status==="approved");
assert.ok(registration);
const assetPath = "/scenes/"+registration.asset;
async function visit(name,width,blockedAsset=false) {
  const page = await browser.newPage({viewport:{width,height:850},reducedMotion:"reduce",hasTouch:true,isMobile:true,serviceWorkers:blockedAsset?"block":"allow"});
  if (blockedAsset) await page.route("**"+assetPath,route=>route.fulfill({status:503}));
  page.setDefaultTimeout(15000);
  await page.goto(origin);
  await signInFixture(page,name);
  return page;
}
async function room(page) {
  await button(page,"Verken je huis").click();
  await page.locator(".exploreRoomList").getByRole("button",{name:"Woonkamer",exact:true}).click();
  await page.locator('.roomSceneArt img[src*="compact-bron-woonkamer"]').evaluate(img=>img.decode());
}
async function picture(page,name) {
  if (images) await page.screenshot({path:images+"/"+(model==="boeken" ? "boeken-" : "")+name+".png"});
}

try {
  const a = await visit("Ada",360);
  let state = await snapshot(a);
  assert.equal((await action(a,state,{Kind:"layoutSave",Target:"home",Version:state.layout.revision,
    Layout:{dwelling:"rij-compact",skin:"jaren30",levels:2,
      counts:{woonkamer:1,keuken:1,slaapkamer:1,hal:1},confirmArchive:true}})).status(),200);
  state = await snapshot(a);
  const hall = state.physicalRooms.find(item=>item.kind==="hal");
  if (hall.level!==1) {
    assert.equal((await action(a,state,{Kind:"layoutRoomEdit",Target:hall.id,Version:state.layout.revision,
      RoomEdit:{name:hall.name,level:1,position:1}})).status(),200);
  }
  const b = await visit("Bo",400);
  await a.reload();
  await room(a);
  await room(b);
  await picture(a,"inrichting-voor-360");
  const offer = async page => {
    await page.locator(".roomPlacementList summary").click();
    await page.getByRole("combobox",{name:/^Decoratie/}).selectOption(model);
  };
  await offer(b);
  assert.equal(await button(b,"Onvoldoende zaden").isDisabled(),true);
  assert.equal((await action(b,await snapshot(b),{Kind:"decor",Target:model,Version:1})).status(),409);
  await button(b,"Onvoldoende zaden").scrollIntoViewIfNeeded();
  await picture(b,"inrichting-gesloten-400");
  assert.equal(await a.evaluate(path=>performance.getEntriesByName(location.origin+path).length,assetPath),0);
  const sprite = a.waitForResponse(response=>response.url().endsWith(assetPath));
  await offer(a);
  const spriteResponse = await sprite;
  assert.equal(spriteResponse.status(),200);
  assert.equal((await spriteResponse.body()).length,registration.bytes);
  await a.locator('[data-prop-preview="true"]').evaluate(img=>img.decode());
  await picture(a,"inrichting-proef-360");
  const previewState = await snapshot(a);
  assert.equal(previewState.garden.Shop.Personal.Available,8);
  assert.ok(!previewState.garden.House.Objects.some(item=>item.Model===model));
  const purchase = a.waitForResponse(response=>response.url().endsWith("/api/v1/actions") &&
    response.request().postDataJSON()?.Kind==="decor");
  await button(a,"Speel vrij · 7 zaden").click();
  const bought = await purchase;
  assert.equal(bought.status(),200);
  const ownedRow = a.getByRole("combobox",{name:/^Decoratie/}).locator(`option[value="${model}"]`);
  await a.waitForFunction(id=>document.querySelector(`option[value="${id}"]`)?.textContent.includes("In bezit"),model);
  state = await snapshot(a);
  const owned = state.garden.Shop.Owned.find(item=>item.Item===model);
  assert.equal(state.garden.Shop.Personal.Available,1);
  const duplicate = await a.request.post(bought.url(),{
    headers:{Origin:origin,"X-CSRF":state.session.CSRF},data:bought.request().postDataJSON()
  });
  assert.equal(duplicate.status(),200);
  assert.equal((await snapshot(a)).garden.Shop.Owned.filter(item=>item.Item===model).length,1);
  assert.equal((await action(a,state,{Kind:"decor",Target:model,Version:1})).status(),409);
  assert.equal((await action(a,state,{Kind:"homeMove",Target:owned.ID,Version:state.garden.House.Version,
    Title:model==="boeken" ? "v:legacy-woonkamer:bestaat-niet" : "v:legacy-woonkamer:kamerplank"})).status(),409);
  const staleHouse = (await snapshot(b)).garden.House.Version;
  await button(a,"Kies deze plek").click();
  await button(a,"Plaats in deze kamer").click();
  const lamp = page=>page.locator('.roomPlant[data-placed="true"] .roomRegisteredProp');
  await lamp(a).evaluate(img=>img.decode());
  await lamp(b).evaluate(img=>img.decode());
  assert.match(await ownedRow.textContent(),/In bezit · geplaatst/);
  const placed = (await snapshot(a)).garden.House;
  const slot = placed.Objects.find(item=>item.ID===owned.ID).Slot;
  assert.equal(slot,"v:legacy-woonkamer:"+registration.receiver.anchor);
  await b.getByText("Geplaatst door je huisgenoot",{exact:true}).waitFor();
  assert.equal(await button(b,"Onvoldoende zaden").count(),0);
  assert.equal(await button(b,"Kies deze plek").count(),0);
  const widths = [];
  for (const width of [360,400,900]) {
    await b.setViewportSize({width,height:850});
    await b.waitForFunction(({widthBounds:[min,max],widthRatio})=>{
      const art=document.querySelector(".roomSceneArt");
      const lamp=art?.querySelector(".roomRegisteredProp");
      return lamp && Math.abs(lamp.getBoundingClientRect().width-
        Math.max(min,Math.min(max,art.getBoundingClientRect().width*widthRatio)))<1;
    },registration.receiver);
    widths.push((await lamp(b).boundingBox()).width);
    await picture(b,"inrichting-geplaatst-"+width);
  }
  assert.ok(widths[0]<widths[1] && widths[1]<widths[2],JSON.stringify(widths));
  const bob = await snapshot(b);
  assert.equal((await action(b,bob,{Kind:"homeMove",Target:owned.ID,Version:staleHouse,Title:"opslag"})).status(),409);
  assert.equal((await action(b,bob,{Kind:"homeMove",Target:owned.ID,Version:placed.Version,Title:"opslag"})).status(),403);
  await a.context().setOffline(true);
  await button(a,"Naar opslag").click();
  await a.getByText("Verplaatsing wacht op synchronisatie.",{exact:true}).waitFor();
  assert.equal(await lamp(b).count(),1);
  await a.context().setOffline(false);
  await lamp(b).waitFor({state:"detached"});
  await button(a,"Verplaatsing ongedaan maken").click();
  await lamp(b).waitFor();
  await b.reload();
  await room(b);
  await lamp(b).waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID===owned.ID).Slot,slot);
  assert.equal((await snapshot(a)).garden.Shop.Personal.Available,1);
  if (model==="boeken") {
    const fallback = await visit("Bo",360,true);
    await room(fallback);
    const object = fallback.locator('.roomPlant[data-placed="true"]').getByRole("img",{hidden:true});
    await fallback.locator('.roomPlant[data-placed="true"][aria-label="Stapel boeken"] svg').waitFor();
    assert.equal(await object.count(),0);
  }
  console.log("OK in kamer vrijspelen, ontvangstbewijs, weigering, plaatsen, SSE, opslag, undo en herladen");
} finally {
  await browser.close();
}

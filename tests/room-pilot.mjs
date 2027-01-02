import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";
import { addGeometryGrid, markDetailLandmarks, verifyCamera } from "./diorama-projectie.mjs";

const origin = process.env.ST_ORIGIN;
const images = process.env.ST_GROWTH_IMAGES;
verifyCamera();
assert.equal(origin, "http://127.0.0.1:18080");
assert.match(process.env.ST_DB, /\/tmp\.[A-Za-z0-9]+\/live\.db$/);
if (images) await mkdir(images,{recursive:true});
execFileSync("python3", ["-c", `
import sqlite3, sys
with sqlite3.connect(sys.argv[1]) as db:
    db.execute("delete from occurrence")
    db.execute("update schedule set starts='2099-01-01'")
    db.execute("update task set enabled=id in ('T01','T07','T21','T33','T47')")
    db.execute("insert into decoration values('chair-fixture','chair',0,0)")
`, process.env.ST_DB]);

const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
const button = (page, name) => page.getByRole("button",{name,exact:true});
async function gridShot(page,selector,name,kind) {
  if (!images) return;
  const scene=page.locator(selector);
  await addGeometryGrid(scene,kind);
  await page.screenshot({path:images+"/raster-"+name+".png"});
  await scene.locator("[data-projection-debug]").evaluate(grid=>grid.remove());
}
const snapshot = async page => await (await page.request.get(origin + "/api/v1/snapshot")).json();
const role = {keuken:"legacy-keuken", woonkamer:"legacy-woonkamer", balkon:"legacy-balkon"};
async function apply(page, payload) {
  const state = await snapshot(page);
  const response = await page.request.post(origin + "/api/v1/actions",{
    headers:{"X-CSRF":state.session.CSRF,Origin:origin},
    data:{...payload,ID:crypto.randomUUID(),Epoch:state.session.Epoch},
  });
  assert.equal(response.status(),200, JSON.stringify(payload));
}
async function visit(name, width, failImages = false, options = {}) {
  const context = await browser.newContext({viewport:{width,height:850},reducedMotion:"reduce",deviceScaleFactor:2,...options});
  let requested = 0;
  if (failImages) await context.route("**/scenes/**", r => {
    requested++;
    return r.fulfill({status:503});
  });
  const page = await context.newPage();
  await page.goto(origin);
  await signInFixture(page,name);
  await button(page,"Kamertaken").waitFor();
  return {page, context, requests:() => requested};
}
async function showRoom(page, name) {
  const back = button(page,"Terug naar de woning");
  if (await back.count()) await back.click();
  else if (!await page.getByRole("dialog",{name:"Je woning",exact:true}).count()) {
    await button(page,"Verken je huis").focus();
    await button(page,"Verken je huis").press("Enter");
  }
  const label = name[0].toUpperCase() + name.slice(1);
  const picker = page.locator(".roomFacadePicker");
  await picker.waitFor();
  const window = picker.locator(".roomFacade").getByRole("button",{name:label,exact:true});
  await (await window.count() ? window : picker.locator(".exploreRoomList").getByRole("button",{name:label,exact:true})).click();
  const dialog = page.getByRole("dialog",{name:label,exact:true});
  assert.ok(await dialog.evaluate(el => el.getBoundingClientRect().height >= innerHeight - 1));
  assert.ok(await dialog.locator(".sheetBody").evaluate(el => el.scrollWidth <= el.clientWidth));
}
try {
  const {page:a,context:offline} = await visit("Ada",360);
  for (const [id, kind, room] of [["T01","vaatwasser","keuken"],["T07","aanrecht","keuken"],["T21","vaatwasser","keuken"],["T33","zitbank","woonkamer"],["T47","buitenruimte","balkon"]]) {
    const model = (await snapshot(a)).templates.find(task=>task.id===id);
    await apply(a,{Kind:"bindObject",Target:id,Version:model.version,Binding:{roomId:role[room],kind}});
    await apply(a,{Kind:"extra",Target:id,Version:model.version+1});
  }
  const before = await snapshot(a);
  const turns = before.tasks.filter(task => ["T01","T21"].includes(task.template));
  const linked = turns.filter(task=>task.slot===task.id);
  assert.equal(new Set(linked.map(task=>task.binding?.objectId)).size, 1);
  const turn = linked.find(task=>task.template==="T01");
  assert.ok(turn?.binding?.objectId);
  const original = before.garden.Plants.find(p=>p.Seat===before.garden.Seat).Total;
  const {page:b} = await visit("Bo",400);
  await showRoom(a,"keuken");
  await button(a,"Terug naar de woning").click();
  await a.waitForFunction(() => document.activeElement?.closest('.roomFacadePicker') &&
    (document.activeElement.getAttribute('aria-label') || document.activeElement.textContent) === 'Keuken');
  if (images) await a.screenshot({path:images+"/verken-woning-360.png"});
  const facadeWindow = a.locator(".roomFacadeFloor button").first();
  const roomLabel = await facadeWindow.getAttribute("aria-label");
  assert.ok(roomLabel);
  assert.ok(await facadeWindow.evaluate(el => el.getBoundingClientRect().width >= 44 && el.getBoundingClientRect().height >= 44));
  await facadeWindow.press("Enter");
  await a.getByRole("dialog",{name:roomLabel,exact:true}).waitFor();
  await showRoom(a,"keuken");
  await showRoom(b,"keuken");
  const prop = page => page.locator('.roomPropConfirmation[data-kind="vaatwasser"]');
  assert.equal(await prop(a).count(), 0);
  assert.equal(await prop(b).count(), 0);
  const ring = a.locator(".roomRing").first();
  await ring.waitFor();
  assert.ok(await ring.evaluate(el=>el.getBoundingClientRect().width>=44 && el.getBoundingClientRect().height>=44));
  await ring.focus();
  await ring.press("Enter");
  const turnButton = a.locator(".roomWork").getByRole("button",{name:/^Vaatwasser uitruimen/});
  await turnButton.focus();
  await turnButton.press("Enter");
  await a.getByRole("dialog",{name:"Vaatwasser uitruimen",exact:true}).waitFor();
  await a.keyboard.press("Escape");
  assert.equal(await turnButton.evaluate(el => document.activeElement === el),true);
  await turnButton.press("Enter");
  await offline.setOffline(true);
  await button(a,"Afronden").click();
  await a.locator(".roomWork").getByText("Wacht op synchronisatie",{exact:true}).waitFor();
  assert.notEqual((await snapshot(b)).tasks.find(t=>t.id===turn.id).status,"done");
  assert.equal(await prop(a).count(), 0);
  assert.equal(await prop(b).count(), 0);
  if (images) await a.screenshot({path:images+"/verken-keuken-offline-360.png"});
  await offline.setOffline(false);
  await a.locator(".roomCompletion").getByText(/druppels voor je plant/).waitFor();
  await b.getByRole("button", {name:"Vaatwasser, 1 open beurten", exact:true}).waitFor();
  assert.equal((await snapshot(b)).tasks.find(t=>t.id===turn.id).status,"done");
  await prop(a).waitFor();
  await prop(b).waitFor();
  assert.equal(await prop(b).evaluate(el=>el.getAnimations().length),0);
  assert.equal(await b.locator(".roomSceneArt").getAttribute("data-confirmed"), "false");
  if (images) await b.screenshot({path:images+"/verken-voorwerp-bevestigd-400.png"});
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await prop(a).waitFor({state:"detached"});
  await prop(b).waitFor({state:"detached"});
  await b.getByRole("button",{name:"Vaatwasser, 2 open beurten",exact:true}).waitFor();
  await turnButton.click();
  await button(a,"Afronden").click();
  await prop(b).waitFor();
  const materials = page => page.locator('.roomMaterial[data-kind="vaatwasser"]');
  assert.equal(await materials(a).count(),0);
  const fillDishwasher = a.locator(".roomWork").getByRole("button",{name:/^Vaatwasser inruimen/});
  await fillDishwasher.click();
  await offline.setOffline(true);
  await button(a,"Afronden").click();
  await a.locator(".roomWork").getByText("Wacht op synchronisatie",{exact:true}).waitFor();
  assert.equal(await materials(a).count(),0);
  assert.equal(await materials(b).count(),0);
  await offline.setOffline(false);
  await materials(a).waitFor();
  await materials(b).waitFor();
  if (images) await b.screenshot({path:images+"/verken-vaatwasser-materiaal-400.png"});
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await materials(a).waitFor({state:"detached"});
  await materials(b).waitFor({state:"detached"});
  const confirmed = await snapshot(a);
  const personal = confirmed.garden.Book.Plants.find(p=>p.Source==="starter" && p.Seat===confirmed.garden.Seat);
  const plant = confirmed.garden.House.Objects.find(p=>p.ID===personal.ID);
  assert.ok(confirmed.garden.Plants.find(p=>p.Seat===confirmed.garden.Seat).Total > original);
  await showRoom(a,"woonkamer");
  await button(a,"Plantplek").click();
  await a.getByLabel("Plant kiezen").selectOption(plant.ID);
  await button(a,"Plaats in deze kamer").click();
  await button(a,plant.Name).waitFor();
  await showRoom(b,"woonkamer");
  assert.equal(await b.locator('.roomScene [data-cat="cyperse"]').count(),1);
  await button(b,plant.Name).waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(p=>p.ID===plant.ID).Slot,"v:legacy-woonkamer");
  if (images) await b.screenshot({path:images+"/verken-woonkamer-plaatsing-400.png"});
  await button(b,"Terug naar de woning").click();
  const livingWindow = b.locator(".roomFacadeFloor").getByRole("button",{name:"Woonkamer",exact:true});
  await livingWindow.locator(".roomFacadeObject").waitFor();
  assert.equal((await livingWindow.getAttribute("aria-description")).split(" · ")[0],plant.Name + " in het raam");
  if (images) await b.screenshot({path:images+"/verken-woning-plant-400.png"});
  await button(a,"Verplaatsing ongedaan maken").click();
  await livingWindow.locator(".roomFacadeObject").waitFor({state:"detached"});
  await livingWindow.click();
  await button(b,"Plantplek").waitFor();
  await button(a,"Plek naast de boekenkast").click();
  await a.getByLabel("Voorwerp kiezen").selectOption("chair-fixture");
  await offline.setOffline(true);
  await button(a,"Plaats in deze kamer").click();
  await a.locator(".roomPlantMenu").getByText("Verplaatsing wacht op synchronisatie.",{exact:true}).waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID==="chair-fixture").Slot,"");
  await offline.setOffline(false);
  await button(b,"Tuinbankje").waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID==="chair-fixture").Slot,"v:legacy-woonkamer:boekenkasthoek");
  await button(a,"Kamerplank").click();
  const itemSelect = a.getByLabel("Voorwerp kiezen");
  assert.equal(await itemSelect.locator('option[value="chair-fixture"]').count(),0);
  await itemSelect.selectOption(plant.ID);
  await button(a,"Plaats in deze kamer").click();
  await button(b,plant.Name).waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID===plant.ID).Slot,"v:legacy-woonkamer:kamerplank");
  if (images) await b.screenshot({path:images+"/verken-plaatsingsankers-400.png"});
  await button(a,"Tuinbankje").click();
  assert.equal(await a.getByLabel("Voorwerp kiezen").locator(`option[value="${plant.ID}"]`).count(),0);
  await button(b,plant.Name).click();
  assert.equal(await button(b,"Verplaatsen").count(),0);
  await button(a,plant.Name).click();
  await button(a,"Verplaatsen").click();
  const kitchenWindow = "v:legacy-keuken";
  const chooseRoomPlace = a.getByLabel("Nieuwe plek");
  await button(a,"Plantplek").click();
  assert.equal(await chooseRoomPlace.inputValue(),"v:legacy-woonkamer");
  await chooseRoomPlace.selectOption(kitchenWindow);
  await button(b,"Tuinbankje").click();
  await button(b,"Naar opslag").click();
  await a.getByText("De inrichting is gewijzigd. Open Verplaatsen opnieuw.",{exact:true}).waitFor();
  assert.equal(await button(a,"Verplaats naar deze plek").count(),0);
  await a.locator(".roomPlantMenu").getByRole("button",{name:"Sluiten",exact:true}).click();
  await button(a,"Verplaatsen").click();
  await chooseRoomPlace.selectOption(kitchenWindow);
  const cancelMove = button(a,"Terug naar deze plek");
  assert.notEqual(await cancelMove.evaluate(el=>getComputedStyle(el).color),"rgb(255, 255, 255)");
  if (images) await a.screenshot({path:images+"/verken-verplaatsen-360.png"});
  await offline.setOffline(true);
  await button(a,"Verplaats naar deze plek").click();
  await a.locator(".roomPlantMenu").getByText("Verplaatsing wacht op synchronisatie.",{exact:true}).waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID===plant.ID).Slot,"v:legacy-woonkamer:kamerplank");
  await offline.setOffline(false);
  await button(b,plant.Name).waitFor({state:"detached"});
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID===plant.ID).Slot,kitchenWindow);
  await showRoom(a,"keuken");
  await button(a,plant.Name).click();
  await button(a,"Verplaatsing ongedaan maken").click();
  await button(b,plant.Name).waitFor();
  assert.equal((await snapshot(b)).garden.House.Objects.find(item=>item.ID===plant.ID).Slot,"v:legacy-woonkamer:kamerplank");
  const emptyFloor = button(b,"Plek naast de boekenkast");
  if (await emptyFloor.getAttribute("aria-expanded")!=="true") await emptyFloor.click();
  await b.getByLabel("Voorwerp kiezen").selectOption("chair-fixture");
  await button(b,"Plaats in deze kamer").click();
  await button(b,"Tuinbankje").waitFor();
  for (const width of [900,1280]) {
    await b.setViewportSize({width,height:850});
    const panel = b.getByRole("dialog",{name:"Woonkamer",exact:true});
    assert.ok(await panel.locator(".sheetBody").evaluate(el => el.scrollWidth <= el.clientWidth));
    assert.equal(await panel.locator(".exploreStage").evaluate(el=>el.getAnimations().length),0);
  }
  await button(b,"Terug naar de woning").click();
  await button(b,"Sluiten").click();
  await b.waitForFunction(() => document.activeElement?.textContent === "Verken je huis");

  // A cold cache must not fetch illustrations on the normal task route.
  const failing = await visit("Bo",360,true);
  await failing.page.waitForFunction(async ()=>Boolean((await navigator.serviceWorker.getRegistration())?.active));
  await failing.page.reload();
  await failing.page.waitForFunction(()=>navigator.serviceWorker.controller !== null);
  assert.equal(failing.requests(),0);
  const coldPaths = await failing.page.evaluate(async ()=>{
    const names = await caches.keys();
    const contents = await Promise.all(names.map(async name=>(await caches.open(name)).keys()));
    return contents.flat().map(request=>new URL(request.url).pathname);
  });
  assert.equal(coldPaths.some(path=>path.startsWith("/assets/proefwoning-")),false);
  await failing.context.setOffline(true);
  await failing.page.reload();
  await button(failing.page,"Kamertaken").waitFor();
  await failing.context.setOffline(false);
  await showRoom(failing.page,"keuken");
  await failing.page.locator(".roomObjectList summary").click();
  await button(failing.page,"Vaatwasser").click();
  await failing.page.locator(".roomWork").getByRole("button",{name:/^Vaatwasser inruimen/}).waitFor();
  assert.ok(failing.requests()>0);
  await failing.page.locator(".roomSceneArt").waitFor({state:"detached"});
  if (images) await failing.page.screenshot({path:images+"/verken-terugval-360.png"});
  const times = execFileSync("python3", ["-c", `
import sqlite3,sys
db=sqlite3.connect(sys.argv[1])
print(db.execute("select count(*) from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id=? and c.undone_at is null", (sys.argv[2],)).fetchone()[0])
`, process.env.ST_DB,turn.id], {encoding:"utf8"}).trim();
  assert.equal(times,"1");
  const outdoors = (await snapshot(a)).tasks.filter(task=>task.template==="T47" && task.slot===task.id);
  assert.equal(outdoors.length,1);
  assert.equal(outdoors[0].binding.roomId,"legacy-balkon");
  await showRoom(a,"balkon");
  await a.getByRole("button",{name:/^Buitenruimte, 1 open/}).click();
  const gardenTurn = a.locator(".roomWork").getByRole("button",{name:/^Buitenruimte onderhouden/});
  await gardenTurn.waitFor();
  if (images) await a.screenshot({path:images+"/extra-balkon-hotspot-360.png"});
  await gardenTurn.click();
  await button(a,"Afronden").click();
  await a.locator(".roomCompletion").getByText(/druppels voor je plant/).waitFor();
  const outdoorSources = execFileSync("python3", ["-c", `
import sqlite3, sys
with sqlite3.connect(sys.argv[1]) as db:
    print(db.execute("select count(*) from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id=? and c.undone_at is null", (sys.argv[2],)).fetchone()[0])
`, process.env.ST_DB,outdoors[0].id], {encoding:"utf8"}).trim();
  assert.equal(outdoorSources,"1");
  await button(a,"Terug naar de woning").click();
  const balconyWindow = a.locator(".roomFacadeFloor").getByRole("button",{name:"Balkon",exact:true});
  await balconyWindow.waitFor();
  assert.equal(await balconyWindow.getAttribute("data-room-progress"),"confirmed");
  assert.equal(await balconyWindow.getAttribute("aria-description"),"Beurt afgerond");
  await showRoom(a,"tuin");
  await a.locator('.roomSceneArt img[src$="tuin-400.webp"]').waitFor();
  assert.equal(await a.locator(".roomWork").getByRole("button",{name:/^Buitenruimte onderhouden/}).count(),0);

  await button(a,"Terug naar de woning").click();
  await button(a,"Sluiten").click();
  await button(a,"Beheer, Ada").click();
  await button(a,"Woning indelen").click();
  await a.getByText("Uiterlijk van de gevel",{exact:true}).click();
  await a.getByLabel("Gevelstijl",{exact:true}).selectOption("jaren30");
  await button(a,"Woning opslaan").click();
  await a.locator('form[data-layout-revision="2"]').waitFor();
  await button(a,"Sluiten").click();
  await button(a,"Verken je huis").click();
  await a.locator('[data-cutaway="gesloten"] img').evaluate(img=>img.decode());
  if (images) await a.screenshot({path:images+"/casco-buiten-360.png"});
  await button(a,"Bekijk binnen").click();
  const storey=a.getByRole("combobox",{name:"Zichtbare woonlaag"});
  const plate=a.locator(".storeyPlate");
  const floorRoom=name=>plate.getByRole("button",{name,exact:true});
  assert.equal(await storey.inputValue(),"0");
  assert.equal(await floorRoom("Slaapkamer").count(),0);
  assert.equal(await a.locator(".exploreRoomList").getByRole("button",{name:"Slaapkamer",exact:true}).count(),1);
  await plate.locator("img").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  if (images) {
    await a.screenshot({path:images+"/hele-begane-grond-360.png"});
    await a.setViewportSize({width:900,height:850});
    await a.screenshot({path:images+"/hele-begane-grond-900.png"});
    await a.setViewportSize({width:360,height:850});
  }
  await floorRoom("Woonkamer").click();
  const perspective=a.locator("[data-detail-projection=true] img");
  assert.match(await perspective.evaluate(async img=>{await img.decode();return img.currentSrc;}),/laag-detail-woonkamer-960\.webp$/);
  if (images) await a.screenshot({path:images+"/hogere-camera-woonkamer-360.png"});
  await a.keyboard.press("Escape");
  assert.equal(await storey.inputValue(),"0");
  await floorRoom("Keuken").click();
  assert.match(await perspective.evaluate(async img=>{await img.decode();return img.currentSrc;}),/laag-detail-keuken-960\.webp$/);
  const projectedDishwasher=a.locator(".roomSceneArt").getByRole("button",{name:/^Vaatwasser, 1 open/});
  assert.ok(await projectedDishwasher.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
  await projectedDishwasher.click();
  await a.locator(".roomWork").getByRole("button",{name:/^Vaatwasser inruimen/}).click();
  await button(a,"Afronden").click();
  const projectedFinish=a.locator('.roomSceneArt .masterFinish [data-kind="vaatwasser"]');
  await projectedFinish.waitFor();
  if (images) {
    await a.screenshot({path:images+"/hogere-camera-keuken-bevestigd-360.png"});
    const art=a.locator(".roomSceneArt");
    assert.deepEqual(await markDetailLandmarks(art,"keuken"),["wallFloor","cabinetEdge","dishwasherFront"]);
    await a.screenshot({path:images+"/hogere-camera-keuken-meetpunten-360.png"});
    await art.locator("[data-projection-debug]").evaluate(grid=>grid.remove());
  }
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await projectedFinish.waitFor({state:"detached"});
  await a.keyboard.press("Escape");
  await storey.selectOption("1");
  assert.equal(await floorRoom("Keuken").count(),0);
  assert.equal(await floorRoom("Hal").count(),0);
  await floorRoom("Slaapkamer").waitFor();
  assert.equal(await plate.locator(".dollhouseCat").count(),0);
  await plate.locator("img").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  if (images) await a.screenshot({path:images+"/hele-verdieping-1-360.png"});
  await storey.selectOption("all");
  await a.locator('[data-cutaway="open"] .dollhouseImage:not(.dollhouseRoomLayer)').evaluate(img=>img.decode());
  const sharedArt=a.locator(".dollhouseSurfaceArt");
  assert.equal(await sharedArt.count(),2);
  const sources=await sharedArt.evaluateAll(async images=>{
    await Promise.all(images.map(img=>img.decode()));
    return images.map(img=>new URL(img.currentSrc).pathname);
  });
  assert.deepEqual(sources,["/scenes/proefwoning-woonkamer-schil-256.webp","/scenes/proefwoning-keuken-schil-256.webp"]);
  const upstairsArt = a.locator('[data-cutaway="open"] .dollhouseRoomLayer');
  assert.equal(await upstairsArt.count(),1);
  assert.match(await upstairsArt.evaluate(async img=>{await img.decode();return img.currentSrc;}),/proefwoning-bovenlaag-(480|880)\.webp$/);
  assert.equal(await button(a,"Sluiten").count(),0);
  if (images) await a.screenshot({path:images+"/casco-open-origineel-360.png"});
  await gridShot(a,'[data-shell="proefwoning"][data-cutaway="open"]',"open-360");
  await a.locator(".dollhouse").getByRole("button",{name:"Woonkamer",exact:true}).click();
  await a.locator(".roomSceneArt .roomCropDetail").evaluate(img=>img.decode());
  if (images) await a.screenshot({path:images+"/casco-woonkamer-origineel-360.png"});
  await gridShot(a,".roomSceneArt","woonkamer-360","woonkamer");
  await a.keyboard.press("Escape");
  const {garden:{House}} = await snapshot(a);
  await apply(a,{Kind:"facade",Target:"home",Version:House.FacadeVersion,Quantity:House.Facade.split(".").slice(0,5).join(".")+".modernpvc"});
  await a.locator('[data-cutaway="open"][data-room-interior="modernpvc"]').waitFor();
  if (images) await a.screenshot({path:images+"/casco-open-modern-360.png"});
  assert.equal(await a.locator(".dollhouse").getByRole("button",{name:"Hal",exact:true}).count(),0);
  const bedroom = a.locator(".dollhouse").getByRole("button",{name:"Slaapkamer",exact:true});
  await bedroom.press("Enter");
  const bedroomDialog = a.getByRole("dialog",{name:"Slaapkamer",exact:true});
  const bedroomCrop = bedroomDialog.locator('.roomSceneArt [data-shared-camera] img');
  assert.match(await bedroomCrop.evaluate(async img=>{await img.decode();return img.currentSrc;}),/proefwoning-slaapkamer-652\.webp$/);
  if (images) await a.screenshot({path:images+"/casco-slaapkamer-360.png"});
  await gridShot(a,".roomSceneArt","slaapkamer-360","slaapkamer");
  await a.keyboard.press("Escape");
  const inside = a.getByRole("dialog",{name:"Binnen in je woning",exact:true});
  // The room list restores focus on the next frame. Let it finish before
  // sending Enter to a different room button.
  const restoredBedroom = inside.locator(".exploreRoomList").getByRole("button",{name:"Slaapkamer",exact:true});
  await restoredBedroom.and(inside.locator(":focus")).waitFor();
  const living = inside.locator(".dollhouse").getByRole("button",{name:"Woonkamer",exact:true});
  assert.ok(await living.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
  await living.press("Enter");
  const livingDialog = a.getByRole("dialog",{name:"Woonkamer",exact:true});
  await livingDialog.locator(".roomSceneArt [data-room-interior='modernpvc']").waitFor();
  const livingCrop = livingDialog.locator('.roomSceneArt [data-shared-camera] img');
  assert.match(await livingCrop.evaluate(async img=>{await img.decode();return img.currentSrc;}),/proefwoning-woonkamer-schil-910\.webp$/);
  await a.locator(".roomWork").getByRole("button",{name:/^Meubels en textiel reinigen/}).click();
  await button(a,"Afronden").click();
  const sofaFinish = a.locator('.masterFinish [data-kind="zitbank"]');
  await sofaFinish.waitFor();
  if (images) await a.screenshot({path:images+"/casco-woonkamer-textiel-bevestigd-360.png"});
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await sofaFinish.waitFor({state:"detached"});
  assert.ok(await a.locator(".roomSceneArt button").count()<=5);
  assert.equal(await a.locator(".roomPlant[data-placed=false] svg").count(),0);
  if (images) await a.screenshot({path:images+"/casco-woonkamer-modern-360.png"});
  assert.equal(await button(a,"Sluiten").count(),0);
  await a.keyboard.press("Escape");
  await a.getByRole("dialog",{name:"Binnen in je woning",exact:true}).waitFor();
  const kitchen = a.locator(".dollhouse").getByRole("button",{name:"Keuken",exact:true});
  await kitchen.click();
  const kitchenCrop = a.locator('.roomSceneArt [data-shared-camera] img');
  assert.match(await kitchenCrop.evaluate(async img=>{await img.decode();return img.currentSrc;}),/proefwoning-keuken-schil-886\.webp$/);
  const masterTurn = a.locator(".roomWork").getByRole("button",{name:/^Vaatwasser inruimen/});
  await masterTurn.waitFor();
  const kitchenRing = a.locator(".roomSceneArt").getByRole("button",{name:/^Vaatwasser, 1 open/});
  assert.ok(await kitchenRing.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
  if (images) await a.screenshot({path:images+"/casco-keuken-modern-360.png"});
  const cameraTargets = a.locator(".roomSceneArt button");
  assert.ok(await cameraTargets.evaluateAll(elements=>{
    const shapes = elements.map(element=>element.getBoundingClientRect());
    return shapes.every((first,index)=>shapes.slice(index+1).every(second=>
      Math.min(first.right,second.right)<=Math.max(first.left,second.left)+1 ||
      Math.min(first.bottom,second.bottom)<=Math.max(first.top,second.top)+1));
  }));
  await a.locator(".roomObjectList summary").click();
  await button(a,"Aanrecht").click();
  await a.locator(".roomWork").getByRole("button",{name:/^Aanrecht en tafel afnemen/}).waitFor();
  await button(a,"Alle kamertaken").click();
  await masterTurn.click();
  await button(a,"Afronden").click();
  const detailFinish = a.locator('.masterFinish [data-kind="vaatwasser"] path').first();
  await detailFinish.waitFor();
  const objectPlane = await detailFinish.getAttribute("d");
  await a.keyboard.press("Escape");
  const houseFinish = a.locator('.dollhouse .masterFinish [data-kind="vaatwasser"] path').first();
  assert.equal(await houseFinish.getAttribute("d"),objectPlane);
  await kitchen.click();
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await detailFinish.waitFor({state:"detached"});
  await a.keyboard.press("Escape");
  await houseFinish.waitFor({state:"detached"});
  await kitchen.click();
  await a.locator(".roomWork").getByRole("button",{name:/^Aanrecht en tafel afnemen/}).click();
  await offline.setOffline(true);
  await button(a,"Afronden").click();
  await a.locator(".roomWork").getByText("Wacht op synchronisatie",{exact:true}).waitFor();
  const surface = a.locator('.masterFinish [data-kind="aanrecht"] path').first();
  assert.equal(await surface.count(),0);
  await offline.setOffline(false);
  await surface.waitFor();
  if (images) await a.screenshot({path:images+"/casco-keuken-werkblad-bevestigd-360.png"});
  assert.equal(await a.locator(".roomWorkStatus").innerText(),"");
  const surfacePlane = await surface.getAttribute("d");
  await a.keyboard.press("Escape");
  const houseSurface = a.locator('.dollhouse .masterFinish [data-kind="aanrecht"] path').first();
  assert.equal(await houseSurface.getAttribute("d"),surfacePlane);
  await kitchen.click();
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await surface.waitFor({state:"detached"});
  await a.keyboard.press("Escape");
  await houseSurface.waitFor({state:"detached"});

  await button(a,"Terug naar buiten").click();
  await button(a,"Bekijk binnen").waitFor();
  await a.setViewportSize({width:400,height:850});
  await button(a,"Bekijk binnen").click();
  await a.locator('[data-cutaway="open"] .dollhouseImage:not(.dollhouseRoomLayer)').evaluate(img=>img.decode());
  assert.ok(await a.getByRole("dialog").locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
  if (images) await a.screenshot({path:images+"/casco-open-modern-400.png"});
  await kitchen.click();
  await kitchenCrop.evaluate(img=>img.decode());
  if (images) await a.screenshot({path:images+"/casco-keuken-modern-400.png"});
  await gridShot(a,".roomSceneArt","keuken-400","keuken");
  await a.keyboard.press("Escape");
  await a.setViewportSize({width:900,height:850});
  if (images) await a.screenshot({path:images+"/casco-open-modern-900.png"});
  await kitchen.click();
  await a.locator('.roomSceneArt [data-shared-camera] img').evaluate(img=>img.decode());
  if (images) await a.screenshot({path:images+"/casco-keuken-modern-900.png"});
  await a.keyboard.press("Escape");
  await a.setViewportSize({width:400,height:850});
  await a.emulateMedia({colorScheme:"dark"});
  const panel = a.getByRole("dialog").locator(".sheet");
  assert.equal(await panel.evaluate(element=>getComputedStyle(element).backgroundColor),"rgb(25, 34, 41)");
  assert.equal(await a.locator(".storeyPicker").evaluate(el=>getComputedStyle(el).color),"rgb(244, 238, 228)");
  assert.equal(await a.locator(".dollhouse").evaluate(el=>el.getAnimations({subtree:true}).length),0);
  if (images) await a.screenshot({path:images+"/casco-open-donker-400.png"});
  await a.keyboard.press("Escape");
  await button(a,"Sluiten").click();
  await a.getByRole("button",{name:/^Onze vensterbank/}).click();
  await button(a,"Tuincentrum").click();
  assert.equal(await button(a,"Sluiten").count(),0);
  await a.getByRole("button",{name:/Keramieken pot/}).click();
  const beforePreview = (await snapshot(a)).garden;
  await button(a,"Bekijk in Woonkamer").click();
  const livingPreview = a.getByRole("img",{name:"Voorvertoning in Woonkamer",exact:true});
  await livingPreview.locator("[data-shared-camera] img").evaluate(img=>img.decode());
  await a.getByLabel("Ruimte voor de voorvertoning").selectOption("legacy-keuken");
  const kitchenPreview = a.getByRole("img",{name:"Voorvertoning in Keuken",exact:true});
  await kitchenPreview.locator("[data-shared-camera] img").evaluate(img=>img.decode());
  await kitchenPreview.locator('[data-decor-sprite="blue"]').evaluate(img=>img.decode());
  const afterPreview = (await snapshot(a)).garden;
  assert.deepEqual(afterPreview.House,beforePreview.House);
  assert.deepEqual(afterPreview.Shop,beforePreview.Shop);
  await kitchenPreview.scrollIntoViewIfNeeded();
  if (images) await a.screenshot({path:images+"/casco-winkel-keuken-400.png"});
  await a.getByRole("button",{name:/Kleipot/}).click();
  await a.getByRole("button",{name:/^Bevestig ·/}).click();
  await a.getByText("Deze decoratie staat in je verzameling.",{exact:true}).waitFor();
  const newPot = (await snapshot(a)).garden.Shop.Owned.find(item=>item.Item==="clay");
  assert.ok(newPot);
  await a.keyboard.press("Escape");
  await a.getByRole("dialog",{name:"Onze vensterbank",exact:true}).waitFor();
  await button(a,"Sluiten").click();
  await showRoom(a,"keuken");
  await button(a,"Plantplek").click();
  const darkMenu = a.locator(".roomPlantMenu");
  assert.equal(await darkMenu.evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(35, 47, 56)");
  assert.equal(await darkMenu.locator("select").evaluate(el=>getComputedStyle(el).backgroundColor),"rgb(25, 34, 41)");
  await a.getByLabel("Voorwerp kiezen").selectOption(newPot.ID);
  await button(a,"Plaats in deze kamer").click();
  await a.locator('.roomSceneArt [data-decor-sprite="clay"]').evaluate(img=>img.decode());
  assert.equal((await snapshot(a)).garden.House.Objects.find(item=>item.ID===newPot.ID).Slot,"v:legacy-keuken");
  if (images) await a.screenshot({path:images+"/casco-echte-kleipot-400.png"});
  await button(a,"Verplaatsing ongedaan maken").click();
  await a.locator('.roomSceneArt [data-decor-sprite="clay"]').waitFor({state:"detached"});
  const unavailable = route=>route.fulfill({status:503});
  const failedLevel = await visit("Bo",400,false,{serviceWorkers:"block",deviceScaleFactor:1});
  await failedLevel.context.route("**/scenes/laag-detail-woonkamer-*.webp",unavailable);
  await failedLevel.context.route("**/scenes/laag-boven-840.webp",unavailable);
  await button(failedLevel.page,"Verken je huis").click();
  await button(failedLevel.page,"Bekijk binnen").click();
  await failedLevel.page.locator(".storeyPlate").getByRole("button",{name:"Woonkamer",exact:true}).click();
  await failedLevel.page.locator('.roomSceneArt img[src*="proefwoning-woonkamer-schil-480"]').evaluate(img=>img.decode());
  await button(failedLevel.page,"Terug naar de woning").click();
  const shownStorey=failedLevel.page.getByRole("combobox",{name:"Zichtbare woonlaag"});
  await shownStorey.selectOption("1");
  await failedLevel.page.locator(".dollhouseImage:not(.dollhouseRoomLayer)").waitFor();
  assert.equal(await shownStorey.inputValue(),"all");
  await failedLevel.page.locator(".exploreRoomList").getByRole("button",{name:"Slaapkamer",exact:true}).waitFor();
  await failedLevel.context.close();

  for (const size of [880,480]) {
    const detailFailure = await visit("Bo",400,false,{serviceWorkers:"block",deviceScaleFactor:1});
    await detailFailure.context.route("**/scenes/proefwoning-woonkamer-*.webp",unavailable);
    if (size===480) await detailFailure.context.route("**/scenes/proefwoning-open-880.webp",unavailable);
    await button(detailFailure.page,"Verken je huis").click();
    await button(detailFailure.page,"Bekijk binnen").click();
    await detailFailure.page.getByRole("combobox",{name:"Zichtbare woonlaag"}).selectOption("all");
    await detailFailure.page.locator('.dollhouse').getByRole("button",{name:"Woonkamer",exact:true}).click();
    const fallbackCrop = detailFailure.page.locator(`.roomSceneArt [data-shared-camera] img[src$="proefwoning-open-${size}.webp"]`);
    await fallbackCrop.evaluate(img=>img.decode());
    await detailFailure.context.close();
  }
  await button(a,"Terug naar de woning").click();
  if (await button(a,"Terug naar buiten").count()) await button(a,"Terug naar buiten").click();
  await button(a,"Sluiten").click();
  await button(a,"Beheer, Ada").click();
  await button(a,"Woning indelen").click();
  await a.getByText("Meer kamertypes",{exact:true}).click();
  await a.getByLabel("Aantal hal",{exact:true}).selectOption("1");
  await button(a,"Woning opslaan").click();
  await a.locator('form[data-layout-revision="3"]').waitFor();
  await a.getByText("Namen, woonlagen en volgorde",{exact:true}).click();
  await a.getByText("Hal",{exact:true}).click();
  await a.getByRole("combobox",{name:"Woonlaag",exact:true}).selectOption("1");
  await button(a,"Bewaar kamer").click();
  await a.locator('form[data-layout-revision="4"]').waitFor();
  const landing = (await snapshot(a)).physicalRooms.find(room=>room.kind==="hal");
  assert.equal(landing.level,1);
  await button(a,"Sluiten").click();
  await button(a,"Verken je huis").click();
  await button(a,"Bekijk binnen").click();
  await storey.selectOption("1");
  await floorRoom(landing.name).waitFor();
  await a.locator(`[data-visible-level="1"] img[data-art-room="${landing.id}"]`).evaluate(img=>img.decode());
  if (images) await a.screenshot({path:images+"/hele-verdieping-hal-400.png"});
  await storey.selectOption("all");
  const landingLayer = a.locator(`.dollhouseRoomLayer[data-art-room="${landing.id}"]`);
  await landingLayer.evaluate(img=>img.decode());
  assert.equal(await a.locator(".dollhouseRoomLayer").count(),2);
  if (images) await a.screenshot({path:images+"/casco-bovenlaag-actief-400.png"});
  await a.locator(".dollhouse").getByRole("button",{name:landing.name,exact:true}).click();
  const landingCrop = a.locator(".roomSceneArt .roomCropDetail");
  assert.match(await landingCrop.evaluate(async img=>{await img.decode();return img.currentSrc;}),/proefwoning-hal-652\.webp$/);
  if (images) await a.screenshot({path:images+"/casco-hal-400.png"});
  await gridShot(a,".roomSceneArt","hal-400","hal");
  await button(failing.page,"Terug naar de woning").click();
  await button(failing.page,"Sluiten").click();
  await failing.page.reload();
  await button(failing.page,"Verken je huis").click();
  await failing.page.locator(".roomFacade").waitFor();
  await failing.page.locator(".exploreRoomList").getByRole("button",{name:"Woonkamer",exact:true}).click();
  await failing.page.getByRole("dialog",{name:"Woonkamer",exact:true}).waitFor();
  await failing.page.getByText("Geen open taken in deze ruimte.",{exact:true}).or(failing.page.locator(".roomWork summary")).first().waitFor();
  // Enable the reference only after the four painted rooms exist on the
  // right storeys. The previous modern skin still exercises the legacy plates.
  await button(a,"Terug naar de woning").click();
  const selectedHouse=(await snapshot(a)).garden.House;
  await apply(a,{Kind:"facade",Target:"home",Version:selectedHouse.FacadeVersion,
    Quantity:selectedHouse.Facade.split(".").slice(0,5).join(".")+".basis"});
  await a.clock.setFixedTime(new Date("2027-01-01T12:00:00Z"));
  await a.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  const reference = (page, view)=>page.locator(`[data-reference-view="compact-bron-${view}"]`);
  const snapReference = async (page, view, label) => {
    const image=reference(page,view).locator("img");
    await image.evaluate(img=>img.decode());
    if (images) await page.screenshot({path:images+`/bron-${label}.png`});
  };
  await reference(a,"open").waitFor();
  for (const width of [360,375,400,430,900]) {
    await a.setViewportSize({width,height:850});
    await snapReference(a,"open",`huis-${width}`);
  }
  await a.setViewportSize({width:400,height:850});
  await button(a,"Terug naar buiten").click();
  for (const width of [360,375,400,430,900]) {
    await a.setViewportSize({width,height:850});
    await snapReference(a,"closed",`buiten-${width}`);
  }
  await a.setViewportSize({width:400,height:850});
  await button(a,"Bekijk binnen").click();
  await storey.selectOption("0");
  await snapReference(a,"lower","beneden-400");
  const referenceKitchen=reference(a,"lower").getByRole("button",{name:"Keuken",exact:true});
  assert.ok(await referenceKitchen.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
  await referenceKitchen.focus();
  await referenceKitchen.press("Enter");
  const kitchenAsset=a.locator(".roomCropDetail");
  assert.match(await kitchenAsset.evaluate(async img=>{await img.decode();return img.currentSrc;}),/compact-bron-keuken/);
  assert.ok(await a.locator(".roomSceneArt button").count()<=5);
  if (images) {
    for (const width of [360,375,400,430,900]) {
      await a.setViewportSize({width,height:850});
      await a.screenshot({path:images+`/bron-keuken-${width}.png`});
    }
    await a.setViewportSize({width:400,height:850});
  }
  const dishwasherRing=a.locator(".roomSceneArt").getByRole("button",{name:/^Vaatwasser,/});
  assert.ok(await dishwasherRing.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
  await dishwasherRing.click();
  await a.locator(".roomWork").getByRole("button",{name:/^Vaatwasser inruimen/}).first().click();
  await button(a,"Afronden").click();
  await a.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await a.keyboard.press("Escape");
  await storey.selectOption("1");
  await snapReference(a,"upper","boven-400");
  await reference(a,"upper").getByRole("button",{name:"Slaapkamer",exact:true}).click();
  assert.match(await a.locator(".roomCropDetail").evaluate(async img=>{await img.decode();return img.currentSrc;}),/compact-bron-slaapkamer/);
  if (images) await a.screenshot({path:images+"/bron-slaapkamer-400.png"});
  await button(a,"Terug naar de woning").click();
  await button(a,"Terug naar buiten").click();
  await button(a,"Sluiten").click();
  const thumbnail=a.locator(".hero [data-reference-miniature] image");
  assert.match(await thumbnail.evaluate(async el=>{
    const image=new Image();
    image.src=el.getAttribute("href");
    await image.decode();
    return new URL(image.src).pathname;
  }),/compact-bron-mini-280\.webp$/);
  if (images) await a.screenshot({path:images+"/bron-vandaag-400.png"});
  await a.locator(".heroHouseKey").press("Enter");
  await reference(a,"closed").waitFor();
  await button(a,"Sluiten").click();
  await a.waitForFunction(()=>document.activeElement?.classList.contains("heroHouseKey"));

  const fault=await visit("Bo",400,false,{serviceWorkers:"block"});
  let rejected=0;
  let seeLower, releaseLower;
  const firstLower=new Promise(resolve=>{seeLower=resolve;});
  const releaseFirst=new Promise(resolve=>{releaseLower=resolve;});
  await fault.context.route("**/scenes/compact-bron-lower-*.webp",async route=>{
    rejected++;
    if (rejected===1) {
      seeLower();
      await releaseFirst;
    }
    await route.fulfill({status:503}).catch(error=>{
      if (!/cancel|handled|closed/i.test(String(error))) throw error;
    });
  });
  await button(fault.page,"Verken je huis").click();
  await button(fault.page,"Bekijk binnen").click();
  const selector=fault.page.getByRole("combobox",{name:"Zichtbare woonlaag"});
  try {
    await reference(fault.page,"lower").waitFor();
    await firstLower;
    await selector.selectOption("1");
    await snapReference(fault.page,"upper","boven-tijdens-503-400");
  } finally {
    releaseLower();
  }
  await reference(fault.page,"upper").getByRole("button",{name:"Slaapkamer",exact:true}).waitFor();
  await selector.selectOption("0");
  await fault.page.locator(".storeyPlate").getByRole("button",{name:"Keuken",exact:true}).waitFor();
  assert.ok(rejected>=1);
  await fault.page.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true}).click();
  await fault.page.locator(".roomWork").getByRole("button",{name:/^Vaatwasser inruimen/}).waitFor();
  await button(fault.page,"Terug naar de woning").click();
  await selector.selectOption("1");
  await snapReference(fault.page,"upper","boven-na-503-400");
  await selector.selectOption("all");
  await reference(fault.page,"open").waitFor();
  await fault.context.close();
  console.log("OK bronhuis, vijf breedtes, Vandaag, echte taak en undo, defecte woonlaag geïsoleerd");
  console.log("OK twee kamers, echte offline taak, eenmaal groei, plantplaatsing/undo, SSE en koude asset-terugval");
} finally {
  await browser.close();
}

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";
import { addGeometryGrid, markDetailLandmarks, verifyCamera } from "./diorama-projectie.mjs";

const origin = process.env.ST_ORIGIN;
verifyCamera();
assert.equal(origin, "http://127.0.0.1:18080");
assert.match(process.env.ST_DB, /\/tmp\.[A-Za-z0-9]+\/live\.db$/);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const button = (page, name) => page.getByRole("button", { name, exact: true });
const snapshot = async page => await (await page.request.get(origin + "/api/v1/snapshot")).json();
const start = page => page.locator("article").filter({hasText:"Vaatwasser uitruimen"}).first();
const refresh = async (page, predicate) => {
  for (let i=0; i<40; i++) {
    const state = await snapshot(page);
    if (predicate(state)) return state;
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.fail("De server heeft de verwachte toestand niet bevestigd");
};

try {
  const residents = [];
  for (const [name, width] of [["Ada",360],["Bo",400]]) {
    const page = await browser.newPage({ viewport:{width,height:850}, deviceScaleFactor:2, reducedMotion:"reduce", timezoneId:"UTC" });
    await page.goto(origin);
    await signInFixture(page,name);
    await button(page,"Kamertaken").waitFor();
    residents.push(page);
  }
  const [a,b] = residents;
  await a.context().setOffline(true);
  await start(a).locator("button.check").click();
  await a.getByText(/Lokaal opgeslagen.*1 wachtend/).waitFor();
  await button(b,"Beheer, Bo").click();
  await button(b,"Woning indelen").click();
  await b.getByLabel("Woningtype",{exact:true}).selectOption("hoekwoning");
  await b.getByLabel("Aantal woonlagen",{exact:true}).selectOption("3");
  await b.getByLabel("Aantal keuken",{exact:true}).selectOption("0");
  await b.getByLabel("Aantal slaapkamer",{exact:true}).selectOption("2");
  await b.getByText("Meer kamertypes",{exact:true}).click();
  await b.getByLabel("Aantal hal",{exact:true}).selectOption("1");
  await b.getByLabel("Aantal werkplek",{exact:true}).selectOption("1");
  await b.getByLabel("Aantal wasruimte",{exact:true}).selectOption("1");
  await b.getByLabel("Aantal toilet",{exact:true}).selectOption("1");
  for (const name of ["garage","berging","schuur","kelder"]) {
    await b.getByLabel("Aantal "+name,{exact:true}).selectOption("1");
  }
  await b.getByRole("checkbox",{name:/Archiveer Keuken/}).check();
  await button(b,"Woning opslaan").click();
  const updated = await refresh(b,s => s.layout.revision === 2);
  const bedrooms = updated.physicalRooms.filter(o => o.kind === "slaapkamer");
  assert.equal(new Set(bedrooms.map(o=>o.id)).size,2);
  assert.equal(updated.layout.levels,3);
  assert.equal(updated.layout.dwelling,"hoekwoning");
  assert.equal(updated.physicalRooms.some(o=>o.id==="legacy-keuken"),false);
  const originalBedroom = bedrooms.find(room=>room.name==="Slaapkamer 2");
  assert.ok(updated.physicalRooms.some(room=>room.kind==="hal"));
  await b.getByText("Namen, woonlagen en volgorde",{exact:true}).click();
  await b.getByText("Slaapkamer 2",{exact:true}).click();
  await b.getByRole("textbox",{name:"Kamernaam"}).fill("Logeerkamer boven");
  await b.getByRole("combobox",{name:"Woonlaag",exact:true}).selectOption("2");
  await b.getByRole("spinbutton",{name:"Positie op de woonlaag"}).fill("2");
  await button(b,"Bewaar kamer").click();
  const renamed = await refresh(b,s=>s.layout.revision === 3);
  assert.equal(renamed.physicalRooms.find(room=>room.id===originalBedroom.id).name,"Logeerkamer boven");
  assert.equal(renamed.physicalRooms.find(room=>room.id===originalBedroom.id).level,2);
  await button(b,"Bekijk je woning").click();
  const facade = b.locator(".roomFacade");
  await facade.waitFor();
  assert.equal(await facade.getByRole("group").count(),3);
  assert.ok(await facade.locator(".roomFacadeSpare[aria-hidden=true]").count());
  assert.equal(await facade.locator(".roomFacadeSpare[tabindex], button.roomFacadeSpare").count(),0);
  await facade.getByRole("button",{name:"Logeerkamer boven",exact:true}).click();
  assert.equal(await b.getByRole("combobox",{name:"Ruimte"}).inputValue(),originalBedroom.id);
  await button(b,"Sluiten").click();
  await button(b,"Kamertaken").click();
  await b.getByRole("combobox",{name:"Ruimte"}).selectOption("niet-toegewezen");
  await b.locator(".roomWork summary").click();
  await button(b,"Vaatwasser uitruimen").waitFor();
  await a.context().setOffline(false);
  await refresh(b,s => s.tasks.find(t=>t.id==="start")?.status === "done");
  const count = query => execFileSync("python3",["-c",`import sqlite3,sys; print(sqlite3.connect(sys.argv[1]).execute(sys.argv[2]).fetchone()[0])`,process.env.ST_DB,query],{encoding:"utf8"}).trim();
  assert.equal(count("select count(*) from completion where occurrence_id='start'"),"1");
  assert.equal(count("select count(*) from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id='start'"),"1");
  await button(a,"Ongedaan maken").click();
  await refresh(b,s => s.tasks.find(t=>t.id==="start")?.status === "open");
  await button(b,"Sluiten").click();
  await button(b,"Beheer, Bo").click();
  await button(b,"Woning indelen").click();
  await b.getByText("Gearchiveerde ruimtes (1)",{exact:true}).click();
  await button(b,"Herstel Keuken").click();
  await refresh(b,s => s.physicalRooms.some(o=>o.id==="legacy-keuken"));
  await button(b,"Sluiten").click();
  await button(b,"Kamertaken").click();
  const images = process.env.ST_GROWTH_IMAGES;
  if (images) await mkdir(images,{recursive:true});
  for (const [id, art, width] of [
    ["legacy-badkamer","badkamer",360], [originalBedroom.id,"slaapkamer",400],
    [renamed.physicalRooms.find(room=>room.kind==="hal").id,"hal",360],
    [renamed.physicalRooms.find(room=>room.kind==="werkplek").id,"werkplek",400],
    [renamed.physicalRooms.find(room=>room.kind==="wasruimte").id,"wasruimte",360],
    [renamed.physicalRooms.find(room=>room.kind==="toilet").id,"toilet",400],
    ["legacy-balkon","balkon",360], ["legacy-tuin","tuin",400],
  ]) {
    await b.setViewportSize({width,height:850});
    await b.getByRole("combobox",{name:"Ruimte"}).selectOption(id);
    const img = b.locator(".roomSceneArt img");
    await img.waitFor();
    assert.ok(await img.evaluate(el => el.decode().then(()=>el.naturalWidth>0 && el.currentSrc.includes("/"+el.getAttribute("src").split("/").pop().split("-")[0]+"-"))));
    assert.match(await img.getAttribute("src"),new RegExp(art+"-400"));
    assert.ok(await b.locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (images) await b.screenshot({path:images+"/extra-"+art+"-"+width+".png"});
  }
  await button(b,"Sluiten").click();
  for (const [name, art, width] of [
    ["Garage","garage",360], ["Berging","berging",400], ["Schuur","schuur",900], ["Kelder","kelder",1280],
  ]) {
    await b.setViewportSize({width,height:850});
    await button(b,"Verken je huis").click();
    await b.locator(".exploreRoomList").getByRole("button",{name,exact:true}).click();
    const panel = b.getByRole("dialog",{name,exact:true});
    const img = panel.locator(`.roomSceneArt img[src$="${art}-400.webp"]`);
    await img.waitFor();
    assert.ok(await img.evaluate(el => el.decode().then(()=>el.naturalWidth>0)));
    assert.ok(await panel.locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (images) await b.screenshot({path:images+"/werkruimte-"+art+"-"+width+".png"});
    await panel.getByRole("button",{name:"Terug naar de woning",exact:true}).click();
    await button(b,"Sluiten").click();
  }
  await b.setViewportSize({width:400,height:850});
  await button(b,"Beheer, Bo").click();
  await button(b,"Woning indelen").click();
  const revision = Number(await b.locator("form[data-layout-revision]").getAttribute("data-layout-revision"));
  const miniatureRequests = [];
  b.on("request", request=>{
    if (new URL(request.url()).pathname.endsWith("/gezinsrijhuis-mini-280.webp")) miniatureRequests.push(request.url());
  });
  await b.getByLabel("Woningtype",{exact:true}).selectOption("rij-gezin");
  await b.getByText("Uiterlijk van de gevel",{exact:true}).click();
  await b.getByLabel("Gevelstijl",{exact:true}).selectOption("modern");
  await button(b,"Woning opslaan").click();
  const modern = await refresh(b,s => s.layout.revision===revision+1);
  assert.equal(modern.physicalRooms.find(room=>room.id===originalBedroom.id).level,2);
  const landing=modern.physicalRooms.find(room=>room.kind==="hal");
  await b.getByText("Namen, woonlagen en volgorde",{exact:true}).click();
  await b.getByText(landing.name,{exact:true}).click();
  await b.getByRole("combobox",{name:"Woonlaag",exact:true}).selectOption("2");
  await button(b,"Bewaar kamer").click();
  await refresh(b,s=>s.physicalRooms.find(room=>room.id===landing.id).level===2);
  await button(b,"Sluiten").click();
  assert.deepEqual(miniatureRequests,[]);
  // Old turns deliberately keep their snapshots. Create a real new bound turn
  // for the spatial route instead of rewriting the archived fixture.
  const family=await snapshot(b);
  const version=family.templates.find(task=>task.id==="T01").version;
  const act=async data=>{
    const response=await b.request.post(origin+"/api/v1/actions",{
      headers:{"X-CSRF":family.session.CSRF,Origin:origin},
      data:{...data,ID:crypto.randomUUID(),Epoch:family.session.Epoch},
    });
    assert.equal(response.status(),200,JSON.stringify(data));
  };
  await act({Kind:"bindObject",Target:"T01",Version:version,Binding:{roomId:"legacy-keuken",kind:"vaatwasser"}});
  await act({Kind:"extra",Target:"T01",Version:version+1});
  const bedVersion=family.templates.find(task=>task.id==="T37").version;
  await act({Kind:"bindObject",Target:"T37",Version:bedVersion,Binding:{roomId:originalBedroom.id,kind:"bed"}});
  await act({Kind:"extra",Target:"T37",Version:bedVersion+1});
  const bound=await refresh(b,s=>s.tasks.some(task=>task.template==="T01" && task.binding?.kind==="vaatwasser"));
  const paintedTurn=bound.tasks.find(task=>task.template==="T01" && task.binding?.kind==="vaatwasser");
  await b.locator('.hero [data-physical-facade="rij-gezin"]').waitFor({state:"attached"});
  const fromHero = button(b,"Open ons huis");
  await fromHero.press("Enter");
  const outside = b.locator('[data-shell="gezinsrijhuis"][data-cutaway="gesloten"]');
  await outside.locator("img").evaluate(img=>img.decode());
  const mini = b.locator('.hero [data-painted-miniature="gezinsrijhuis"] image');
  await mini.waitFor({state:"attached"});
  assert.equal(await mini.getAttribute("href"),"/scenes/gezinsrijhuis-mini-280.webp");
  assert.ok(await mini.evaluate(async element=>{
    const probe = new Image();
    probe.src = element.getAttribute("href");
    await probe.decode();
    return probe.naturalWidth;
  }));
  assert.ok(miniatureRequests.length>=1);
  if (images) await b.screenshot({path:images+"/drie-woonlagen-buiten-400.png"});
  await button(b,"Sluiten").click();
  assert.equal(await fromHero.evaluate(el=>document.activeElement===el),true);
  if (images) await b.screenshot({path:images+"/geschilderde-gevel-vandaag-400.png"});
  await b.getByRole("button",{name:/^Onze vensterbank/}).click();
  await b.locator('.sillView [data-painted-miniature="gezinsrijhuis"]').waitFor();
  if (images) await b.screenshot({path:images+"/geschilderde-gevel-vensterbank-400.png"});
  await button(b,"Sluiten").click();
  await fromHero.press("Enter");
  await button(b,"Bekijk binnen").click();
  const inside = b.locator('[data-shell="gezinsrijhuis"][data-cutaway="open"][data-cutaway-levels="3"]');
  const storey=b.getByRole("combobox",{name:"Zichtbare woonlaag"});
  assert.equal(await storey.inputValue(),"0");
  const plate=inside.locator(".storeyPlate");
  assert.equal(await plate.getByRole("button",{name:"Logeerkamer boven",exact:true}).count(),0);
  for (const [name,kind,width] of [["Woonkamer","woonkamer",360],["Keuken","keuken",400]]) {
    await b.setViewportSize({width,height:850});
    await plate.locator("img").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    if (images) await b.screenshot({path:images+`/gezinswoning-geschilderde-laag-${width}.png`});
    await plate.getByRole("button",{name,exact:true}).click();
    const detail=b.getByRole("dialog",{name,exact:true});
    const scene=detail.locator(".roomSceneArt");
    const image=scene.locator("[data-detail-projection=true] img");
    assert.match(await image.evaluate(async img=>{await img.decode();return img.currentSrc;}),new RegExp(`/gezin-detail-${kind}-(856|857)\\.webp$`));
    assert.ok(await detail.locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (images) {
      await b.screenshot({path:images+`/gezinswoning-geschilderde-${kind}-${width}.png`});
      await markDetailLandmarks(scene,kind);
      await b.screenshot({path:images+`/gezinswoning-meetpunten-${kind}-${width}.png`});
      await scene.locator("[data-projection-debug]").evaluate(grid=>grid.remove());
    }
    if (kind==="keuken") {
      await scene.getByRole("button",{name:/^Vaatwasser, 1 open/}).click();
      await detail.getByRole("button",{name:/^Vaatwasser uitruimen/}).click();
      await b.context().setOffline(true);
      await button(b,"Afronden").click();
      await detail.getByText("Wacht op synchronisatie",{exact:true}).waitFor();
      const material=scene.locator('.roomMaterial[data-kind="vaatwasser"]');
      assert.equal(await material.count(),0);
      await b.context().setOffline(false);
      await material.waitFor();
      await refresh(a,s=>s.tasks.find(t=>t.id===paintedTurn.id)?.status==="done");
      if (images) await b.screenshot({path:images+"/gezinswoning-geschilderde-keuken-bevestigd-400.png"});
      await detail.locator(".roomCompletion").getByRole("button",{name:"Ongedaan maken",exact:true}).click();
      await material.waitFor({state:"detached"});
      await refresh(a,s=>s.tasks.find(t=>t.id===paintedTurn.id)?.status==="open");
    }
    await button(b,"Terug naar de woning").click();
  }

  for (const level of ["1","2"]) {
    await storey.selectOption(level);
    await inside.locator(`[data-visible-level="${level}"]`).waitFor();
    assert.equal(await plate.getByRole("button",{name:"Keuken",exact:true}).count(),0);
    const bedrooms=plate.getByRole("button",{name:"Logeerkamer boven",exact:true});
    assert.equal(await bedrooms.count(),level==="2"?1:0);
    assert.equal(await plate.getByRole("button",{name:landing.name,exact:true}).count(),level==="2"?1:0);
    await plate.locator("img").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
    if (images) await b.screenshot({path:images+`/gezinsrijhuis-verdieping-${level}-400.png`});
  }
  await b.setViewportSize({width:900,height:850});
  assert.ok(await b.getByRole("dialog").locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
  if (images) await b.screenshot({path:images+"/gezinsrijhuis-verdieping-2-900.png"});
  await b.setViewportSize({width:400,height:850});
  await plate.getByRole("button",{name:"Logeerkamer boven",exact:true}).click();
  const bed= b.locator(".roomSceneArt").getByRole("button",{name:/^Bed, 1 open/});
  assert.ok(await bed.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
  await bed.click();
  await b.locator(".roomWork").getByRole("button",{name:/^Beddengoed verschonen/}).waitFor();
  if(images) await b.screenshot({path:images+"/gezinswoning-bed-400.png"});
  await button(b,"Terug naar de woning").click();
  await storey.selectOption("all");
  const overview=inside.locator(".dollhouseImage:not(.dollhouseRoomLayer)");
  assert.match(await overview.evaluate(async img=>{await img.decode();return img.currentSrc;}),/gezin-open-(480|880)\.webp$/);
  await inside.locator("[data-family-cut-edge]").evaluate(img=>img.decode());
  await inside.locator("img.dollhouseSurfaceArt").evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));
  assert.equal(await inside.locator(".dollhouseSurface[data-art-room]").count(),5);
  assert.ok(await inside.locator("button").count()<=6);
  const upstairs = inside.getByRole("button",{name:"Logeerkamer boven",exact:true});
  await upstairs.focus();
  const upstairsHeight = await upstairs.evaluate(element=>element.offsetHeight);
  assert.ok(upstairsHeight>=44);
  if (images) await b.screenshot({path:images+"/drie-woonlagen-open-400.png"});
  for (const [name,kind] of [["Keuken","keuken"],["Woonkamer","woonkamer"]]) {
    await inside.getByRole("button",{name,exact:true}).click();
    const detail = b.getByRole("dialog",{name,exact:true});
    const image = detail.locator(".roomCropDetail");
    const source = await image.evaluate(async img=>{await img.decode();return img.currentSrc;});
    assert.ok(source.endsWith(`/gezinsrijhuis-${kind}-652.webp`));
    assert.ok(await detail.locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (name==="Keuken") await detail.locator(".roomWork").getByRole("button",{name:/^Vaatwasser uitruimen/}).first().waitFor();
    if (images) {
      await b.screenshot({path:images+`/gezinsrijhuis-${kind}-400.png`});
      const scene=detail.locator(".roomSceneArt");
      await addGeometryGrid(scene,"gezinsrijhuis-"+kind);
      await b.screenshot({path:images+`/gezinsrijhuis-raster-${kind}-400.png`});
      await scene.locator("[data-projection-debug]").evaluate(grid=>grid.remove());
    }
    await button(b,"Terug naar de woning").click();
  }
  await upstairs.press("Enter");
  const upstairsRoom = b.getByRole("dialog",{name:"Logeerkamer boven",exact:true});
  await upstairsRoom.waitFor();
  assert.match(await upstairsRoom.locator(".roomCropDetail").evaluate(async img=>{
    await img.decode();
    return img.currentSrc;
  }),/proefwoning-slaapkamer-652\.webp$/);
  await button(b,"Terug naar de woning").click();
  await b.setViewportSize({width:900,height:850});
  await inside.waitFor();
  assert.ok(await b.getByRole("dialog").locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
  if (images) await b.screenshot({path:images+"/drie-woonlagen-open-900.png"});
  const lights = outside.locator(".dollhouseLights span").first();
  async function expectLight(instant, expected, lit) {
    await b.clock.setFixedTime(new Date(instant));
    await b.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
    // Evening and night already have lit windows. Wait for React to commit the
    // intended light state before inspecting its window layer.
    await b.locator(`[data-shell="gezinsrijhuis"][data-cutaway="gesloten"][data-diorama-light="${expected}"]`).waitFor();
    await lights.waitFor({state:lit ? "visible" : "detached"});
  }
  await b.clock.setFixedTime(new Date("2026-12-30T21:30:00Z"));
  await button(b,"Terug naar buiten").click();
  await expectLight("2026-12-30T21:30:00Z","avond",true);
  await expectLight("2026-12-30T22:30:00Z","nacht",true);
  if (images) await b.screenshot({path:images+"/drie-woonlagen-nacht-900.png"});
  await expectLight("2026-12-30T12:00:00Z","dag",false);
  await expectLight("2026-12-30T23:30:00Z","nacht",true);
  await expectLight("2026-12-30T12:00:00Z","dag",false);
  await expectLight("2026-06-30T21:30:00Z","nacht",true);
  await expectLight("2026-12-30T12:00:00Z","dag",false);
  await button(b,"Sluiten").click();
  await b.setViewportSize({width:360,height:800});
  await button(b,"Beheer, Bo").click();
  await button(b,"Woning indelen").click();
  await b.getByLabel("Woningtype",{exact:true}).selectOption("bungalow");
  await b.getByText("Uiterlijk van de gevel",{exact:true}).click();
  await b.getByLabel("Gevelstijl",{exact:true}).selectOption("landelijk");
  await button(b,"Woning opslaan").click();
  const bungalow = await refresh(b,s => s.layout.dwelling==="bungalow");
  assert.equal(bungalow.layout.levels,1);
  const rooms = modern.physicalRooms.map(room=>room.id);
  assert.deepEqual(bungalow.physicalRooms.map(room=>room.id).sort(),rooms.sort());
  assert.equal(bungalow.physicalRooms.find(room=>room.id===originalBedroom.id).name,"Logeerkamer boven");
  await button(b,"Sluiten").click();
  await fromHero.press("Enter");
  const bungalowScene = b.locator('[data-shell="bungalow"][data-cutaway-levels="1"]');
  await bungalowScene.locator("img").evaluate(img=>img.decode());
  if (images) await b.screenshot({path:images+"/bungalow-buiten-360.png"});
  await button(b,"Bekijk binnen").click();
  await bungalowScene.locator("img").evaluate(img=>img.decode());
  const bungalowTargets = bungalowScene.getByRole("button");
  assert.ok(await bungalowTargets.count()>0);
  assert.ok(await bungalowTargets.count()<=3);
  const firstTarget = bungalowTargets.first();
  const firstRoom = await firstTarget.getAttribute("aria-label");
  await firstTarget.focus();
  assert.ok(await firstTarget.evaluate(element=>element.offsetHeight>=44));
  if (images) await b.screenshot({path:images+"/bungalow-open-360.png"});
  await firstTarget.press("Enter");
  await b.getByRole("dialog",{name:firstRoom,exact:true}).waitFor();
  await button(b,"Terug naar de woning").click();
  await button(b,"Terug naar buiten").click();
  assert.equal(await button(b,"Bekijk getekende doorsnede").count(),0);
  await button(b,"Sluiten").click();
  const originalLayout=(await snapshot(b)).physicalRooms.map(room=>room.id);

  async function configureIllustration(dwelling, levels, addRooms) {
    await button(b,"Beheer, Bo").click();
    await button(b,"Woning indelen").click();
    const revision=(await snapshot(b)).layout.revision;
    await b.getByLabel("Woningtype",{exact:true}).selectOption(dwelling);
    await b.getByLabel("Aantal woonlagen",{exact:true}).selectOption(String(levels));
    if (addRooms) {
      await b.getByText("Meer kamertypes",{exact:true}).click();
      for (const kind of ["kinderkamer","zolder"]) await b.getByLabel("Aantal "+kind,{exact:true}).selectOption("1");
    }
    await button(b,"Woning opslaan").click();
    const saved=await refresh(b,s=>s.layout.revision===revision+1);
    await b.locator(`form[data-layout-revision="${saved.layout.revision}"]`).waitFor();
    return saved;
  }
  async function moveToLevel(room,level) {
    const revision=Number(await b.locator("form[data-layout-revision]").getAttribute("data-layout-revision"));
    const editor=b.getByText("Namen, woonlagen en volgorde",{exact:true});
    if (!await editor.evaluate(el=>el.parentElement.open)) await editor.click();
    const roomDetails=b.getByText(room.name,{exact:true}).locator("..");
    if (!await roomDetails.evaluate(el=>el.open)) await roomDetails.locator("summary").click();
    await roomDetails.getByRole("combobox",{name:"Woonlaag",exact:true}).selectOption(String(level));
    await roomDetails.getByRole("button",{name:"Bewaar kamer"}).click();
    const saved=await refresh(b,s=>s.layout.revision===revision+1 &&
      s.physicalRooms.find(item=>item.id===room.id)?.level===level);
    // The editor remounts at each revision. Wait for React before opening its next details.
    await b.locator(`form[data-layout-revision="${saved.layout.revision}"]`).waitFor();
  }
  const prepared=await configureIllustration("rij-gezin",3,true);
  assert.ok(originalLayout.every(id=>prepared.physicalRooms.some(room=>room.id===id)));
  for (const [kind,level] of [["slaapkamer",1],["kinderkamer",1],["badkamer",1],["zolder",2]]) {
    const room=prepared.physicalRooms.find(room=>room.kind===kind);
    if (room.level!==level) await moveToLevel(room,level);
  }
  await button(b,"Sluiten").click();

  async function showIllustration(id) {
    await button(b,"Verken je huis").click();
    await button(b,"Bekijk getekende doorsnede").press("Enter");
    const drawing=b.locator(`[data-illustration="${id}"]`);
    for (const width of [360,400,900]) {
      await b.setViewportSize({width,height:850});
      await drawing.locator("img").evaluate(img=>img.decode());
      if (images) await b.screenshot({path:images+`/illustratie-${id}-${width}.png`});
    }
    await b.setViewportSize({width:400,height:850});
    const control=b.getByRole("combobox",{name:"Zichtbare woonlaag"});
    await control.selectOption("0");
    await drawing.locator("img").evaluate(img=>img.decode());
    assert.equal(await drawing.getByRole("button",{name:"Slaapkamer",exact:true}).count(),0);
    assert.ok(await b.locator(".exploreRoomList button").count()>4);
    const kitchen=drawing.getByRole("button",{name:"Keuken",exact:true});
    assert.ok(await kitchen.evaluate(el=>el.offsetWidth>=44 && el.offsetHeight>=44));
    await kitchen.press("Enter");
    const detail=b.getByRole("dialog",{name:"Keuken",exact:true});
    const image=detail.locator(".masterImageCrop img");
    assert.ok((await image.evaluate(async img=>{await img.decode();return img.currentSrc;})).includes(id+"-master-"));
    await detail.locator(".roomWork").getByRole("button",{name:/^Vaatwasser/}).first().waitFor();
    if (images) await b.screenshot({path:images+`/illustratie-${id}-keuken-400.png`});
    await button(b,"Terug naar de woning").click();
    assert.equal(await control.inputValue(),"0");
    await button(b,"Terug naar buiten").click();
    await button(b,"Sluiten").click();
  }
  await showIllustration("gezin-bron");
  const rural=await configureIllustration("woonboerderij",2,false);
  assert.ok(originalLayout.every(id=>rural.physicalRooms.some(room=>room.id===id)));
  await button(b,"Sluiten").click();
  await showIllustration("boerderij-bron");

  const fault=await browser.newPage({viewport:{width:400,height:850},reducedMotion:"reduce",serviceWorkers:"block"});
  await fault.route("**/scenes/boerderij-bron-master-*.webp",route=>route.fulfill({status:503}));
  await fault.goto(origin);
  await signInFixture(fault,"Ada");
  await button(fault,"Verken je huis").click();
  await button(fault,"Bekijk getekende doorsnede").click();
  await fault.getByRole("status").filter({hasText:"De illustratie kon niet laden"}).waitFor();
  await fault.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true}).click();
  await fault.getByRole("dialog",{name:"Keuken",exact:true}).locator(".roomWork")
    .getByRole("button",{name:/^Vaatwasser/}).first().waitFor();
  console.log("OK bronillustraties voor gezinswoning en woonboerderij, indeling en taakroute bij 503");
  console.log("OK woningkeuzes, dubbele slaapkamers, offline replay/undo, herstel, werkruimtes en geschilderde cascos met één en drie woonlagen");
} finally {
  await browser.close();
}

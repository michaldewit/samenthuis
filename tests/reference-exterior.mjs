import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";

const origin = process.env.ST_ORIGIN;
const images = process.env.ST_GROWTH_IMAGES;
if (images) await mkdir(images,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
const button = (page,name) => page.getByRole("button",{name,exact:true});
const snapshot = async page => (await page.request.get(origin+"/api/v1/snapshot")).json();
async function visit(blocked=false) {
  const page=await browser.newPage({viewport:{width:360,height:850},serviceWorkers:blocked?"block":"allow",reducedMotion:"reduce"});
  if (blocked) await page.route("**/scenes/rij-gezin-naoorlogs-*.webp",route=>route.fulfill({status:503}));
  await page.goto(origin);
  await signInFixture(page,"Ada");
  return page;
}
async function shot(page,name) {
  if (images) await page.screenshot({path:images+"/"+name+".png"});
}
async function settings(page) {
  await button(page,"Beheer, Ada").click();
  await button(page,"Woning indelen").click();
  await page.getByText("Uiterlijk van de gevel",{exact:true}).click();
}
async function save(page,dwelling,skin) {
  const revision=(await snapshot(page)).layout.revision;
  await page.getByLabel("Woningtype",{exact:true}).selectOption(dwelling);
  await page.getByLabel("Gevelstijl",{exact:true}).selectOption(skin);
  await button(page,"Woning opslaan").click();
  await page.locator(`form[data-layout-revision="${revision+1}"]`).waitFor();
}
try {
  const a=await visit();
  const initial=await snapshot(a);
  await settings(a);
  await save(a,"rij-gezin","jaren30");
  await a.getByText("Uiterlijk van de gevel",{exact:true}).click();
  await a.getByLabel("Woningtype",{exact:true}).waitFor();
  const skin = a.getByLabel("Gevelstijl",{exact:true});
  await skin.waitFor();
  assert.equal(await skin.inputValue(),"jaren30");
  assert.ok((await skin.locator("option").allTextContents()).includes("Naoorlogs"));
  await a.getByLabel("Woningtype",{exact:true}).scrollIntoViewIfNeeded();
  await shot(a,"gevel-woningtype-360");
  await skin.scrollIntoViewIfNeeded();
  await shot(a,"gevel-instellingen-360");
  await button(a,"Sluiten").click();
  const hero = skin=>a.locator(`.hero [data-reference-exterior="rij-gezin-${skin}"]`);
  await hero("jaren30").waitFor();
  await shot(a,"gevel-vandaag-jaren30-360");
  await button(a,"Open ons huis").press("Enter");
  await a.locator('.referenceExterior img').evaluate(img=>img.decode());
  await shot(a,"gevel-jaren30-360");
  await button(a,"Bekijk binnen").click();
  await a.getByRole("group",{name:"Begane grond",exact:true}).waitFor();
  await a.getByRole("heading",{name:"Schematische indeling",exact:true}).waitFor();
  assert.equal(await a.locator(".roomFacade").count(),0);
  await shot(a,"gevel-kamers-360");
  await a.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true}).click();
  await a.getByRole("dialog",{name:"Keuken",exact:true}).waitFor();
  await button(a,"Terug naar de woning").click();
  await button(a,"Terug naar buiten").click();
  await button(a,"Sluiten").click();

  // Bind a real new turn through the authoritative action route, then open its shared detail from the room.
  const config=await snapshot(a);
  const template=config.templates.find(task=>task.id==="T01");
  for (const fields of [
    {Kind:"bindObject",Target:"T01",Version:template.version,Binding:{roomId:"legacy-keuken",kind:"vaatwasser"}},
    {Kind:"extra",Target:"T01",Version:template.version+1},
  ]) {
    const response=await a.request.post(origin+"/api/v1/actions",{
      headers:{Origin:origin,"X-CSRF":config.session.CSRF},
      data:{ID:crypto.randomUUID(),Epoch:config.session.Epoch,...fields},
    });
    assert.equal(response.status(),200);
  }
  await a.reload();
  await settings(a);
  await save(a,"rij-gezin","naoorlogs");
  await button(a,"Sluiten").click();
  await hero("naoorlogs").waitFor();
  await a.setViewportSize({width:400,height:850});
  await shot(a,"gevel-vandaag-naoorlogs-400");
  await button(a,"Open ons huis").press("Enter");
  await a.locator('.referenceExterior img').evaluate(img=>img.decode());
  await shot(a,"gevel-naoorlogs-400");
  await a.setViewportSize({width:900,height:850});
  await shot(a,"gevel-naoorlogs-900");
  await a.setViewportSize({width:400,height:850});
  await button(a,"Bekijk binnen").click();
  await a.getByRole("heading",{name:"Schematische indeling",exact:true}).waitFor();
  await shot(a,"gevel-kamers-400");
  await a.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true}).click();
  const panel=a.getByRole("dialog",{name:"Keuken",exact:true});
  await panel.locator(".roomScene").getByRole("button",{name:/^Vaatwasser(?:,| ·)/}).click();
  await panel.locator(".roomWork").getByRole("button",{name:/Vaatwasser uitruimen/}).click();
  await button(a,"Afronden").waitFor();
  const changed=await snapshot(a);
  assert.deepEqual(changed.physicalRooms,initial.physicalRooms);
  assert.deepEqual(changed.garden.House.Objects,initial.garden.House.Objects);
  assert.equal(changed.layout.skins["rij-gezin"],"naoorlogs");
  await a.reload();
  await hero("naoorlogs").waitFor();

  const fallback=await visit(true);
  await fallback.locator('.hero [data-physical-facade="rij-gezin"]:not(:has(image))').waitFor();
  await fallback.locator(".streetHouseTap").click();
  await fallback.getByRole("group",{name:"Begane grond",exact:true}).waitFor();
  await fallback.getByRole("heading",{name:"Schematische indeling",exact:true}).waitFor();
  assert.equal(await fallback.locator(".roomFacade").count(),0);
  await fallback.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true}).click();
  await fallback.getByRole("dialog",{name:"Keuken",exact:true}).waitFor();
  await settings(a);
  await save(a,"rij-compact","jaren30");
  await button(a,"Sluiten").click();
  assert.equal((await snapshot(a)).layout.dwelling,"rij-compact");
  await a.locator('.hero [data-painted-miniature="proefwoning"], .hero [data-physical-facade="rij-compact"]').waitFor({state:"attached"});
  await button(a,"Verken je huis").click();
  await a.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true}).click();
  await a.getByRole("dialog",{name:"Keuken",exact:true}).waitFor();
  console.log("OK echte instellingen, beide gevels, taakterugval, herladen, oude variant en ontbrekend beeld");
} finally { await browser.close(); }

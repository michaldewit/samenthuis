import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";

const origin = process.env.ST_ORIGIN;
assert.equal(origin,"http://127.0.0.1:18080");
const images = process.env.ST_GROWTH_IMAGES;
if (images) await mkdir(images,{recursive:true});
const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
const button = (page,name)=>page.getByRole("button",{name,exact:true});
try {
  const page=await browser.newPage({viewport:{width:360,height:850},reducedMotion:"reduce"});
  const artRequests = [];
  page.on("request", request=>{ if (new URL(request.url()).pathname.startsWith("/scenes/")) artRequests.push(request.url()); });
  await page.goto(origin);
  await signInFixture(page,"Ada");
  await button(page,"Beheer, Ada").click();
  await button(page,"Woning indelen").click();
  const choose = async ({width,dwelling,style,levels,columns,shape}) => {
    await page.setViewportSize({width,height:850});
    await page.getByLabel("Woningtype",{exact:true}).selectOption(dwelling);
    await page.getByLabel("Aantal woonlagen",{exact:true}).selectOption(String(levels));
    await page.getByText("Uiterlijk van de gevel",{exact:true}).click();
    await page.getByLabel("Gevelstijl",{exact:true}).selectOption(style);
    const revision=Number(await page.locator("form[data-layout-revision]").getAttribute("data-layout-revision"));
    const reply=page.waitForResponse(r=>r.url().endsWith("/api/v1/actions")&&r.request().method()==="POST");
    await button(page,"Woning opslaan").click();
    assert.equal((await reply).status(),200);
    await page.locator(`form[data-layout-revision="${revision+1}"]`).waitFor();
    const miniature = page.locator(`.hero [data-physical-facade="${dwelling}"][data-physical-style="${style}"]`);
    await miniature.waitFor({state:"attached"});
    assert.equal(await miniature.locator("[data-miniature-floor]").count(),levels);
    if (revision===1) assert.deepEqual(artRequests,[]);
    await button(page,"Bekijk je woning").click();
    const facade=page.locator(".roomFacade");
    await facade.waitFor();
    assert.equal(await facade.getAttribute("data-shape"),shape);
    assert.equal(await facade.getAttribute("data-style"),style);
    assert.equal(await facade.locator(".roomFacadeFloor").count(), levels);
    assert.equal(await facade.locator(".roomFacadeFloor").first().locator(":scope > button, :scope > span").count(),columns);
    assert.equal(await facade.locator(".roomFacadeSpare[tabindex], button.roomFacadeSpare").count(),0);
    await page.locator(".roomFacadeRoof").evaluate(async roof=>{
      const img = new Image();
      const image = getComputedStyle(roof).backgroundImage;
      img.src=image.slice(5,-2);
      await img.decode();
    });
    assert.ok(await page.locator(".sheetBody").evaluate(el=>el.scrollWidth<=el.clientWidth));
    if (images) await page.screenshot({path:images+"/gevel-"+dwelling+"-"+width+".png"});
    await button(page,"Terug").click();
  };
  for (const [width,dwelling,style,levels,columns,shape] of [
    [360,"studio","scandi",1,2,"segment"],
    [400,"appartement-klein","modern",2,2,"segment"],
    [900,"appartement-gezin","trap",2,3,"segment"],
    [360,"bungalow","landelijk",1,3,"laag"],
    [400,"rij-compact","jaren30",2,2,"rij"],
    [1280,"rij-gezin","trap",3,3,"rij"],
    [400,"hoekwoning","klok",3,3,"hoek"],
    [360,"twee-onder-een-kap","landelijk",2,3,"dubbel"],
    [900,"vrijstaand","scandi",3,3,"vrij"],
    [400,"woonboerderij","landelijk",2,3,"lang"],
  ]) await choose({width,dwelling,style,levels,columns,shape});
  await page.getByLabel("Woningtype",{exact:true}).selectOption("studio");
  await page.getByText("Uiterlijk van de gevel",{exact:true}).click();
  assert.equal(await page.getByLabel("Gevelstijl",{exact:true}).inputValue(),"scandi");
  await page.keyboard.press("Escape");
  await page.getByRole("button",{name:/^Onze vensterbank/}).click();
  await page.locator('.sillView [data-physical-facade="woonboerderij"]').waitFor({state:"attached"});
  if (images) {
    await page.screenshot({path:images+"/gevel-vensterbank.png"});
    await page.keyboard.press("Escape");
    await page.screenshot({path:images+"/gevel-vandaag.png"});
  }
  console.log("OK tien woningtypen, gevel en miniatuur, vensterbank, echte woonlagen en koude route");
} finally {
  await browser.close();
}

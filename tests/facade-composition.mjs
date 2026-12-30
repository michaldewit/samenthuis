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
  await choose({width:360,dwelling:"studio",style:"scandi",levels:1,columns:2,shape:"segment"});
  await choose({width:400,dwelling:"hoekwoning",style:"klok",levels:3,columns:3,shape:"hoek"});
  await page.getByLabel("Woningtype",{exact:true}).selectOption("studio");
  await page.getByText("Uiterlijk van de gevel",{exact:true}).click();
  assert.equal(await page.getByLabel("Gevelstijl",{exact:true}).inputValue(),"scandi");
  console.log("OK geveltypen 360/400 px, stijlen per woning, echte woonlagen en neutrale inactieve gevelvakken");
} finally {
  await browser.close();
}

import assert from "node:assert/strict";
import {mkdir} from "node:fs/promises";
import {chromium} from "../web/node_modules/playwright/index.mjs";

const url=process.env.ST_ORIGIN;
assert.equal(url,"http://127.0.0.1:18080");
const dir=process.env.ST_GROWTH_IMAGES;
if(dir) await mkdir(dir,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
const button=(page,name)=>page.getByRole("button",{name,exact:true});
async function resident(name){
  const page=await browser.newPage({serviceWorkers:"block",viewport:{width:360,height:850},locale:"nl-NL",timezoneId:"Europe/Amsterdam",reducedMotion:"reduce"});
  page.setDefaultTimeout(20000);
  page.on("pageerror",e=>{throw e});

  await page.goto(url,{waitUntil:"networkidle"});
  await page.getByLabel("Naam",{exact:true}).fill(name);
  await page.getByLabel("Wachtwoord").fill("synthetisch-"+name+"!");
  await button(page,"Aanmelden").click();
  await page.getByLabel("Beheer, "+name).waitFor();
  await page.waitForFunction(()=>!!localStorage.getItem("active"));
  await page.locator('.hero .street[data-facade="gracht"]').waitFor();
  return page;
}
async function edit(page){
  await page.getByRole("button",{name:/^Onze vensterbank/}).click();
  await button(page,"Ons huis").click();
  await button(page,"Uiterlijk").focus();
  await page.keyboard.press("Enter");
  await page.locator(".facadePreview").waitFor();
}
try{
  const a=await resident("Ada"), b=await resident("Bo");
  const shot=async name=>{
    assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
      [...document.querySelectorAll("dialog[open] .sheetBody")].every(n=>n.scrollWidth<=n.clientWidth)));
    if(dir) await a.screenshot({path:dir+"/huis-"+name+".png"});
  };
  await shot("start");
  await edit(b);
  await b.getByRole("combobox",{name:"Huis",exact:true}).selectOption("land");
  for(const [shape,width] of [["gracht",360],["dertig",400],["rij",900],["land",1280]]){
    await a.setViewportSize({width,height:850});
    await edit(a);
    await a.getByRole("combobox",{name:"Huis",exact:true}).selectOption(shape);
    await a.getByLabel("Bloembakken").selectOption("bloei");
    await a.getByLabel("Voordeur").selectOption("rood");
    await a.getByLabel("Gordijnen").selectOption("linnen");
    await shot(shape);
    if(shape==="rij") await a.context().setOffline(true);
    await button(a,"Gevel opslaan").click();
    if(shape==="rij"){
      await button(a,"Wacht op synchronisatie").waitFor();
      assert.equal(await b.locator(".hero .street").getAttribute("data-facade"),"dertig");
      await a.context().setOffline(false);
    }
    await button(a,"Huidige gevel").waitFor();
    if(shape==="gracht"){
      await b.getByText(/Gevel gewijzigd/).waitFor();
      await b.keyboard.press("Escape");
    }
    await b.locator('.hero .street[data-facade="'+shape+'"]').waitFor();
    await a.keyboard.press("Escape");
    await a.reload();
    await a.locator('.hero .street[data-facade="'+shape+'"]').waitFor();
    await shot(shape+"-straat");
  }
  // Only the visual clock and season change here. All writes above use real time.
  let seasonOverride;
  await a.route("**/api/v1/snapshot*",async route=>{
    const response=await route.fetch();
    const json=await response.json();
    json.garden.House.Season=seasonOverride;
    await route.fulfill({response,json});
  });
  for(const [hour,light,season,width] of [[7,"ochtend","lente",360],[12,"dag","zomer",400],[18,"schemer","herfst",900],[21,"avond","winter",360],[23,"nacht","winter",1280]]){
    await a.setViewportSize({width,height:850});
    await a.clock.setFixedTime(new Date(Date.UTC(2026,11,24,hour-1)));
    seasonOverride=season;
    await a.reload();
    await a.locator('.hero .street[data-light="'+light+'"][data-season="'+season+'"]').waitFor();
    await shot(light);

  }
  await a.unrouteAll({behavior:"wait"});
  console.log("OK vier gevels, twee bewoners, conflict, offline, herladen en vijf lichtmomenten");
}finally{await browser.close()}

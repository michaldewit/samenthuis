import assert from "node:assert/strict";
import { chromium } from "../web/node_modules/playwright/index.mjs";

assert.equal(process.env.ST_ORIGIN, "http://127.0.0.1:18080");
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const mode of ["still","rain","fallback"]) {
    const fallback=mode==="fallback";
    const page = await browser.newPage({ viewport: {width: 360, height: 850}, reducedMotion: mode==="rain"?"no-preference":"reduce" });
    if(mode==="rain") await page.route("**/api/v1/snapshot*",async route=>{
      const response=await route.fetch();
      if(!response.ok())return route.fulfill({response});
      const json=await response.json();
      json.cloud={ID:"regen",Label:"Regenwolk",Percent:120};
      await route.fulfill({response,json});
    });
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
      if(mode==="rain"){
        const sky=page.locator('.miniatureCanvas[data-weather="regen"]');
        assert.equal(await sky.evaluate(el=>getComputedStyle(el,"::after").animationName),"miniRain");
        if(process.env.ST_GROWTH_IMAGES)await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/regen.png"});
        await canvas.click();
        await page.locator('[data-view="inside"][data-moving="false"]').waitFor();
        await button(/^Keuken.*klaar vandaag/).click();
        await page.locator('[data-view="Keuken"][data-moving="false"]').waitFor({timeout:5000});
        await page.close();
        continue;
      }
      assert.equal(await canvas.evaluate(el=>getComputedStyle(el.parentElement,"::before").animationName),"none");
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
    if (!fallback) {
      for (const [name,width] of [["Keuken",360],["Woonkamer",400],["Badkamer",900],["Slaapkamer",1280]]) {
        await page.setViewportSize({width,height:900});
        if (name!=="Keuken") await button(new RegExp("^"+name+".*klaar vandaag")).click();
        await page.locator('[data-view="'+name+'"]').waitFor();
        if(name==="Keuken"){
          await page.locator(".roomWork summary").click();
          await page.locator(".roomWork li button span").first().waitFor();
          assert.ok(await page.locator(".roomWork li button span").first().evaluate(el=>el.clientHeight>=el.scrollHeight && el.clientHeight>10));
          await page.locator(".roomWork li button").first().click();
          await button("Terug").click();
          await page.locator('[data-view="Keuken"]').waitFor();
          await page.locator(".roomWork summary").click();
          await page.locator(".roomWork li button").first().click();
          await button("Afronden").click();
          await page.locator(".roomGlow").waitFor();
        }
        if (process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/"+name+".png"});
        await button("Alle kamers").click();
        if(name==="Keuken"){
          await button(/^Keuken.*[1-9] klaar vandaag/).waitFor();
          if(process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/3d-voortgang.png"});
        }
      }
      await page.setViewportSize({width:400,height:870});
      await button(/^Woonkamer.*klaar vandaag/).click();
      const snapshot=async (browserPage=page)=>{
        const response=await browserPage.request.get(process.env.ST_ORIGIN+"/api/v1/snapshot");
        assert.ok(response.ok());
        return (await response.json()).garden.House;
      };
      const initial=await snapshot();
      const own=initial.Objects.find(o=>o.ID==="starter-1");
      const shared=initial.Objects.find(o=>o.ID==="starter-0");
      assert.ok(own.Slot && shared.Slot);
      // Read the camera projection, then click the rendered pot on the canvas.
      // No DOM object picker is used for this click.
      const canvas=page.locator(".miniatureCanvas canvas");
      const point=await canvas.evaluate((el,slot)=>{
        const style=getComputedStyle(el.parentElement);
        return {
          x:el.clientWidth*parseFloat(style.getPropertyValue("--x-"+slot))/100,
          y:el.clientHeight*parseFloat(style.getPropertyValue("--y-"+slot))/100,
        };
      },own.Slot);
      await canvas.click({position:point});
      await page.getByRole("region",{name:"Voorwerp"}).getByText(own.Name,{exact:true}).waitFor();
      await button("Verplaatsen").click();
      await button("Kies plek in 3D · Groot raam").click();
      await page.getByText(shared.Name+" gaat naar de oude plek.",{exact:true}).waitFor();
      if(process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/3d-wissel.png"});

      const peer=await browser.newPage();
      await peer.goto(process.env.ST_ORIGIN);
      await peer.getByLabel("Naam",{exact:true}).fill("Bo");
      await peer.getByLabel("Wachtwoord").fill("synthetisch-Bo!");
      await peer.getByRole("button",{name:"Aanmelden"}).click();
      await peer.getByRole("button",{name:/^Onze vensterbank/}).click();
      await peer.getByRole("button",{name:"Bekijk het huis in 3D"}).click();
      await peer.getByRole("button",{name:"Bekijk de kamers"}).click();
      await peer.getByRole("button",{name:/^Woonkamer.*klaar vandaag/}).click();

      await page.context().setOffline(true);
      await button("Verplaats bevestigen").click();
      await page.getByText("Je ziet de laatst bevestigde inrichting.",{exact:true}).waitFor();
      assert.equal((await snapshot(peer)).Objects.find(o=>o.ID===own.ID).Slot,own.Slot);
      await page.context().setOffline(false);
      await button("Verplaatsing ongedaan maken").waitFor();
      const swapped=await snapshot();
      assert.equal(swapped.Objects.find(o=>o.ID===own.ID).Slot,shared.Slot);
      assert.equal(swapped.Objects.find(o=>o.ID===shared.ID).Slot,own.Slot);
      await peer.getByLabel("Voorwerp bekijken").selectOption(own.ID);
      const detail=peer.getByRole("region",{name:"Voorwerp"});
      await detail.getByText(own.Name,{exact:true}).waitFor();
      await detail.getByText("Groot raam",{exact:true}).waitFor();
      assert.equal(await detail.getByRole("button",{name:"Verplaatsen"}).count(),0);

      await button("Verplaatsing ongedaan maken").click();
      await button("Verplaatsing ongedaan maken").waitFor({state:"hidden"});
      assert.equal((await snapshot()).Objects.find(o=>o.ID===own.ID).Slot,own.Slot);
      await peer.close();
      await button("Alle kamers").click();
      for(const [index,name] of [[4,"Balkon"],[5,"Tuin"]]){
        await page.getByLabel("Ruimte kiezen").selectOption(String(index));
        await page.locator('[data-view="'+name+'"]').waitFor();
        await button("Alle kamers").click();
      }
    } else {
      assert.equal(await page.getByLabel("Ruimte of Hoofdstuk").inputValue(), "Keuken");
      await button("Terug").click();
      await button("Bekijk de kamers").waitFor();
    }
    await page.close();
  }
  console.log("OK WebGL 2, kamerwissel, taken, offline plantwissel, twee sessies, terugdraaien en terugval");
} finally { await browser.close(); }

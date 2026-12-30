import { execFileSync } from "node:child_process";
import { signInFixture } from "./fixture-login.mjs";
import assert from "node:assert/strict";
import { chromium } from "../web/node_modules/playwright/index.mjs";

assert.equal(process.env.ST_ORIGIN, "http://127.0.0.1:18080");
execFileSync("python3", ["-c", `
import os, sqlite3
with sqlite3.connect(os.environ["ST_DB"]) as db:
    db.execute("insert into decoration values('test-chair','chair',1,0)")
    inserted = db.execute("""
      insert into occurrence (id,schedule_id,original_day,slot,due_at,snapshot)
      select 'late-kitchen-probe', id, '2000-01-01', '01:37', 946684800000,
             json_object('title','Uitgestelde vaatwasserproef','minutes',5)
       from schedule where task_id='T01' and ends_exclusive is null
    """)
    assert inserted.rowcount == 1
`]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  for (const mode of ["still","rain","fallback"]) {
    const fallback=mode==="fallback";
    const page = await browser.newPage({ viewport: {width: 360, height: 850}, reducedMotion: mode==="rain"?"no-preference":"reduce" });
    if(mode==="still")await page.addInitScript(()=>{
      window.draws=0;
      const draw=WebGL2RenderingContext.prototype.drawElementsInstanced;
      WebGL2RenderingContext.prototype.drawElementsInstanced=function(...args){
        window.draws++;
        return draw.apply(this,args);
      };
    });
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
    await signInFixture(page,"Ada");
    await button(/^Onze vensterbank/).waitFor();
    if(mode==="still"){
      assert.equal(await page.evaluate(()=>window.draws),0);
      if(process.env.ST_GROWTH_IMAGES)await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/Vandaag.png"});
      const shortcut=button("Open ons huis");
      await shortcut.focus();
      await shortcut.press("Enter");
    }else{
      await button(/^Onze vensterbank/).click();
      await button("Bekijk het huis in 3D").click();
    }
    if (!fallback) {
      const canvas = page.locator(".miniatureCanvas canvas");
      await canvas.waitFor();
      assert.ok(await canvas.evaluate(el => el.getContext("webgl2")?.getParameter(0x1f02)?.includes("WebGL 2")));
      assert.ok(await page.locator(".sheet").evaluate(node=>node.clientHeight>=innerHeight*.88));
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
        await page.keyboard.press("Escape");
        await page.locator('[data-view="inside"][data-moving="false"]').waitFor();
        await page.close();
        continue;
      }
      assert.equal(await canvas.evaluate(el=>getComputedStyle(el.parentElement,"::before").animationName),"none");
      const idle=await page.evaluate(async()=>{
        const start=window.draws;
        await new Promise(resolve=>setTimeout(resolve,350));
        return [start,window.draws];
      });
      assert.ok(idle[0]>0);
      assert.equal(idle[0],idle[1],"Stilstaand huis bleef tekenen");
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
          await page.waitForFunction(()=>document.activeElement?.matches(".roomWork summary"));
          assert.ok(await page.locator(".roomWork summary").evaluate(el=>el.parentElement.open));
          await page.getByRole("button",{name:"Uitgestelde vaatwasserproef",exact:true}).click();
          await button("Afronden").click();
          await page.locator(".roomGlow").waitFor();
          await page.locator(".roomCompletion").waitFor();
          const state = await (await page.request.get(process.env.ST_ORIGIN+"/api/v1/snapshot")).json();
          const completed = state.tasks.find(task=>task.id==="late-kitchen-probe");
          assert.equal(completed.day,"2000-01-01");
          assert.equal(completed.status,"done");
          assert.ok(completed.confirmedAt>0);
        }
        if(name!=="Keuken")assert.equal(await page.locator(".roomCompletion").count(),0);
        if (process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/"+name+".png"});
        await button("Alle kamers").click();
        if(name==="Keuken"){
          await button(/^Keuken.*[1-9] klaar vandaag/).waitFor();
          assert.equal(await page.locator(".roomCompletion").count(),0);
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
      await page.locator('[data-view="Woonkamer"][data-moving="false"]').waitFor();
      await canvas.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const point=await canvas.evaluate((el,slot)=>{
        const style=getComputedStyle(el.parentElement);
        return {
          x:el.clientWidth*parseFloat(style.getPropertyValue("--x-"+slot))/100,
          y:el.clientHeight*parseFloat(style.getPropertyValue("--y-"+slot))/100,
        };
      },own.Slot);
      await canvas.click({position:point});
      if(process.env.ST_GROWTH_IMAGES)await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/inspectie.png"});
      await page.getByRole("region",{name:"Voorwerp"}).getByText(own.Name,{exact:true}).waitFor();
      await button("Verplaatsen").click();
      await button("Kies plek in 3D · Groot raam").click();
      await page.getByText(shared.Name+" gaat naar de oude plek.",{exact:true}).waitFor();
      for(const width of [1280,400]){
        await page.setViewportSize({width,height:760});
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
        const buttonRect=await button("Verplaats bevestigen").boundingBox();
        const bodyRect=await page.locator(".sheetBody").boundingBox();
        assert.ok(buttonRect.y+buttonRect.height<=bodyRect.y+bodyRect.height,
          "Bevestigknop valt onder de zichtbare bediening op "+width+" px: "+JSON.stringify({buttonRect,bodyRect}));
      }
      assert.equal(await button("Annuleren").evaluate(el=>getComputedStyle(el).color),"rgb(32, 85, 170)");
      if(process.env.ST_GROWTH_IMAGES) await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/3d-wissel.png"});

      const peer=await browser.newPage();
      await peer.goto(process.env.ST_ORIGIN);
      await signInFixture(peer,"Bo");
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
      await button("Opslag").click();
      await button("Tuinbankje verplaatsen").click();
      const destination = page.getByLabel("Bestemming");
      assert.equal(await destination.locator('option[value="raam-1"]').count(),0);
      assert.equal(await destination.locator('option[value="terras"]').count(),1);
      assert.equal(await button("Kies plek in 3D · Linker raam").count(),0);
      await destination.selectOption("terras");
      await button("Verplaats bevestigen").click();
      await button("Verplaatsing ongedaan maken").click();
      await button("Verplaatsing ongedaan maken").waitFor({state:"hidden"});
      assert.equal((await snapshot()).Objects.find(o=>o.ID==="test-chair").Slot,"");
      await button("Alle kamers").click();
      for(const [index,name] of [[4,"Balkon"],[5,"Tuin"]]){
        await page.getByLabel("Ruimte kiezen").selectOption(String(index));
        await page.locator('[data-view="'+name+'"]').waitFor();
        if(process.env.ST_GROWTH_IMAGES)await page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/"+name+".png"});
        await button("Alle kamers").click();
      }
    } else {
      assert.equal(await page.getByLabel("Ruimte of Hoofdstuk").inputValue(), "Keuken");
      await button("Planten en decoratie in opslag").click();
      await button("Tuinbankje verplaatsen").click();
      const destination = page.getByRole("combobox", { name: /Verplaats Tuinbankje/ });
      assert.equal(await destination.locator('option[value="aanrecht"]').count(),0);
      assert.equal(await destination.locator('option[value="terras"]').count(),1);
      await page.locator(".houseMove").getByRole("button",{name:"Terug",exact:true}).click();
      await button("Terug").click();
      await button("Bekijk de kamers").waitFor();
    }
    await page.close();
  }
  if(process.env.ST_GROWTH_IMAGES && process.env.ST_STYLE_IMAGES){
    // Select appearance variants in synthetic snapshots without changing ownership.
    const page=await browser.newPage({reducedMotion:"reduce",serviceWorkers:"block"});
    let facade;
    await page.route("**/api/v1/snapshot*",async route=>{
      const response=await route.fetch();
      if(!response.ok())return route.fulfill({response});
      const json=await response.json();
      if(facade)json.garden.House.Facade=facade;
      await route.fulfill({response,json});
    });
    await page.goto(process.env.ST_ORIGIN);
    await signInFixture(page,"Ada");
    await page.getByRole("button",{name:/^Onze vensterbank/}).waitFor();
    for(const [width,shape,style] of [[360,"gracht.blauw","nord"],[400,"dertig.steen","flora"],[900,"rij.salie","retro"],[1280,"land.zand","hoeve"]]){
      facade=shape+".den.linnen.bloei."+style;
      await page.setViewportSize({width,height:880});
      await page.reload();
      await page.locator('.hero .street[data-facade="'+shape.split(".")[0]+'"]').waitFor();
      const shot=async name=>page.screenshot({path:process.env.ST_GROWTH_IMAGES+"/"+style+"-"+name+".png"});
      await shot("vandaag");
      await page.locator(".streetHouseTap").click();
      const canvas=page.locator(".miniatureCanvas canvas");
      await canvas.waitFor();
      await canvas.screenshot();
      await shot("buiten");
      await canvas.click();
      await page.getByRole("button",{name:/^Woonkamer.*klaar vandaag/}).click();
      await page.locator('[data-view="Woonkamer"]').waitFor();
      await canvas.screenshot();
      await shot("binnen");
    }
    await page.close();
  }
  console.log("OK WebGL 2, kamerwissel, taken, offline plantwissel, twee sessies, terugdraaien en terugval");
} finally { await browser.close(); }

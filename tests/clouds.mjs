// A disposable household. Real task previews and awards come from Go/SQLite.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium, devices } from "../web/node_modules/playwright/index.mjs";
assert.equal(process.env.ST_ORIGIN,"http://127.0.0.1:18080");
assert.match(process.env.ST_DB,/\/tmp\.[A-Za-z0-9]+\/live\.db$/);
const outputs=process.env.ST_GROWTH_IMAGES;
if(outputs) await mkdir(outputs,{recursive:true});
execFileSync("python3",["-c",`
import sys,sqlite3
from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo
z=ZoneInfo('Europe/Amsterdam')
today=datetime.now(z).date()
epoch=date(1970,1,1)
d=sqlite3.connect(sys.argv[1])
for kind,day_indices,category,minutes in (
 ('stapel',(1,5),'Keuken',8),('regen',(2,7),'Schoonmaak',20),
 ('zon',(3,),'Keuken',8),('storm',(6,),'Woning',35),('sluier',(4,),'Organisatie',20)):
 day=next(today-timedelta(days=i) for i in range(8) if ((today-timedelta(days=i)-epoch).days%8) in day_indices)
 schedule=d.execute("select p.id from schedule p join task t on p.task_id=t.id where t.category=? limit 1",(category,)).fetchone()[0]
 if kind=="zon": schedule="T03"
 slot='10:37'
 due=int(datetime(day.year,day.month,day.day,10,37,tzinfo=z).timestamp()*1000)
 d.execute("update schedule set rule=json_object('kind','daily','slots',json_array('10:37')) where id=?",(schedule,))
 d.execute("insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,?,?,?,?,json_object('minutes',?,'title',?))",(kind,schedule,day.isoformat(),slot,due,minutes,'Proef '+kind))
d.commit()
`,process.env.ST_DB]);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM});
try {
 const page=await browser.newPage({...devices["Pixel 7"],reducedMotion:"reduce",serviceWorkers:"block"});
 const shot=async name=>{ if(outputs) await page.screenshot({path:outputs+"/"+name+".png",scale:"css"}); };
 let hero;
 await page.route("**/api/v1/snapshot*",async route=>{
   const response=await route.fetch();
   if(!hero || !response.ok()) return route.fulfill({response});
   const json=await response.json();
   json.cloud=json.tasks.find(t=>t.id===hero)?.dropBoost ?? null;
   await route.fulfill({response,json});
 });
 await page.goto(process.env.ST_ORIGIN);
 await page.getByLabel("Naam",{exact:true}).fill("Ada");
 await page.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
 await page.getByRole("button",{name:"Aanmelden",exact:true}).tap();
 await page.getByRole("heading",{name:"Vandaag",exact:true}).waitFor();
 await page.waitForFunction(()=>!!localStorage.getItem("active"));
 for(const [width,id,percent,max] of [[360,"stapel",115,6],[400,"regen",120,12],[360,"storm",125,25],[400,"sluier",120,12],[360,"zon",115,6]]){
   hero=id;
   await page.setViewportSize({width,height:850});
   await page.reload();
   await page.locator('[data-weather-cloud="'+id+'"]').waitFor({state:"attached"});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   const trigger=page.getByRole("button",{name:/Spelweer .*uitleg/});
   for(const size of [360,400,900,1280]){
     await page.setViewportSize({width:size,height:850});
     await page.evaluate(()=>window.scrollTo(0,0));
     assert.ok(await trigger.evaluate(el=>el.offsetHeight>=44 && el.offsetWidth>=44));
     assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),size);
     assert.equal(await page.locator(".streetSky").evaluate(el=>el.getAnimations({subtree:true}).length),0);
     await shot(id+"-"+size);
   }
   await page.setViewportSize({width,height:850});
   await trigger.focus();
   await page.keyboard.press("Enter");
   const dialog=page.getByRole("dialog");
   await dialog.getByText(/oorspronkelijke plandatum/).waitFor();
   assert.match(await dialog.innerText(),/spelweer/);
   await shot("uitleg-"+id);
   await page.keyboard.press("Escape");
   await page.waitForFunction(()=>document.activeElement?.matches(".heroCloud"));
   await page.getByRole("button",{name:"Verken je huis",exact:true}).tap();
   const projected = page.locator(`[data-scene-weather="${id}"]`);
   await page.locator(".exploreLot").locator(projected).waitFor();
   const kitchen = page.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true});
   await kitchen.tap();
   await page.locator(".roomSceneArt").locator(projected).waitFor();
   assert.equal(await page.locator(".roomSceneArt").locator(projected).evaluate(el=>el.getAnimations().length),0);
   if (id==="storm" || id==="zon") await shot("kamer-"+id+"-"+width);
   await page.getByRole("button",{name:"Terug naar de woning",exact:true}).tap();
   await page.getByRole("dialog",{name:"Je woning",exact:true}).getByRole("button",{name:"Sluiten",exact:true}).tap();
   await page.getByRole("button",{name:/^Onze vensterbank/}).tap();
   await page.locator(".sillView").locator(projected).waitFor();
   if (id==="storm" || id==="zon") await shot("raam-"+id+"-"+width);
   await page.keyboard.press("Escape");

   const button=page.getByRole("button",{name:new RegExp("^Proef "+id)});
   assert.match(await button.textContent(),new RegExp("Tot "+max+" druppels"));
   assert.equal(await button.locator(".cloudChip").getAttribute("aria-label").then(s=>s.endsWith(percent+" procent")),true);
   assert.ok(await button.locator(".dropQuote .cloudChip").evaluate(el=>{
     const icon=el.parentElement.querySelector("svg").getBoundingClientRect();
     return Math.abs(el.getBoundingClientRect().y-icon.y)<5;
   }));
   if(outputs) await button.screenshot({path:outputs+"/badge-"+id+".png",scale:"css"});
   await button.evaluate(el=>el.scrollIntoView({block:"center"}));
   await shot("taken-"+id);
   await button.focus();
   await page.keyboard.press("Enter");
   await page.getByRole("dialog",{name:"Proef "+id}).waitFor();
   assert.match(await dialog.innerText(),/oorspronkelijke plandatum/);
   await shot("detail-"+id+"-"+width);
   await page.keyboard.press("Escape");
 }
 hero="helder";
 await page.reload();
 await page.getByRole("heading",{name:"Vandaag",exact:true}).waitFor();
 assert.equal(await page.locator(".heroCloud").count(),0);
 await shot("helder-360");
 await page.getByRole("button",{name:"Afvinken · Proef zon",exact:true}).tap();
 await page.getByText("+6 druppels voor je plant · Zonneschijn",{exact:false}).waitFor();
 await shot("zon-bevestigd");
 await page.setViewportSize({width:400,height:850});
 await page.getByRole("button",{name:"Afvinken · Proef stapel",exact:true}).tap();
 await page.getByText("+6 druppels voor je plant · Stapelwolk",{exact:false}).waitFor();
 await shot("bevestigd");
 await page.getByRole("button",{name:"Planning",exact:true}).tap();
 for(let i=1;i<=6;i++){
   await page.locator(".week button").nth(i).tap();
   if(await page.locator(".forecast .dropQuote .cloudChip").count()) break;
 }
 assert.ok(await page.locator(".forecast .dropQuote .cloudChip").count());
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),400);
 await page.locator(".forecast .dropQuote .cloudChip").first().evaluate(el=>el.scrollIntoView({block:"center"}));
 await shot("planning");
 await page.getByRole("button",{name:"Vandaag",exact:true}).tap();
 await page.getByLabel("Beheer, Ada").tap();
 await page.getByText("Samen Groeien verbergen").tap();
 await page.getByText("Samen Groeien tonen").waitFor();
 await page.keyboard.press("Escape");
 assert.equal(await page.locator(".cloudChip,[data-weather-cloud],[data-scene-weather],.heroCloud,[data-sky]").count(),0);
 console.log("OK vijf weersbeelden, voorvertoning, toetsenbord, echte bonus en verbergen");
} finally { await browser.close(); }

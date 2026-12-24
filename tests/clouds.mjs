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
 ('storm',(6,),'Woning',35),('sluier',(4,),'Organisatie',20)):
 day=next(today-timedelta(days=i) for i in range(8) if ((today-timedelta(days=i)-epoch).days%8) in day_indices)
 schedule=d.execute("select p.id from schedule p join task t on p.task_id=t.id where t.category=? limit 1",(category,)).fetchone()[0]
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
 for(const [width,id,percent,max] of [[360,"stapel",115,6],[400,"regen",120,12],[360,"storm",125,25],[400,"sluier",120,12]]){
   hero=id;
   await page.setViewportSize({width,height:850});
   await page.reload();
   await page.locator('[data-weather-cloud="'+id+'"]').waitFor({state:"attached"});
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await shot(id+"-"+width);
   const button=page.getByRole("button",{name:new RegExp("^Proef "+id)});
   assert.match(await button.innerText(),new RegExp("Tot "+max+" druppels"));
   assert.equal(await button.locator(".cloudChip").getAttribute("aria-label").then(s=>s.endsWith(percent+" procent")),true);
   if(outputs) await button.screenshot({path:outputs+"/badge-"+id+".png",scale:"css"});
   await button.focus();
   await page.keyboard.press("Enter");
   await page.getByRole("dialog",{name:"Proef "+id}).waitFor();
   await shot("detail-"+id+"-"+width);
   await page.keyboard.press("Escape");
 }
 await page.getByRole("button",{name:"Afvinken · Proef stapel",exact:true}).tap();
 await page.getByText("+6 druppels voor je plant · Stapelwolk",{exact:false}).waitFor();
 await shot("bevestigd");
 await page.getByLabel("Beheer, Ada").tap();
 await page.getByText("Samen Groeien verbergen").tap();
 await page.getByText("Samen Groeien tonen").waitFor();
 await page.keyboard.press("Escape");
 assert.equal(await page.locator(".cloudChip,[data-weather-cloud]").count(),0);
 console.log("OK vier wolken, voorvertoning, toetsenbord, echte bonus en verbergen");
} finally { await browser.close(); }

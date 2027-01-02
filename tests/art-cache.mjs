import assert from "node:assert/strict";
import { readdirSync,statSync } from "node:fs";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";

const origin = process.env.ST_ORIGIN;
assert.equal(origin,"http://127.0.0.1:18080");
const images = readdirSync("web/dist/scenes").sort().slice(0,99);
assert.equal(images.length,99);
const browser = await chromium.launch({executablePath:process.env.CHROMIUM});
const context = await browser.newContext();
try {
  const page = await context.newPage();
  await page.goto(origin+"/readyz");
  const unrelated = "st-another-app-cache";
  const obsolete = "st-shell-v2-aaaaaaaaaaaaaaaaaaaaaaaa";
  await page.evaluate(async names=>{for(const name of names) await caches.open(name);},[unrelated,obsolete]);
  await page.goto(origin);
  await signInFixture(page,"Ada");
  await page.getByRole("heading",{name:"Vandaag",exact:true}).waitFor();
  await page.waitForFunction(()=>Boolean(localStorage.getItem("active")));
  await page.evaluate(()=>navigator.serviceWorker.ready.then(()=>true));
  if (!await page.evaluate(()=>Boolean(navigator.serviceWorker.controller))) await page.reload();
  await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
  const keys = await page.evaluate(()=>caches.keys());
  assert.ok(keys.includes(unrelated));
  assert.ok(!keys.includes(obsolete));
  const read = page=>page.evaluate(async ()=>{
    const names=await caches.keys();
    const art=names.find(name=>name.startsWith("st-art-v1-"));
    const shell=await caches.open(names.find(name=>name.startsWith("st-shell-v2-")));
    return {
      art:art ? (await (await caches.open(art)).keys()).map(request=>new URL(request.url).pathname) : [],
      shell:(await shell.keys()).map(request=>new URL(request.url).pathname),
    };
  });
  const ask = (page,files)=>page.evaluate(paths=>Promise.all(paths.map(async file=>{
    try {
      const response=await fetch("/scenes/"+file,{cache:"reload"});
      return [response.status,(await response.blob()).size];
    } catch {
      return [0,0];
    }
  })),files);
  assert.deepEqual((await read(page)).art,[]);
  assert.equal((await ask(page,[images[0]]))[0][0],200);
  for(let start=1;start<images.length;start+=12){
    const group=images.slice(start,start+12);
    assert.deepEqual(await ask(page,group),group.map(file=>[200,statSync("web/dist/scenes/"+file).size]));
  }
  const stored = await read(page);
  const retainedBytes=stored.art.reduce((sum,path)=>sum+statSync("web/dist"+path).size,0);
  assert.equal(stored.art.length,96);
  assert.ok(retainedBytes<=16*1024*1024);
  assert.ok(!stored.art.includes("/scenes/"+images[0]));
  assert.ok(!stored.shell.some(path=>path.startsWith("/scenes/")));
  const retained = stored.art.at(-1).split("/").at(-1);
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("heading",{name:"Vandaag",exact:true}).waitFor();
  assert.deepEqual((await ask(page,[images[0],retained])).map(([status])=>status),[0,200]);
  await page.locator(".taskrow").filter({hasText:"Vaatwasser uitruimen"}).first().locator("button.check").click();
  await page.getByText(/1 wachtend/).waitFor();
  await page.reload();
  await page.getByText(/1 wachtend/).waitFor();
  const confirmed = page.waitForResponse(response=>response.url().endsWith("/api/v1/actions") &&
    response.request().postDataJSON()?.Kind==="done");
  await context.setOffline(false);
  assert.equal((await confirmed).status(),200);
  await page.getByText(/1 wachtend/).waitFor({state:"detached"});

  // Chromium implements origin quota independently of the worker's own cap.
  const cdp = await context.newCDPSession(page);
  const victim=images[0];
  await cdp.send("Storage.overrideQuotaForOrigin",{origin,quotaSize:1});
  try {
    assert.deepEqual(await ask(page,[victim]),[[200,statSync("web/dist/scenes/"+victim).size]]);
    assert.ok(!(await read(page)).art.includes("/scenes/"+victim));
  } finally {
    await cdp.send("Storage.overrideQuotaForOrigin",{origin});
  }
  assert.equal((await ask(page,[victim]))[0][0],200);
  assert.ok((await read(page)).art.includes("/scenes/"+victim));
  console.log(`OK ${stored.art.length} illustraties, ${retainedBytes} bytes, offline herladen, verwijdering en geweigerde opslag`);
} finally {
  await browser.close();
}

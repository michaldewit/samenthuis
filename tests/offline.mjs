import assert from "node:assert/strict";
import { chromium } from "../web/node_modules/playwright/index.mjs";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
try {
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 740 },
  });
  ctx.setDefaultTimeout(5000);
  let p = await ctx.newPage();
  const url = "http://127.0.0.1:18080";
  await p.goto(url);
  await p.getByLabel("Naam").fill("Ada");
  await p.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await p.getByText("Aanmelden").click();
  await p.getByRole("heading", { name: "Vandaag" }).waitFor();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await ctx.setOffline(true);
  await p.locator(".taskrow").filter({
    has:p.getByRole("button",{name:/^Afvinken ·/}),
  }).first().locator(".taskmain").click();
  const taskDialog=p.getByRole("dialog");
  await taskDialog.locator("summary").getByText("Afronden met minuten").click();
  await taskDialog.getByLabel("Mijn minuten").fill("17");
  await taskDialog.getByLabel("Ander",{exact:true}).fill("9");
  await taskDialog.getByRole("button",{name:"Afronden met minuten",exact:true}).click();
  await p.getByText(/1 wachtend/).waitFor();
  await p
    .getByRole("navigation")
    .getByRole("button", { name: "Boodschappen" })
    .click();
  await p.getByLabel("Product", { exact: true }).fill("Proefmelk");
  await p.getByLabel("Hoeveelheid").fill("2");
  // Hold an older readonly result while the real second write commits.
  await p.evaluate(() => {
    const get = IDBObjectStore.prototype.get;
    const success = Object.getOwnPropertyDescriptor(IDBRequest.prototype,"onsuccess");
    IDBObjectStore.prototype.get = function(key) {
      const request=get.call(this,key);
      if(this.transaction.mode==="readonly" && String(key).startsWith("queue:")) {
        IDBObjectStore.prototype.get=get;
        Object.defineProperty(request,"onsuccess",{
          set(listener) {
            success.set.call(request,event=>{
              window.releaseOldQueue=()=>listener.call(request,event);
            });
          },
        });
      }
      return request;
    };
    window.dispatchEvent(new Event("focus"));
  });
  await p.waitForFunction(()=>!!window.releaseOldQueue);
  await p.getByRole("button", { name: "Toevoegen", exact: true }).click();
  await p.getByText(/2 wachtend/).waitFor();
  await p.evaluate(()=>{
    // Pause the next refresh so it cannot mask publication of the stale read.
    const fetch=window.fetch;
    window.fetch=(...args)=>{
      if(String(args[0]).endsWith("/api/v1/snapshot")){
        window.fetch=fetch;
        return new Promise((resolve,reject)=>{
          window.releaseRefresh=()=>fetch(...args).then(resolve,reject);
        });
      }
      return fetch(...args);
    };
    window.releaseOldQueue();
  });
  await p.waitForFunction(()=>!!window.releaseRefresh);
  assert.equal(await p.getByText(/2 wachtend/).count(),1);
  await p.evaluate(()=>window.releaseRefresh());
  await p.close();
  p = await ctx.newPage();
  await p.goto(url);
  await p.getByText(/2 wachtend/).waitFor();
  const renderAssets = await p.evaluate(async ()=>{
    const keys = await caches.keys();
    const shell = await caches.open(keys.find(key=>key.startsWith("st-shell-v2-")));
    return (await shell.keys()).map(request=>new URL(request.url).pathname);
  });
  assert.ok(renderAssets.includes("/"));
  assert.ok(!renderAssets.some(path=>path.startsWith("/assets/miniature-")));
  assert.ok(!renderAssets.some(path=>path.startsWith("/api/")));
  await p.getByRole("navigation").getByRole("button", {name:"Vandaag"}).click();
  await p.getByRole("button", {name:/^Onze vensterbank/}).click();
  await p.getByRole("button", {name:"Bekijk het huis in 3D"}).click();
  await p.getByRole("button", {name:"Open huis in 2D"}).click();
  await p.getByLabel("Ruimte of Hoofdstuk").waitFor();
  await p.getByRole("button", {name:"Sluiten",exact:true}).click();
  await ctx.setOffline(false);
  await p
    .getByRole("navigation")
    .getByRole("button", { name: "Boodschappen" })
    .click();
  await p.getByRole("button", { name: /^Gekocht ·/ }).click();
  await p.getByText("+ Proefmelk 2").click();
  await p
    .locator(".food")
    .filter({ hasText: /Proefmelk2/ })
    .waitFor();
  await p
    .getByRole("navigation")
    .getByRole("button", { name: "Vandaag" })
    .click();
  await p.getByRole("button", { name: "Historie", exact: true }).click();
  await p
    .getByText(/✓ Klaar/)
    .first()
    .waitFor();
  const snapshot=await p.request.get(url+"/api/v1/snapshot").then(response=>response.json());
  assert.equal(snapshot.balance.find(row=>row.name==="Ada").actual,17);
  assert.equal(snapshot.balance.find(row=>row.name==="Bo").actual,9);
  await p.getByLabel("Beheer, Ada").click();
  await p.getByText("Uitloggen").click();
  await p.getByText("Aanmelden").waitFor();
  await ctx.setOffline(true);
  await p.reload();
  await p.getByText(/Offline/).waitFor();
  if (await p.getByLabel("Beheer, Ada").count()) throw Error("account");
  await ctx.setOffline(false);
  await p.waitForTimeout(1100);
  await p.getByLabel("Naam").fill("Bo");
  await p.getByLabel("Wachtwoord").fill("synthetisch-Bo!");
  await p.getByText("Aanmelden").click();
  await p.getByLabel("Beheer, Bo").waitFor();
  await p.waitForFunction(() => localStorage.getItem("active") !== null);
  await ctx.setOffline(true);
  await p.reload();
  await p.getByLabel("Beheer, Bo").waitFor();
  if (
    (await p.getByText(/wachtend/).count()) ||
    (await p.getByLabel("Beheer, Ada").count())
  )
    throw Error("isolatie");
  console.log("OK 360px offline / heropen / replay / uitloggen");
} finally {
  await browser.close();
}

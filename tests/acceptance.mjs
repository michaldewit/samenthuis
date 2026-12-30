import { signInFixture } from "./fixture-login.mjs";
import { execFileSync } from "node:child_process";
import {
  chromium,
  webkit,
  devices,
} from "../web/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
const iphone = process.env.PROJECT === "iphone";
const browser = await (iphone ? webkit : chromium).launch({
  executablePath: !process.env.CI && !iphone ? process.env.CHROMIUM : undefined,
});
const url = process.env.ST_ORIGIN;
execFileSync("python3", ["-c", `
import os, sqlite3
with sqlite3.connect(os.environ["ST_DB"]) as db:
    # Keep this overdue synthetic turn available for a successful undo. The
    # template exercise later creates a newer turn for the same schedule.
    db.execute("update schedule set rule=json_object('kind','manual'),missed='carry_one' where id='T07'")
    changed = db.execute("""
        update occurrence set original_day=date(original_day,'-1 day')
        where schedule_id='T07' and status='open'
    """)
    assert changed.rowcount == 1
    db.execute("""
    with recursive samples(n) as (select 1 union all select n+1 from samples where n<52)
    insert into occurrence(id,schedule_id,original_day,slot,due_at,status,snapshot)
    select 'archive-'||n,'T02','2020-10-25','archive-'||n,1603623600000,'skipped',
        json_object('title','Archiefproef '||n,'minutes',5) from samples
    """)
`]);
try {
  const ctx = await browser.newContext({
    ...(process.env.PROJECT
      ? devices[iphone ? "iPhone 15" : "Pixel 7"]
      : { viewport: { width: 360, height: 740 } }),
  });
  ctx.setDefaultTimeout(12000);
  const p = await ctx.newPage();
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => console.error(e));
  const text = (t) => p.getByText(t, { exact: true });
  // Exercise the UI without a push provider or an OS prompt.
  await p.addInitScript(() => {
    window.probe = { permission: "denied", calls: [], cleared: false };
    Object.defineProperty(window, "Notification", {
      value: { requestPermission: async () => window.probe.permission },
    });
    Object.defineProperty(window, "PushManager", { value: class {} });
    const fake = {
      endpoint: "https://example.invalid/test",
      unsubscribe: async () => {
        window.probe.cleared = true;
        return true;
      },
    };
    Object.defineProperty(ServiceWorkerRegistration.prototype, "pushManager", {
      configurable: true,
      value: {
        getSubscription: async () => (window.probe.calls.length ? fake : null),
        subscribe: async () => fake,
      },
    });
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      if (input === "/api/v1/push") {
        window.probe.calls.push(JSON.parse(init.body).Enabled);
        return new Response(null, { status: 204 });
      }
      const r = await original(input, init);
      if (input === "/api/v1/snapshot" && r.ok) {
        const data = await r.json();
        data.push = "mock";
        return new Response(JSON.stringify(data));
      }
      return r;
    };
  });
  await p.goto(url);
  await p.getByLabel("Naam").fill("Ada");
  await p.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await text("Aanmelden").click();
  const original = p.viewportSize();
  const dock = p.getByRole("navigation", { name: "Hoofdnavigatie" });
  for (const width of [360, 400, 900, 1280]) {
    await p.setViewportSize({ width, height: 850 });
    for (const label of ["Boodschappen", "Planning", "Balans", "Vandaag"]) {
      const control = dock.getByRole("button", {
        name: new RegExp("^" + label),
      });
      await control.focus();
      await control.press("Enter");
      await p.waitForFunction(() => document.activeElement?.tagName === "H1");
      assert.equal(await control.getAttribute("aria-current"), "page");
      assert.equal(await dock.locator("[aria-current]").count(), 1);
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        label + " " + width,
      );
      const rect = await control.boundingBox();
      assert.ok(rect.width >= 44 && rect.height >= 44);
    }
  }
  const shared = p
    .locator(".taskmain .person span:last-child")
    .filter({ hasText: /^Samen$/ })
    .first();
  assert.ok(
    await shared.evaluate(
      (el) => el.clientHeight <= parseFloat(getComputedStyle(el).fontSize) * 2,
    ),
  );
  await p.setViewportSize(original);
  await p
    .getByRole("button", { name: "Afvinken · Vaatwasser uitruimen" })
    .waitFor();
  const nowButton = p.getByRole("button", { name: /Wat kan ik nu doen/ });
  await nowButton.click();
  await p.locator(".now").getByText("5 min", { exact: true }).click();
  await text("Licht").click();
  await p.getByText(/Geen passende taken/).waitFor();
  assert.equal(
    await p.locator("article").filter({ hasText: "Katten voeren" }).count(),
    2,
  );
  const careBox = await p
    .locator(".careTitle + article .taskmain")
    .boundingBox();
  assert.ok(careBox.width >= 200 && careBox.height < 300);
  await text("Alles").click();
  await text("15 min").first().click();
  await p
    .locator(".taskmain")
    .filter({ hasText: "Vaatwasser uitruimen" })
    .getByText(/onbekend/)
    .waitFor();
  await nowButton.click();
  const firstTask = p
    .locator(".taskrow")
    .filter({ hasText: "Vaatwasser uitruimen" });
  await firstTask.locator(".taskmain").click();
  await p.getByRole("dialog").getByText("Afronden", { exact: true }).click();
  await firstTask.waitFor({ state: "detached" });
  await p.locator(".toast").getByText("Ongedaan maken").click();
  await firstTask.waitFor();
  console.log("OK keyboard, focus, touch targets and width at 360/400/900/1280");
  const dismiss = async () => {
    await p.keyboard.press("Escape");
    await p.locator("dialog").waitFor({ state: "detached" });
  };
  const profile = p.getByLabel("Beheer, Ada");
  await profile.focus();
  await profile.press("Enter");
  await p.getByRole("dialog").waitFor();
  await dismiss();
  await p.waitForFunction(() =>
    document.activeElement?.classList.contains("avatar"),
  );
  await profile.click();
  await text("Dagoverzicht om 08.00").click();
  await text("Meldingen toestaan").click();
  await p.getByText(/Meldingen niet beschikbaar/).waitFor();
  assert.deepEqual(await p.evaluate(() => window.probe.calls), []);
  await p.evaluate(() => {
    window.probe.permission = "granted";
  });
  await text("Meldingen toestaan").click();
  await p.waitForFunction(() => window.probe.calls.length === 1);
  await text("Intrekken").first().click();
  await p.waitForFunction(() => window.probe.cleared);
  assert.deepEqual(await p.evaluate(() => window.probe.calls), [true, false]);
  await text("Dagoverzicht om 08.00").click();
  console.log("OK mocked notification opt-in, denial and revocation");
  await dismiss();
  const card = (t) => p.locator("article").filter({ hasText: t });
  const kitchen = card("Aanrecht en tafel afnemen");
  const details = kitchen.locator(".taskmain");
  const kitchenDetail = p.getByRole("dialog", { name: "Aanrecht en tafel afnemen", exact: true });
  await details.click();
  await kitchenDetail.getByRole("button", { name: "Overnemen", exact: true }).click();
  await kitchen
    .getByText("Ada", { exact: true })
    .waitFor({ state: "attached" });
  await details.click();
  await kitchenDetail.getByRole("button", { name: "Morgen", exact: true }).click();
  await kitchen.getByText(/gepland/).waitFor();
  await details.click();
  await kitchenDetail.getByRole("button", { name: "Overslaan", exact: true }).click();
  await kitchen.waitFor({ state: "detached" });
  await p.getByRole("button", { name: "Historie", exact: true }).click();
  const [undone] = await Promise.all([
    p.waitForResponse(response => response.url().endsWith("/api/v1/actions") &&
      response.request().postDataJSON()?.Kind === "undo"),
    kitchen.getByText("Ongedaan maken").click(),
  ]);
  assert.equal(undone.status(), 200);
  await kitchen.waitFor({ state: "detached" });
  await text("Terug").click();
  await kitchen.waitFor();
  await p.locator(".heading .filter").click();
  await text("Ik heb 15 minuten").click();
  await text("Lage mentale belasting").click();
  assert.equal(
    await p.locator("article").filter({ hasText: "Katten voeren" }).count(),
    2,
  );
  await text("Ik heb 15 minuten").click();
  await text("Lage mentale belasting").click();
  await text("Toepassen").click();
  await dock.getByRole("button", { name: "Planning" }).click();
  await text("Taaksjablonen beheren").click();
  const row = p
    .locator(".sheetBody > details")
    .filter({ hasText: "Katten voeren en water geven · aan" })
    .last();
  const template = p.locator(".sheetBody > details").filter({
    hasText: "Aanrecht en tafel afnemen · aan",
  });
  await template.locator("summary").first().click();
  await template.locator("[name=title]").fill("Lichte proef");
  await template.locator("[name=minutes]").fill("10");
  await template.locator("[name=load]").selectOption("hoog");
  await template.locator("[name=physical]").selectOption("licht");
  await template.getByText("Opslaan voor volgende beurten").click();
  const light = p.locator(".sheetBody > details").filter({
    hasText: "Lichte proef · aan",
  });
  await light.locator("summary").first().click();
  await light.getByText("Extra beurt").click();
  await p
    .locator("article")
    .filter({ hasText: "Lichte proef" })
    .waitFor({ state: "attached" });
  await row.locator("summary").first().click();
  await row.getByText("Rooster en komende zeven dagen").click();
  assert.ok((await row.locator("time").count()) > 0);
  await row.locator("input[name=slot]").first().fill("07:15");
  await row.getByText("Rooster opslaan").click();
  await row.locator("summary").first().waitFor();
  await p.waitForFunction(() => document.body.textContent.includes("07:15"));
  assert.equal(
    await p.locator("article").filter({ hasText: "Katten voeren" }).count(),
    2,
  );
  await dismiss();
  await text("Afwezigheid").click();
  const today = await p.locator("[name=From]").first().getAttribute("min");
  for (const field of ["From", "Through"])
    await p
      .locator("[name=" + field + "]")
      .last()
      .fill(today);
  await text("Vervanging plannen").click();
  await text("Ada · " + today + " – " + today).click();
  await p
    .locator("details[open] > form")
    .getByText("Intrekken", { exact: true })
    .click();
  await text("Ada · " + today + " – " + today).waitFor({ state: "detached" });
  await dismiss();
  await dock.getByRole("button", { name: "Vandaag" }).click();
  console.log("OK dated schedule, open care, absence and cancellation");
  await nowButton.click();
  await text("Licht").click();
  await card("Lichte proef").waitFor();
  assert.equal(await card("Aanrecht en tafel afnemen").count(), 0);
  await p.locator(".now").getByText("5 min", { exact: true }).click();
  await p.getByText(/Geen passende taken/).waitFor();
  await nowButton.click();
  console.log(
    "OK light physical effort with high mental load and old snapshot",
  );
  await text("Taak").click();
  await text("+ Waslading").click();
  for (const task of ["Was voorbereiden", "Was draaien"])
    await card(task)
      .getByRole("button", { name: /^Afvinken ·/ })
      .click();
  await card("Was verwerken").waitFor();
  await p.getByRole("button", { name: "Historie", exact: true }).click();
  const parent = card("Was voorbereiden");
  await parent.getByText("Minuten corrigeren").click();
  await parent.locator("[name=me]").fill("3");
  await parent.locator("[name=other]").fill("7");
  await parent.getByText("Minuten vervangen").click();
  await parent
    .getByText(/Vervallen/)
    .first()
    .waitFor();
  await text("Terug").click();
  await card("Was verwerken").waitFor();
  console.log("OK corrected laundry time and retained child");
  for (let round = 1; round <= 2; round++) {
    const q = await ctx.newPage();
    await q.goto(url);
    await q.getByLabel("Beheer, Ada").waitFor();
    const product = "Proefbrood" + round;
    // An in-flight snapshot can move the submit button when the offline banner
    // appears. Confirm the failed network AND rendered offline state before taps.
    await ctx.setOffline(true);
    for (const tab of [p, q]) {
      await tab.bringToFront();
      assert.equal(
        await tab.evaluate(() =>
          fetch("/api/v1/snapshot").then(
            () => false,
            () => true,
          ),
        ),
        true,
      );
      await tab
        .locator(".notice")
        .filter({ hasText: /Offline/ })
        .first()
        .waitFor();
    }
    const persisted = (tab) =>
      tab.evaluate(async () => {
        const read = (r) =>
          new Promise((resolve, reject) => {
            r.onsuccess = () => resolve(r.result);
            r.onerror = () => reject(r.error);
          });
        const db = await read(indexedDB.open("keyval-store"));
        try {
          const store = db.transaction("keyval").objectStore("keyval");
          const list = await read(
            store.get("queue:" + localStorage.getItem("active")),
          );
          return (list || []).map((a) => [a.Target, a.Quantity]);
        } finally {
          db.close();
        }
      });
    async function add(tab, qty) {
      await tab
        .getByRole("navigation")
        .getByRole("button", { name: "Boodschappen" })
        .click();
      // The separate mobile suite exercises real taps. Dispatch the native
      // form path here so WebKit background-tab focus cannot swallow a key.
      const submitted = await tab.locator(".addProduct").evaluate((form, {product, qty}) => {
        form.elements.label.value = product;
        form.elements.qty.value = qty;
        let value;
        form.addEventListener("submit", () => { value = form.elements.qty.value; }, {once:true});
        form.requestSubmit(form.querySelector("button"));
        return value;
      }, {product, qty});
      assert.equal(submitted, qty);
      console.log("OK submit", round, qty);
    }
    // Wait for each IndexedDB commit in the writing tab. Mobile WebKit may
    // suspend background tabs, so check the other view on actual activation.
    await p.bringToFront();
    // Hold the network lock: local commits must still finish, even in another tab.
    await q.evaluate(
      () =>
        new Promise((ready) =>
          navigator.locks.request(
            "samenthuis-sync",
            () =>
              new Promise((resolve) => {
                window.releaseSync = resolve;
                ready();
              }),
          ),
        ),
    );
    await add(p, "1");
    await p.getByText(/Lokaal opgeslagen · 1 wachtend/).waitFor();
    assert.deepEqual(await persisted(p), [[product, "1"]]);
    await q.evaluate(() => window.releaseSync());
    await q.bringToFront();
    await q.getByText(/1 wachtend/).waitFor();
    await add(q, "2");
    try {
      await q.getByText(/2 wachtend/).waitFor();
    } catch (error) {
      console.log(
        "IndexedDB",
        await persisted(q),
        await q.evaluate(() => ({
          online: navigator.onLine,
          visible: document.visibilityState,
          status: [
            ...document.querySelectorAll("main > aside, main > .notice"),
          ].map((el) => el.innerText),
        })),
      );
      throw error;
    }
    assert.deepEqual(await persisted(q), [
      [product, "1"],
      [product, "2"],
    ]);
    await p.bringToFront();
    await p.getByText(/2 wachtend/).waitFor();
    await ctx.setOffline(false);
    await p.getByText(/Conflict controleren/).click();
    await p.getByText(/wachtend/).waitFor({ state: "detached" });
    await q.bringToFront();
    await q.getByText(/wachtend/).waitFor({ state: "detached" });
    await q
      .locator(".food")
      .filter({ hasText: product + "1" })
      .waitFor();
    assert.deepEqual(await persisted(q), []);
    await q.close();
    console.log("OK conflicting offline edits in two tabs");
  }
  await dock.getByRole("button", { name: "Vandaag" }).click();
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    window.fixtureAborts = 0;
    IDBObjectStore.prototype.put = function (value, key) {
      const result = put.apply(this, arguments);
      if (String(key).startsWith("queue:")) {
        this.transaction.abort();
        window.fixtureAborts++;
      }
      return result;
    };
  });
  await dock.getByRole("button", {name:"Boodschappen"}).click();
  await p.bringToFront();
  // Use native form submission so WebKit focus cannot swallow the abort fixture's Enter key.
  const submitted = await p.locator(".addProduct").evaluate(form => {
    form.elements.label.value = "Bewaar dit concept";
    form.elements.qty.value = "3";
    let submitted = false;
    form.addEventListener("submit", () => { submitted = true; }, {once:true});
    form.requestSubmit(form.querySelector("button"));
    return submitted;
  });
  assert.equal(submitted,true,"Abortfixture verzond het geldige formulier");
  await text("Online opnieuw proberen").waitFor();
  assert.equal(await p.evaluate(() => window.fixtureAborts), 1);
  assert.equal(await p.getByLabel("Product",{exact:true}).inputValue(),"Bewaar dit concept");
  assert.equal(await p.getByLabel("Hoeveelheid").inputValue(),"3");
  assert.equal(await p.getByText(/wachtend/).count(),0);
  await text("Verwerpen").click();
  await dock.getByRole("button", {name:"Vandaag"}).click();
  const abortTask = card("Vaatwasser uitruimen");
  await abortTask.locator(".check").click();
  await text("Online opnieuw proberen").waitFor();
  assert.equal(await p.locator(".toast").count(), 0);
  assert.equal(await p.getByText(/wachtend/).count(), 0);
  await text("Verwerpen").click();
  await p.reload();
  await abortTask.waitFor();
  console.log("OK aborted write was not acknowledged");

  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (String(key).startsWith("queue:"))
        throw new DOMException("full", "QuotaExceededError");
      return put.apply(this, arguments);
    };
  });
  await dock.getByRole("button", { name: "Vandaag" }).click();
  const task = card("Vaatwasser uitruimen");
  await task.getByRole("button", { name: /^Afvinken ·/ }).click();
  await text("Online opnieuw proberen").waitFor();
  await task.waitFor();
  await text("Online opnieuw proberen").click();
  await task.waitFor({ state: "detached" });
  console.log("OK storage refusal with explicit online retry");
  const history = p.getByRole("button", {name: /^Afgerond en overgeslagen/});
  await history.click();
  await p.waitForFunction(() => document.activeElement?.matches("h1") && document.activeElement.textContent === "Historie");
  const archived = p.locator("article.past").filter({hasText:/Archiefproef /});
  assert.equal(await archived.count(), 0);
  const more = p.getByRole("button", {name: "Oudere taken laden", exact: true});
  await more.focus();
  await more.press("Enter");
  await p.getByRole("status").filter({hasText:"50 oudere taken geladen."}).waitFor();
  assert.equal(await archived.count(), 50);
  assert.ok(await more.evaluate(el => document.activeElement === el));
  await more.press("Enter");
  await p.getByRole("status").filter({hasText:"2 oudere taken geladen."}).waitFor();
  assert.equal(await archived.count(), 52);
  await p.waitForFunction(async () => {
    const open = indexedDB.open("keyval-store");
    const db = await new Promise((resolve,reject) => {
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    try {
      const read = db.transaction("keyval").objectStore("keyval").get("task-history:" + localStorage.getItem("active"));
      return await new Promise((resolve,reject) => {
        read.onsuccess = () => resolve(read.result?.tasks.length === 52);
        read.onerror = () => reject(read.error);
      });
    } finally { db.close(); }
  });
  await ctx.setOffline(true);
  await p.reload();
  await history.click();
  await p.getByRole("status").filter({hasText:/Offline · eerder geladen historie/}).waitFor();
  await archived.last().waitFor();
  await p.getByText("Archiefproef 1",{exact:true}).waitFor();
  assert.equal(await archived.count(), 52);
  await ctx.setOffline(false);
  await p.getByText("Offline · laatste bevestigde stand",{exact:true}).waitFor({state:"detached"});
  await p.getByLabel("Beheer, Ada").click();
  await text("Uitloggen").click();
  await p.getByLabel("Naam").waitFor();
  await signInFixture(p,"Bo");
  await history.click();
  assert.equal(await archived.count(), 0, "Older pages must stay scoped to the signed-in account");
  await more.waitFor();
  console.log("OK task history pages, same-day boundary, keyboard, offline reload and account switching");
} finally {
  await browser.close();
}

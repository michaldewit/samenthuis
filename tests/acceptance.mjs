import { chromium } from "../web/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const url = process.env.ST_ORIGIN;
try {
  const ctx = await browser.newContext({
    viewport: { width: 360, height: 740 },
  });
  ctx.setDefaultTimeout(7000);
  const p = await ctx.newPage();
  p.on("dialog", (d) => d.accept());
  p.on("pageerror", (e) => console.error(e));
  const text = (t) => p.getByText(t, { exact: true });
  await p.goto(url);
  await p.getByLabel("Naam").fill("Ada");
  await p.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await text("Aanmelden").click();
  await text("Planning en sjablonen").click();
  const row = p
    .locator("details details")
    .filter({ hasText: "Katten voeren en water geven · aan" })
    .last();
  await row.locator("summary").first().click();
  await row.getByText("Rooster en komende zeven dagen").click();
  await row.locator("input[name=slot]").first().fill("07:15");
  await row.getByText("Rooster opslaan").click();
  await row.locator("summary").first().waitFor();
  await p.waitForFunction(() => document.body.textContent.includes("07:15"));
  assert.equal(
    await p.locator("article").filter({ hasText: "Katten voeren" }).count(),
    2,
  );
  await text("Afwezigheid").click();
  const today = await p.locator("[name=From]").first().getAttribute("min");
  for (const field of ["From", "Through"])
    await p
      .locator("[name=" + field + "]")
      .last()
      .fill(today);
  await text("Vervanging plannen").click();
  await text("Ada · " + today + " – " + today).click();
  await text("Intrekken").click();
  await text("Ada · " + today + " – " + today).waitFor({ state: "detached" });
  await text("Planning en sjablonen").click();
  console.log("OK dated schedule, open care, absence and cancellation");
  const card = (t) => p.locator("article").filter({ hasText: t });
  await text("+ Waslading").click();
  for (const task of ["Was voorbereiden", "Was draaien"])
    await card(task).getByText("Afvinken").click();
  await card("Was verwerken").waitFor();
  await text("Historie").click();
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
  const q = await ctx.newPage();
  await q.goto(url);
  await q.getByText("Welkom, Ada").waitFor();
  await ctx.setOffline(true);
  async function add(tab, qty) {
    await tab.getByText(/Boodschappen ·/).click();
    await tab.getByLabel("Product", { exact: true }).fill("Proefbrood");
    await tab.getByLabel("Hoeveelheid").fill(qty);
    await tab.getByText("Toevoegen", { exact: true }).click();
  }
  await add(p, "1");
  await q.getByText(/1 wachtend/).waitFor();
  await add(q, "2");
  await p.getByText(/2 wachtend/).waitFor();
  await ctx.setOffline(false);
  await p.getByText(/Conflict controleren/).click();
  await q.getByText(/wachtend/).waitFor({ state: "detached" });
  await q.getByText(/Proefbrood · 1/).waitFor();
  await q.close();
  console.log("OK conflicting offline edits in two tabs");
  await p.evaluate(() => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, key) {
      if (String(key).startsWith("queue:"))
        throw new DOMException("full", "QuotaExceededError");
      return put.apply(this, arguments);
    };
  });
  const task = card("Vaatwasser uitruimen");
  await task.getByText("Afvinken").click();
  await text("Online opnieuw proberen").waitFor();
  await task.waitFor();
  await text("Online opnieuw proberen").click();
  await task.waitFor({ state: "detached" });
  console.log("OK storage refusal with explicit online retry");
} finally {
  await browser.close();
}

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
  await p.getByText("Vandaag", { exact: true }).waitFor();
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await ctx.setOffline(true);
  await p.getByText("Afvinken", { exact: true }).first().click();
  await p.getByText(/1 wachtend/).waitFor();
  await p.getByText(/Boodschappen ·/).click();
  await p.getByLabel("Product", { exact: true }).fill("Proefmelk");
  await p.getByLabel("Hoeveelheid").fill("2");
  await p.getByText("Toevoegen", { exact: true }).click();
  await p.getByText(/2 wachtend/).waitFor();
  await p.close();
  p = await ctx.newPage();
  await p.goto(url);
  await p.getByText(/2 wachtend/).waitFor();
  await ctx.setOffline(false);
  await p.getByText(/Boodschappen · 1/).click();
  await p.getByText("Gekocht", { exact: true }).click();
  await p.getByText("+ Proefmelk 2").click();
  await p.getByText(/Boodschappen · 1/).waitFor();
  await p.getByText("Dag", { exact: true }).click();
  await p.getByText("Historie", { exact: true }).click();
  await p
    .getByText(/✓ Klaar/)
    .first()
    .waitFor();
  await p.getByText("Uitloggen").click();
  await p.getByText("Aanmelden").waitFor();
  await ctx.setOffline(true);
  await p.reload();
  await p.getByText(/Offline/).waitFor();
  if (await p.getByText(/Welkom, Ada/).count()) throw Error("account");
  await ctx.setOffline(false);
  await p.waitForTimeout(1100);
  await p.getByLabel("Naam").fill("Bo");
  await p.getByLabel("Wachtwoord").fill("synthetisch-Bo!");
  await p.getByText("Aanmelden").click();
  await p.getByText("Welkom, Bo").waitFor();
  await p.waitForFunction(() => localStorage.getItem("active") !== null);
  await ctx.setOffline(true);
  await p.reload();
  await p.getByText("Welkom, Bo").waitFor();
  if (await p.getByText(/wachtend|Welkom, Ada/).count())
    throw Error("isolatie");
  console.log("OK 360px offline / heropen / replay / uitloggen");
} finally {
  await browser.close();
}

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
  await p
    .getByRole("button", { name: /^Afvinken ·/ })
    .first()
    .click();
  await p.getByText(/1 wachtend/).waitFor();
  await p
    .getByRole("navigation")
    .getByRole("button", { name: "Boodschappen" })
    .click();
  await p.getByLabel("Product", { exact: true }).fill("Proefmelk");
  await p.getByLabel("Hoeveelheid").fill("2");
  await p.getByRole("button", { name: "Toevoegen", exact: true }).click();
  await p.getByText(/2 wachtend/).waitFor();
  await p.close();
  p = await ctx.newPage();
  await p.goto(url);
  await p.getByText(/2 wachtend/).waitFor();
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

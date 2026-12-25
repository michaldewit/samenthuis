import { chromium, devices, webkit } from "../web/node_modules/playwright/index.mjs";
import assert from "node:assert/strict";

const url = process.env.ST_ORIGIN;
assert.match(url || "", /^http:\/\/127\.0\.0\.1:18080$/);
const iphone = process.env.PROJECT === "iphone";
const browser = await (iphone ? webkit : chromium).launch({
  executablePath: !process.env.CI && !iphone ? process.env.CHROMIUM : undefined,
});

try {
  const context = await browser.newContext({
    ...(process.env.PROJECT
      ? devices[iphone ? "iPhone 15" : "Pixel 7"]
      : { viewport: { width: 360, height: 760 } }),
    locale: "nl-NL",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  if (!process.env.PROJECT) await page.setViewportSize({ width: 360, height: 760 });
  await page.goto(url);
  await page.getByRole("button", { name: "Bewonersaccounts aanmaken" }).click();

  await page.getByLabel("Naam eerste bewoner", { exact: true }).fill("Ada");
  await page
    .getByLabel("Wachtwoord eerste bewoner", { exact: true })
    .fill("synthetisch-Ada!");
  await page
    .getByLabel("Herhaal wachtwoord eerste bewoner", { exact: true })
    .fill("synthetisch-Ada!");
  await page.getByLabel("Naam tweede bewoner", { exact: true }).fill("Bo");
  await page
    .getByLabel("Wachtwoord tweede bewoner", { exact: true })
    .fill("synthetisch-Bo!");
  await page
    .getByLabel("Herhaal wachtwoord tweede bewoner", { exact: true })
    .fill("synthetisch-Bo!");
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
    true,
    "setup form fits a 360px viewport",
  );
  await page
    .getByRole("button", { name: "Beide accounts aanmaken" })
    .click();
  await page.getByText("Accounts aangemaakt. Je kunt nu aanmelden.").waitFor();
  await page.getByLabel("Naam", { exact: true }).fill("Ada");
  await page.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await page.getByRole("button", { name: "Aanmelden", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Hoofdnavigatie" })
    .waitFor();
  await page.waitForFunction(() => Boolean(localStorage.getItem("active")));
  console.log("OK local first-run setup creates two accounts and signs in at 360px");
  await context.close();
} finally {
  await browser.close();
}

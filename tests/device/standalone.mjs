import {
  chromium,
  expect,
} from "../../web/node_modules/@playwright/test/index.mjs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const profile = await mkdtemp(join(tmpdir(), "st-browser-"));
const origin = process.env.ST_ORIGIN,
  manifestId = origin + "/";
const launch = () =>
  chromium.launchPersistentContext(profile, {
    headless: true,
    ...(process.env.CHROMIUM && !process.env.CI
      ? { executablePath: process.env.CHROMIUM }
      : { channel: "chromium" }),
  });
let context = await launch();
async function open(cdp) {
  const before = new Set(context.pages());
  await cdp.send("PWA.launch", { manifestId });
  let app;
  await expect
    .poll(
      async () => {
        for (const page of context.pages()) {
          if (before.has(page) || page.url() !== manifestId) continue;
          if (
            await page
              .evaluate(() => matchMedia("(display-mode: standalone)").matches)
              .catch(() => false)
          ) {
            app = page;
            return true;
          }
        }
        return false;
      },
      { timeout: 15000 },
    )
    .toBe(true);
  return app;
}
try {
  const tab = await context.newPage();
  let reg;
  let cdp = await context.newCDPSession(tab);
  cdp.on("ServiceWorker.workerRegistrationUpdated", ({ registrations }) => {
    for (const r of registrations)
      if (r.scopeURL === manifestId) reg = r.registrationId;
  });
  await cdp.send("ServiceWorker.enable");
  await tab.goto(origin);
  await tab.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  for (const setting of ["denied", "granted", "denied"]) {
    await cdp.send("Browser.setPermission", {
      permission: { name: "notifications" },
      setting,
      origin,
    });
    await expect
      .poll(() => tab.evaluate(() => Notification.permission))
      .toBe(setting);
    if (setting === "granted") {
      await tab.waitForFunction(
        async () =>
          (await navigator.serviceWorker.ready).active?.state === "activated",
      );
      console.log("Active registration", reg);
      await cdp.send("ServiceWorker.deliverPushMessage", {
        origin,
        registrationId: reg,
        data: "synthetic",
      });
      await tab.waitForTimeout(600);
      await expect
        .poll(() =>
          tab.evaluate(async () =>
            (
              await (await navigator.serviceWorker.ready).getNotifications()
            ).map((n) => [n.title, n.body, n.tag]),
          ),
        )
        .toEqual([["SamenThuis", "Je dagoverzicht staat klaar.", "dag"]]);
    }
  }
  expect(
    (await cdp.send("Page.getInstallabilityErrors")).installabilityErrors,
  ).toEqual([]);
  await cdp.send("PWA.install", {
    manifestId,
    installUrlOrBundleUrl: manifestId,
  });
  await cdp.send("PWA.changeAppUserSettings", {
    manifestId,
    displayMode: "standalone",
  });
  await tab.close();
  cdp = await context.newCDPSession(context.pages()[0]);
  let app = await open(cdp);
  await app.getByLabel("Naam").fill("Ada");
  await app.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await app.getByText("Aanmelden").click();
  await expect(app.getByLabel("Beheer, Ada")).toBeVisible();
  await expect
    .poll(() => app.evaluate(() => localStorage.getItem("active")))
    .toBeTruthy();
  console.log(
    "OK Chromium install, standalone, deny/grant/revoke, generic notification",
  );
  await context.setOffline(true);
  const complete = async () => {
    await app
      .getByRole("button", { name: /^Afvinken ·/ })
      .first()
      .click();
    await expect(app.getByText(/1 wachtend/)).toBeVisible();
  };
  await complete();
  await context.close();
  context = await launch();
  cdp = await context.newCDPSession(context.pages()[0]);
  await context.setOffline(true);
  app = await open(cdp);
  await expect(app.getByText(/1 wachtend/)).toBeVisible();
  await context.setOffline(false);
  await expect(app.getByText(/wachtend/)).toHaveCount(0);
  await app.getByRole("button", { name: "Historie", exact: true }).click();
  await expect(app.getByText(/✓ Klaar/)).toHaveCount(1);
  await app.getByText("Terug", { exact: true }).click();
  await context.setOffline(true);
  await complete();
  await app.close();
  await cdp.send("Storage.clearDataForOrigin", {
    origin,
    storageTypes: "indexeddb,local_storage",
  });
  await context.setOffline(false);
  app = await open(cdp);
  await expect(app.getByLabel("Beheer, Ada")).toBeVisible();
  await app.getByRole("button", { name: "Historie", exact: true }).click();
  await expect(app.getByText(/✓ Klaar/)).toHaveCount(1);
  await expect(app.getByText(/wachtend/)).toHaveCount(0);
  await app.close();
  await cdp.send("PWA.uninstall", { manifestId });
  console.log(
    "OK offline standalone relaunch and forced storage removal without second credit",
  );
} finally {
  await context.close();
  await rm(profile, { recursive: true, force: true });
}

import { test, expect, devices } from "playwright/test";
const url = process.env.ST_ORIGIN;
const card = (page, title) =>
  page.locator("article").filter({ hasText: title });
const snapshot = (page) =>
  page.evaluate(async () => (await fetch("/api/v1/snapshot")).json());
async function login(page, name) {
  await page.getByLabel("Naam", { exact: true }).fill(name);
  await page.getByLabel("Wachtwoord").fill("synthetisch-" + name + "!");
  await page.getByText("Aanmelden", { exact: true }).tap();
  await expect(page.getByLabel("Beheer, " + name)).toBeVisible();
  await page.waitForFunction(() => localStorage.getItem("active"));
}
async function item(page, qty) {
  // Continue on the resident's screen, especially after reloading the other tab.
  await page.bringToFront();
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Boodschappen" })
    .tap();
  await page.getByLabel("Product", { exact: true }).fill("Proefmelk");
  await page.getByLabel("Hoeveelheid").fill(qty);
  await page.locator("form.addProduct").evaluate(form=>{
    window.shoppingSubmission = null;
    window.shoppingTouch = [];
    for (const type of ["touchstart","touchend","click","invalid","submit"]) {
      form.addEventListener(type,event=>{
        window.shoppingTouch.push({type,target:event.target.tagName,active:document.activeElement?.tagName});
        if (type==="submit") {
          const values=new FormData(form);
          window.shoppingSubmission=[values.get("label"),values.get("qty")];
        }
      },{capture:true,once:true});
    }
  });
  const add = page.getByRole("button", { name: "Toevoegen", exact: true });
  // Finish the text field interaction before exercising the actual touch submit.
  await add.focus();
  await expect(add).toBeFocused();
  try {
    await add.tap();
    await expect.poll(()=>page.evaluate(()=>window.shoppingSubmission)).toEqual(["Proefmelk",qty]);
  } catch (error) {
    console.log("Aanraakproef boodschappen",await page.evaluate(()=>({
      events:window.shoppingTouch, focused:document.hasFocus(), visibility:document.visibilityState,
      active:document.activeElement?.tagName,
    })));
    throw error;
  }
}
async function race(page, task) {
  return page.evaluate(async ({ id, version }) => {
    const { session } = await (await fetch("/api/v1/snapshot")).json();
    const action = {
      ID: crypto.randomUUID(),
      Kind: "done",
      Target: id,
      Version: version,
      Epoch: session.Epoch,
    };
    const request = () =>
      fetch("/api/v1/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-CSRF": session.CSRF },
        body: JSON.stringify(action),
      });
    const first = await request(),
      second = await request();
    return [first.status, second.status];
  }, task);
}
test("twee bewoners delen, herstellen en wisselen veilig", async ({
  page,
  context,
  browser,
  browserName,
}, info) => {
  const android = info.project.name === "android";
  const device = devices[android ? "Pixel 7" : "iPhone 15"];
  expect(browserName).toBe(android ? "chromium" : "webkit");
  const partner = await browser.newContext({
    ...device,
    locale: "nl-NL",
    timezoneId: "Europe/Amsterdam",
  });
  const bo = await partner.newPage();
  await bo.addInitScript(() => {
    window.events = [];
    const Stream = window.EventSource;
    window.EventSource = class extends Stream {
      constructor(...args) {
        super(...args);
        this.addEventListener("message", (e) =>
          window.events.push(Number(e.data)),
        );
      }
    };
  });
  await Promise.all([page.goto(url), bo.goto(url)]);
  await login(page, "Ada");
  await page.waitForTimeout(1100); // server-wide login throttle
  await login(bo, "Bo");
  expect(page.viewportSize()).toEqual(device.viewport);
  // Linux WebKit can report zero hardware touch points under emulation.
  // Locator.tap requires hasTouch. Verify the actual control and its effects.
  expect(info.project.use.hasTouch).toBe(true);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(device.viewport.width);
  const explore = page.getByRole("button",{name:"Verken je huis",exact:true});
  await explore.tap();
  const dwelling = page.getByRole("dialog",{name:"Je woning",exact:true});
  const kitchen = dwelling.locator(".exploreRoomList").getByRole("button",{name:"Keuken",exact:true});
  await kitchen.tap();
  const room = page.getByRole("dialog",{name:"Keuken",exact:true});
  await expect(room).toBeVisible();
  await expect(room.locator(".roomSceneArt img")).toBeVisible();
  expect(await room.locator(".roomSceneArt img").evaluate(async image=>{
    await image.decode();
    return image.naturalWidth;
  })).toBeGreaterThan(0);
  expect(await room.locator(".sheetBody").evaluate(el => el.scrollWidth<=el.clientWidth)).toBe(true);
  await room.getByRole("button",{name:"Terug naar de woning",exact:true}).tap();
  await expect(dwelling).toBeVisible();
  await dwelling.getByRole("button",{name:"Sluiten",exact:true}).tap();
  await expect(explore).toBeFocused();

  await page.getByLabel("Beheer, Ada", {exact:true}).tap();
  await page.getByRole("button",{name:"Woning indelen",exact:true}).tap();
  await page.getByText("Uiterlijk van de gevel",{exact:true}).tap();
  await page.getByLabel("Gevelstijl",{exact:true}).selectOption("jaren30");
  await page.getByRole("button",{name:"Woning opslaan",exact:true}).tap();
  await expect(page.locator('form[data-layout-revision="2"]')).toBeVisible();
  await page.getByRole("dialog").getByRole("button",{name:"Sluiten",exact:true}).tap();
  await explore.tap();
  await page.getByRole("button",{name:"Bekijk binnen",exact:true}).tap();
  const cutaway = page.locator('[data-cutaway="open"]');
  await expect(cutaway).toBeVisible();
  await expect(page.getByRole("combobox",{name:"Zichtbare woonlaag"})).toHaveValue("0");
  await expect(cutaway.locator('[data-visible-level="0"] img').first()).toBeVisible();
  await cutaway.getByRole("button",{name:"Woonkamer",exact:true}).tap();
  const living = page.getByRole("dialog",{name:"Woonkamer",exact:true});
  const livingCrop = living.locator('.roomSceneArt [data-shared-camera] .roomCropDetail');
  await expect(livingCrop).toBeVisible();
  expect(await livingCrop.evaluate(async img=>{await img.decode();return img.currentSrc;}))
    .toMatch(/laag-detail-woonkamer-960\.webp$/);
  await living.getByRole("button",{name:"Terug naar de woning",exact:true}).tap();
  await page.clock.setFixedTime(new Date("2026-12-30T21:30:00Z"));
  await page.getByRole("button",{name:"Terug naar buiten",exact:true}).tap();
  const paintedOutside = page.locator('[data-shell="proefwoning"][data-cutaway="gesloten"]');
  const litWindow = paintedOutside.locator(".dollhouseLights span").first();
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await expect(paintedOutside).toHaveAttribute("data-diorama-light","avond");
  await expect(litWindow).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-12-30T22:30:00Z"));
  await page.evaluate(()=>document.dispatchEvent(new Event("visibilitychange")));
  await expect(paintedOutside).toHaveAttribute("data-diorama-light","nacht");
  await expect(litWindow).toBeVisible();
  await page.clock.setFixedTime(new Date());
  await page.getByRole("dialog",{name:"Je woning",exact:true}).getByRole("button",{name:"Sluiten",exact:true}).tap();
  await expect(explore).toBeFocused();

  const growthSettings = async (tab, name) => {
    await tab.getByLabel("Beheer, " + name).tap();
    await tab.getByText("Plantconditie en de kat", { exact: true }).tap();
  };
  const personal = page.getByRole("button", {name:"Conditie van mijn plant"});
  const shared = (tab) => tab.getByRole("button", {name:"Ik wil conditie voor onze plant"});
  await growthSettings(page, "Ada");
  await expect(personal).toHaveAttribute("aria-pressed", "false");
  await personal.tap();
  await expect(personal).toHaveAttribute("aria-pressed", "true");
  await shared(page).tap();
  await expect(page.getByText(/zodra beide bewoners/)).toBeVisible();
  await page.getByRole("button", {name:"Droog", exact:true}).tap();
  await expect(page.getByRole("button", {name:"Droog", exact:true})).toHaveAttribute("aria-pressed","true");
  await page.keyboard.press("Escape");
  await growthSettings(bo, "Bo");
  await shared(bo).tap();
  await expect(shared(bo)).toHaveAttribute("aria-pressed","true");
  await bo.keyboard.press("Escape");
  await expect.poll(async()=> (await snapshot(page)).garden.Climate.Shared?.State).toBe("healthy");
  await expect.poll(async()=> (await snapshot(bo)).garden.Climate.Cat).toBeNull();
  const first = "Vaatwasser uitruimen";
  await expect(card(bo, first)).toBeVisible();
  await bo.waitForFunction(() => window.events.length > 0);
  const button = card(page, first).getByRole("button", { name: /^Afvinken ·/ });
  const size = await button.boundingBox();
  expect(Math.min(size.width, size.height)).toBeGreaterThanOrEqual(44);
  const before = await snapshot(page);
  await button.tap();
  await expect(card(page, first)).toHaveCount(0);
  await expect(page.locator(".toast")).toContainText("+5 druppels voor je plant");
  await expect(page.getByRole("button", {name:"Bekijk je plant"})).toBeVisible();
  if (process.env.ST_GROWTH_IMAGES) {
    await page.screenshot({path:process.env.ST_GROWTH_IMAGES + "/bevestigd.png", scale:"css"});
  }
  await expect
    .poll(() => bo.evaluate(() => Math.max(...window.events)), {
      timeout: 5000,
    })
    .toBeGreaterThan(before.session.Rev);
  await expect(card(bo, first)).toHaveCount(0);
  const entry = (tab) => tab.getByRole("button", { name: /^Onze vensterbank/ });
  await entry(bo).tap();
  await bo.locator(".windowTarget").first().tap();
  await expect(bo.getByTestId("plant-growth-1")).toHaveText("5 van 100 druppels");
  await bo.locator(".windowTarget").nth(1).tap();
  await expect(bo.getByLabel("Groei van Monstera")).toHaveAttribute("value", "0");
  await bo.keyboard.press("Escape");
  await expect(entry(bo)).toBeFocused();
  await entry(page).tap();
  await expect(page.getByTestId("plant-growth-1")).toContainText("5 van 100");
  await expect(page.locator("[data-vitality=healthy]")).toBeVisible();
  await page.locator(".windowTarget").nth(1).tap();
  await expect(page.locator("[data-vitality=healthy]")).toBeVisible();
  await page.locator(".windowTarget").first().tap();
  await expect(page.locator("[data-cat-pose]")).toBeVisible();
  await page.getByText("Plant een naam geven").tap();
  await page.getByRole("textbox", { name: "Naam" }).fill("Kleine ronde blaadjes");
  await page.getByText("Naam bewaren").tap();
  await expect(page.getByRole("heading", { name: "Kleine ronde blaadjes" })).toBeVisible();
  await page.keyboard.press("Escape");
  await entry(page).tap();
  await page.getByRole("dialog").getByRole("button", { name: "Stuur een bloem" }).tap();
  await page.getByRole("button",{name:"Korenbloem"}).tap();
  await page.getByRole("textbox",{name:"Bericht (optioneel)"}).fill("Dank voor het plannen.");
  await page.getByRole("button",{name:"Verstuur naar Bo"}).tap();
  await expect(page.getByText("Dank voor het plannen.")).toBeVisible();
  await page.keyboard.press("Escape");
  await entry(bo).tap();
  await bo.getByRole("dialog").getByRole("button",{name:"Stuur een bloem"}).tap();
  await expect(bo.getByText("Ada voor Bo")).toBeVisible();
  await bo.keyboard.press("Escape");
  await entry(bo).tap();
  await bo.getByRole("button",{name:"Week in bloei"}).tap();
  await expect(bo.getByRole("dialog",{name:"Week in bloei"})).toBeVisible();
  await bo.keyboard.press("Escape");
  await entry(page).tap();
  await page.getByRole("button",{name:"Plantenboek"}).tap();
  await page.getByRole("button",{name:/^Graslelie/}).tap();
  await expect(page.getByText("Chlorophytum comosum")).toBeVisible();
  await expect(page.getByText("Rond 10 taken af.")).toBeVisible();
  await expect(page.getByRole("button",{name:/Kweek met stekje/})).toHaveCount(0);
  await page.keyboard.press("Escape");
  await entry(page).tap();
  await page.getByRole("button",{name:"Ons huis",exact:true}).tap();
  await page.locator(".windowTarget").first().tap();
  const left = page.locator(".roomSlots section").filter({hasText:"Linker raam"});
  await left.getByRole("button",{name:"Verplaatsen",exact:true}).tap();
  await page.getByRole("button",{name:"Verplaats bevestigen"}).tap();
  await expect(left).toContainText("Vrije plek");
  await entry(bo).tap();
  await bo.getByRole("button",{name:"Ons huis",exact:true}).tap();
  await bo.locator(".windowTarget").first().tap();
  await expect(bo.locator(".roomSlots section").filter({hasText:"Linker raam"})).toContainText("Vrije plek");
  await page.getByRole("button",{name:"Verplaatsing ongedaan maken"}).tap();
  await expect(left).toContainText("Kleine ronde blaadjes");
  await bo.keyboard.press("Escape");
  await page.getByRole("button",{name:"Onze tuin en herinneringen"}).tap();
  await expect(page.getByRole("dialog",{name:"Onze tuin"})).toBeVisible();
  await page.getByRole("button",{name:"Jaaroverzicht"}).tap();
  await expect(page.getByText("Bevestigde taken",{exact:true})).toBeVisible();
  await page.getByRole("button",{name:"Herinneringen",exact:true}).tap();
  await expect(page.getByText("Ada stuurde een bloem aan Bo")).toBeVisible();
  await page.keyboard.press("Escape");
  const task = before.tasks.find(
    (t) => t.title === "Aanrecht en tafel afnemen",
  );
  const outcomes = await Promise.all([race(page, task), race(bo, task)]);
  expect(outcomes.sort()).toEqual([
    [200, 200],
    [409, 409],
  ]);
  await expect(card(page, task.title)).toHaveCount(0);
  await page
    .waitForFunction(
      () =>
        navigator.serviceWorker?.controller !== null &&
        !!navigator.serviceWorker?.controller,
      null,
      { timeout: 3000 },
    )
    .catch(async () => {
      await page.reload();
    });
  await page.waitForFunction(
    () => !!navigator.serviceWorker?.controller,
    null,
    { timeout: 8000 },
  );
  const third = "Vaatwasser inruimen";
  await expect(card(page, third)).toBeVisible();
  const water = (await snapshot(page)).garden.Plants.find(p => p.Seat === 1).Total;
  await context.setOffline(true);
  const disconnected = () =>
    page.evaluate(async () => {
      try {
        await fetch("/healthz", { cache: "no-store" });
        return false;
      } catch {
        return true;
      }
    });
  await expect.poll(disconnected).toBe(true);
  await card(page, third)
    .getByRole("button", { name: /^Afvinken ·/ })
    .tap();
  await expect(page.getByText(/1 wachtend/)).toBeVisible();
  await expect(page.locator(".toast")).toHaveCount(0);
  await entry(page).tap();
  await expect(page.getByText(/Wacht op synchronisatie/)).toBeVisible();
  await expect(page.getByTestId("plant-growth-1")).toContainText(water + " van 100");
  await page.keyboard.press("Escape");
  await item(page, "2");
  try {
    await expect(page.getByText(/2 wachtend/)).toBeVisible();
  } catch (error) {
    console.log("Offline boodschappen", await page.evaluate(async () => {
      const open = indexedDB.open("keyval-store");
      const db = await new Promise((resolve,reject)=>{
        open.onsuccess=()=>resolve(open.result);
        open.onerror=()=>reject(open.error);
      });
      try {
        const active=localStorage.getItem("active");
        const request=db.transaction("keyval").objectStore("keyval").get("queue:"+active);
        const queued=await new Promise((resolve,reject)=>{
          request.onsuccess=()=>resolve((request.result ?? []).map(action=>action.Kind));
          request.onerror=()=>reject(request.error);
        });
        return {queued, online:navigator.onLine, visible:document.visibilityState,
          notices:[...document.querySelectorAll("main > aside,main > .notice")].map(element=>element.textContent)};
      } finally { db.close(); }
    }));
    throw error;
  }
  await page.reload();
  await expect(page.getByText(/2 wachtend/)).toBeVisible();
  await expect(page.getByText(/Offline ·/)).toBeVisible();
  expect(await disconnected()).toBe(true);
  await expect(card(bo, third)).toBeVisible();
  await item(bo, "1");
  await expect(
    bo.locator(".food").filter({ hasText: /Proefmelk1/ }),
  ).toBeVisible();
  await bo
    .getByRole("navigation")
    .getByRole("button", { name: "Vandaag" })
    .tap();
  await context.setOffline(false);
  await expect.poll(disconnected).toBe(false);
  await expect(card(bo, third)).toHaveCount(0);
  await expect(page.getByText(/Conflict controleren/)).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByText(/Conflict controleren/).tap();
  await expect(page.getByText(/wachtend/)).toHaveCount(0);
  await page
    .getByRole("navigation")
    .getByRole("button", { name: "Boodschappen" })
    .tap();
  await expect(
    page.locator(".food").filter({ hasText: /Proefmelk1/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Gekocht ·/ }).tap();
  await page.getByText("+ Proefmelk 1", { exact: true }).tap();
  await expect(
    page.locator(".food").filter({ hasText: /Proefmelk1/ }),
  ).toBeVisible();
  await expect(page.getByText(/wachtend/)).toHaveCount(0);
  await page.getByLabel("Beheer, Ada").tap();
  await page.getByText("Samen Groeien verbergen").tap();
  await expect(page.getByText("Samen Groeien tonen")).toBeVisible();
  await expect(entry(page)).toHaveCount(0);
  await expect(entry(bo)).toBeVisible();
  await page.getByText("Uitloggen").tap();
  await expect(page.getByText("Aanmelden")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText(/Offline ·/)).toBeVisible();
  await expect(page.getByLabel("Beheer, Ada")).toHaveCount(0);
  await expect(page.getByText(/Proefmelk/)).toHaveCount(0);
  await context.setOffline(false);
  await login(page, "Bo");
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByLabel("Beheer, Bo")).toBeVisible();
  await expect(page.getByLabel("Beheer, Ada")).toHaveCount(0);
  await expect(page.getByText(/wachtend/)).toHaveCount(0);
  await partner.close();
});

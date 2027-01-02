import { signInFixture } from "./fixture-login.mjs";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { chromium } from "../web/node_modules/playwright/index.mjs";

const origin = process.env.ST_ORIGIN;
const dir = process.env.ST_GROWTH_IMAGES;
assert.equal(origin, "http://127.0.0.1:18080");
assert.match(process.env.ST_DB, /\/tmp\.[A-Za-z0-9]+\/live\.db$/);
if (dir) await mkdir(dir, { recursive: true });
const kitchen = "Vaatwasser uitruimen met een extra lange taaknaam";
execFileSync("python3", ["-c", `
import json, sqlite3, sys, time
from datetime import datetime
from zoneinfo import ZoneInfo
with sqlite3.connect(sys.argv[1]) as db:
    day = datetime.now(ZoneInfo("Europe/Amsterdam")).date().isoformat()
    db.execute("insert into task(id,title,category,checklist,minutes,load) values('eigen', 'Keuken eigen taak','Keuken','[]',10,'laag')")
    db.execute("insert into schedule(id,task_id,starts,rule,rotation,missed) values('eigen','eigen',?,'{}','anyone','review')", (day,))
    for template in ("T01", "T18", "T28", "T37", "T47", "eigen"):
        title, = db.execute("select title from task where id=?", (template,)).fetchone()
        if template == "T01":
            title = sys.argv[2]
        elif template != "eigen":
            title += " · proef"
        db.execute("insert into occurrence(id,schedule_id,original_day,slot,due_at,snapshot) values(?,?,?,?,?,?)",
                   ("proef-"+template, template, day, "03:18", int(time.time()*1000)-1,
                    json.dumps(dict(title=title, minutes=8, checklist=["Controleer de taak"]))))
`, process.env.ST_DB, kitchen]);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const button = (page, name) => page.getByRole("button", { name, exact: typeof name === "string" });
async function resident(name, width) {
  const page = await browser.newPage({ viewport: { width, height: 850 }, locale: "nl-NL", reducedMotion: "reduce" });
  page.setDefaultTimeout(12000);
  await page.goto(origin, { waitUntil: "networkidle" });
  await signInFixture(page,name);
  await page.waitForFunction(() => !!localStorage.getItem("active"));
  await button(page, /^Onze vensterbank/).click();
  await button(page, "Ons huis").click();
  return page;
}
const room = page => page.getByLabel("Ruimte of Hoofdstuk");
const glow = page => page.locator(".roomGlow");
const list = page => page.locator(".roomWork summary");
const shot = async (page, name) => {
  assert.ok(await page.locator(".sheetBody").evaluate(el => el.scrollWidth <= el.clientWidth));
  if (dir) await page.screenshot({ path: dir + "/taken-" + name + ".png" });
};

try {
  const a = await resident("Ada", 360);
  const b = await resident("Bo", 400);
  for (const [width, place, title] of [
    [360, "Woonkamer", "Ontstoffen"], [400, "Badkamer", "Badkamer schoonmaken"],
    [900, "Slaapkamer", "Beddengoed verschonen"], [1280, "Balkon", "Buitenruimte onderhouden"],
    [360, "Tuin", "Buitenruimte onderhouden"], [360, "Keuken", kitchen],
  ]) {
    await a.setViewportSize({ width, height: 850 });
    await room(a).selectOption(place);
    await list(a).focus();
    await a.keyboard.press("Enter");
    await button(a, place === "Keuken" ? title : title + " · proef").waitFor();
    assert.ok(await list(a).evaluate(el => el.offsetHeight >= 44));
    assert.equal(await a.locator(".roomWork").getByRole("button", {name: /Keuken eigen taak/}).count(), 0);
    await shot(a, place.toLowerCase());
  }
  await room(b).selectOption("Keuken");
  await button(a, kitchen).click();
  await a.getByText("Controleer de taak").waitFor();
  await shot(a, "detail");
  await a.keyboard.press("Escape");
  assert.equal(await room(a).inputValue(), "Keuken");
  await button(a, kitchen).click();
  await a.getByRole("dialog",{name:kitchen,exact:true}).waitFor();
  await list(b).click();
  await button(b, kitchen).click();
  await button(b,"Afronden").click();
  await room(a).waitFor();
  assert.equal(await room(a).inputValue(),"Keuken");
  assert.ok(await list(a).evaluate(el=>el.parentElement.open));
  await button(b,"Ongedaan maken").click();
  await glow(a).waitFor({ state: "detached" });
  await glow(b).waitFor({ state: "detached" });
  await button(a, kitchen).click();
  await a.context().setOffline(true);
  await button(a, "Afronden").click();
  await a.locator(".roomWork small").getByText("Wacht op synchronisatie").waitFor();
  assert.equal(await glow(a).count(), 0);
  assert.equal(await glow(b).count(), 0);
  await shot(a, "wacht");
  await a.context().setOffline(false);
  await glow(a).waitFor();
  await glow(b).waitFor();
  assert.equal(await glow(b).evaluate(el => el.getAnimations({ subtree: true }).length), 0);
  await a.locator(".roomCompletion").getByText(/druppels voor je plant/).waitFor();
  await shot(b, "bevestigd-huisgenoot");
  await shot(a, "bevestigd");
  const state = await b.request.get(origin + "/api/v1/snapshot").then(response => response.json());
  assert.equal(state.tasks.find(task => task.id === "proef-T01").status, "done");
  assert.equal(execFileSync("python3", ["-c", "import sqlite3,sys; print(sqlite3.connect(sys.argv[1]).execute(\"select count(*) from growth_source g join completion c on c.id=g.completion_id where c.occurrence_id='proef-T01'\").fetchone()[0])", process.env.ST_DB], { encoding: "utf8" }).trim(), "2");
  await button(a, "Ongedaan maken").click();
  await glow(a).waitFor({ state: "detached" });
  await glow(b).waitFor({ state: "detached" });
  await button(a, kitchen).waitFor();
  await button(a, "Sluiten").click();
  await a.getByRole("navigation", {name:"Hoofdnavigatie"}).getByRole("button", {name:"Planning",exact:true}).click();
  await button(a, "Taaksjablonen beheren").click();
  const custom = a.locator(".sheetBody > details").filter({has:a.locator("summary").getByText(/Keuken eigen taak|Eigen badkamertaak/)});
  await custom.locator(":scope > summary").click();
  await custom.getByLabel("Naam",{exact:true}).fill("Eigen badkamertaak");
  await custom.getByLabel("Ruimte voor volgende beurten").selectOption("badkamer");
  await custom.getByRole("checkbox",{name:"Actief"}).check();
  await custom.getByRole("button",{name:"Opslaan voor volgende beurten"}).click();
  await custom.locator(":scope > summary").filter({hasText:"Eigen badkamertaak"}).waitFor();
  await custom.locator(":scope > summary").click();
  assert.equal(await custom.getByLabel("Ruimte voor volgende beurten").inputValue(),"badkamer");
  await custom.getByRole("button",{name:"Extra beurt",exact:true}).click();
  await room(b).selectOption("Badkamer");
  await list(b).click();
  await button(b,"Eigen badkamertaak").waitFor();
  const customState = await b.request.get(origin + "/api/v1/snapshot").then(response=>response.json());
  assert.deepEqual(customState.tasks.find(task=>task.id==="proef-eigen").roomIds,[]);
  assert.deepEqual(customState.tasks.find(task=>task.template==="eigen" && task.id!=="proef-eigen").roomIds,["badkamer"]);
  await button(a,"Sluiten").click();
  await button(a,"Beheer, Ada").click();
  await button(a, "Samen Groeien verbergen").click();
  await button(a, "Samen Groeien tonen").waitFor();
  await a.keyboard.press("Escape");
  assert.equal(await button(a, /^Onze vensterbank/).count(), 0);
  await button(a, /^Keuken eigen taak/).waitFor();
  const today = page => page.getByRole("navigation",{name:"Hoofdnavigatie"}).getByRole("button",{name:"Vandaag",exact:true});
  await today(a).click();
  await a.waitForFunction(() => document.activeElement?.matches("h1") && document.activeElement.textContent === "Vandaag");
  const entry = button(a,"Kamertaken");
  await entry.focus();
  await entry.press("Enter");
  const physical = page => page.getByRole("dialog",{name:"Kamertaken",exact:true});
  const picker = page => physical(page).getByLabel("Ruimte", {exact:true});
  await physical(a).waitFor();
  await picker(a).waitFor();
  assert.ok(await entry.evaluate(el => el.getBoundingClientRect().height >= 44));
  assert.deepEqual(await picker(a).locator("option").allTextContents(),["Woonkamer","Keuken","Badkamer","Slaapkamer","Balkon","Tuin"]);
  await picker(a).selectOption("Badkamer");
  await list(a).click();
  await button(a,"Eigen badkamertaak").click();
  await button(a,"Terug").click();
  assert.equal(await picker(a).inputValue(),"legacy-badkamer");
  await a.waitForFunction(()=>document.activeElement?.matches(".roomWork summary"));
  await button(a,"Eigen badkamertaak").click();

  await button(b,"Sluiten").click();
  await today(b).click();
  await button(b,"Kamertaken").click();
  await picker(b).selectOption("Badkamer");
  await list(b).click();
  await button(b,"Eigen badkamertaak").waitFor();

  await a.context().setOffline(true);
  await button(a,"Afronden").click();
  await physical(a).getByText("Wacht op synchronisatie").waitFor();
  await button(b,"Eigen badkamertaak").waitFor();
  await a.context().setOffline(false);
  await physical(a).getByText("Eigen badkamertaak afgerond").waitFor();
  await button(b,"Eigen badkamertaak").waitFor({state:"detached"});
  assert.equal(await picker(a).inputValue(),"legacy-badkamer");
  assert.equal(await physical(a).getByText(/voor je plant/).count(),0);
  await physical(a).getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await button(b,"Eigen badkamertaak").waitFor();
  await physical(a).getByRole("button",{name:"Sluiten",exact:true}).click();
  await a.waitForFunction(()=>document.activeElement?.textContent.trim()==="Kamertaken");
  const creation=async (title, evidence, customLabel)=>{
    await a.getByRole("button",{name:"Taak",exact:true}).click();
    const sheet=a.getByRole("dialog",{name:"Taak toevoegen",exact:true});
    await sheet.getByText("Eigen taak",{exact:true}).click();
    await sheet.getByLabel("Taaknaam",{exact:true}).fill(title);
    await sheet.getByLabel("Kamer",{exact:true}).selectOption("legacy-keuken");
    if (customLabel) {
      await sheet.getByLabel("Voorwerp",{exact:true}).selectOption("custom");
      await sheet.getByLabel("Naam voorwerp",{exact:true}).fill(customLabel);
    }
    if (evidence && dir) await a.screenshot({path: dir + "/taken-" + evidence + ".png"});
    await sheet.getByRole("button",{name:"Eigen taak opslaan",exact:true}).click();
    await sheet.waitFor({state:"detached"});
  };
  await a.context().setOffline(true);
  await creation("Afwasmachine uitruimen","eigen-auto-360");
  await a.getByText(/1 wachtend/).waitFor();
  const receipt=a.waitForResponse(response=>response.url().endsWith("/api/v1/actions") &&
    response.request().postDataJSON()?.Kind==="createCustomTask");
  await a.context().setOffline(false);
  const accepted=await receipt;
  assert.equal(accepted.status(),200,JSON.stringify(accepted.request().postDataJSON()));
  await a.getByText(/1 wachtend/).waitFor({state:"detached"});
  await creation("Vaatwasser schoonmaken");
  await creation("Kraan afnemen","eigen-handmatig-360","Spoelhoek");
  await physical(b).getByRole("button",{name:"Sluiten",exact:true}).click();
  await button(b,"Kamertaken").click();
  await picker(b).selectOption("Keuken");
  const group=physical(b).locator(".roomScene").getByRole("button",{name:/^Vaatwasser(?: · 2|, 2 open beurten)$/});
  await group.click();
  const groupedTasks=physical(b).locator(".roomWork");
  await groupedTasks.getByRole("button",{name:/^Afwasmachine uitruimen/}).waitFor();
  await groupedTasks.getByRole("button",{name:/^Vaatwasser schoonmaken/}).waitFor();
  await physical(b).locator(".roomObjectChips").getByRole("button",{name:"Spoelhoek · 1",exact:true}).waitFor();
  await shot(b,"eigen-groep-400");
  await groupedTasks.getByRole("button",{name:/^Afwasmachine uitruimen/}).click();
  await button(b,"Afronden").click();
  await physical(b).getByText("Afwasmachine uitruimen afgerond").waitFor();
  await physical(b).getByRole("button",{name:"Ongedaan maken",exact:true}).click();
  await b.reload();
  await button(b,"Kamertaken").click();
  await picker(b).selectOption("Keuken");
  await group.click();
  await groupedTasks.getByRole("button",{name:/^Afwasmachine uitruimen/}).waitFor();
  await groupedTasks.getByRole("button",{name:/^Vaatwasser schoonmaken/}).waitFor();
  console.log("OK echte kamers zonder spel, kamerkeuze, toetsenbordfocus, twee bewoners, offline, SSE en undo");
} finally {
  await browser.close();
}

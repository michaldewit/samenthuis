// A fresh synthetic database is created by tests/server.sh. Only the clock
// fixtures are changed here. All opt-ins, acknowledgements and restores use UI.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { chromium, devices, webkit } from "../web/node_modules/playwright/index.mjs";

assert.equal(process.env.ST_ORIGIN, "http://127.0.0.1:18080");
assert.match(process.env.ST_DB || "", /\/tmp\.[A-Za-z0-9]+\/live\.db$/);
const iphone = process.env.PROJECT === "iphone";
const output = process.env.ST_GROWTH_IMAGES;
if (output) await mkdir(output, { recursive: true });
const browser = await (iphone ? webkit : chromium).launch({
  executablePath: !iphone && !process.env.CI ? process.env.CHROMIUM : undefined,
});
const clockFixture = (stage) => execFileSync("python3", ["-c", `
import sqlite3, sys
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
now = datetime.now(ZoneInfo("Europe/Amsterdam"))
d = sqlite3.connect(sys.argv[1])
if sys.argv[2] == "critical":
    d.execute("update growth_preference set personal_since=? where seat=1", (int((now-timedelta(days=20)).timestamp()*1000),))
    for i in range(3, 13):
        due = now-timedelta(days=i)
        d.execute("""insert into occurrence (id,schedule_id,original_day,slot,due_at,planned,assigned,snapshot)
            select ?, 'T01', ?, ?, ?, id, id, '{"minutes":8}' from member where seat=1""",
            (f"archive-fixture-{i}", due.date().isoformat(), f"proef-{i}", int(due.timestamp()*1000)))
    d.execute("update home set rev=rev+1")
else:
    d.execute("update plant_archive_warning set acknowledged_at=? where seat=1", (int((now-timedelta(hours=49)).timestamp()*1000),))
d.commit()
`, process.env.ST_DB, stage]);

try {
  const page = await browser.newPage({ ...devices[iphone ? "iPhone 15" : "Pixel 7"], reducedMotion:"reduce" });
  page.setDefaultTimeout(12000);
  await page.setViewportSize({ width:360, height:850 });
  const snapshot = () => page.evaluate(async () => (await fetch("/api/v1/snapshot")).json());
  const screenshot = (name) => output && page.screenshot({ path:join(output,"plantarchief-"+name+".png"),scale:"css" });
  const entry = () => page.getByRole("button",{name:/^Onze vensterbank/}).tap();
  await page.goto(process.env.ST_ORIGIN);
  await page.getByLabel("Naam",{exact:true}).fill("Ada");
  await page.getByLabel("Wachtwoord").fill("synthetisch-Ada!");
  await page.getByRole("button",{name:"Aanmelden",exact:true}).tap();
  await page.getByLabel("Beheer, Ada").tap();
  await page.getByText("Plantconditie en de kat",{exact:true}).tap();
  await page.getByRole("button",{name:"Conditie van mijn plant",exact:true}).tap();
  await page.getByRole("button",{name:"Conditie van mijn plant",exact:true,pressed:true}).waitFor();
  const preference = {name:"Archief voor mijn plant",exact:true};
  assert.equal(await page.getByRole("button",preference).getAttribute("aria-pressed"),"false");
  await page.getByRole("button",preference).tap();
  await page.getByRole("button",{...preference,pressed:true}).waitFor();
  clockFixture("critical");
  await page.reload();
  await entry();
  const warning = page.getByRole("button",{name:"Start 48 uur herstelruimte",exact:true});
  await warning.tap();
  await page.getByText(/^Herstelperiode tot/).waitFor();
  assert.equal(await page.getByRole("button",{name:"Bevestig opslaan in het archief"}).count(), 0);
  const current = (await snapshot()).garden.Climate.PersonalArchive;
  assert.equal(current.Until-current.Acknowledged,48*60*60*1000);
  await screenshot("waarschuwing");
  await Promise.all([
    page.waitForResponse(r=>r.url().endsWith("/sync-observation") && r.status()===204,{timeout:35000}),
    page.evaluate(() => window.dispatchEvent(new Event("focus"))),
  ]);
  clockFixture("ready");
  await page.reload();
  await entry();
  await page.getByRole("button",{name:"Bevestig opslaan in het archief",exact:true}).tap();
  await page.locator(".plantCondition[data-vitality=dead]").waitFor();
  await screenshot("vensterbank");
  assert.ok((await snapshot()).garden.Book.ArchiveHistory.some(row=>row.Seat===1&&!row.RestoredAt));
  await page.getByRole("button",{name:"Plantenboek",exact:true}).tap();
  await page.getByText("Herbarium",{exact:true}).tap();
  await page.getByText("Tijdelijk in het archief",{exact:true}).waitFor();
  await screenshot("herbarium");
  await page.getByRole("button",{name:"Herstel deze plant",exact:true}).tap();
  await page.getByText(/^Hersteld op/).waitFor();
  const garden = (await snapshot()).garden;
  assert.equal(garden.Climate.Personal.Score,100);
  assert.equal(garden.Book.ArchiveHistory.length,1);
  assert.ok(garden.Book.ArchiveHistory[0].RestoredAt);
  console.log("OK bestaand proefhuishouden, waarschuwing, archief, herbarium en kosteloos herstel");
} finally {
  await browser.close();
}

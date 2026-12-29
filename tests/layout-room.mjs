import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "../web/node_modules/playwright/index.mjs";
import { signInFixture } from "./fixture-login.mjs";

const origin = process.env.ST_ORIGIN;
assert.equal(origin, "http://127.0.0.1:18080");
assert.match(process.env.ST_DB, /\/tmp\.[A-Za-z0-9]+\/live\.db$/);
execFileSync("python3", ["-c", `
import sqlite3, sys
with sqlite3.connect(sys.argv[1]) as db:
    db.execute("update task set enabled=0")
    db.execute("delete from occurrence where id<>'start'")
    db.execute("update household_room set name='Woonkamer aan het raam' where legacy_key='woonkamer'")
    db.execute("insert into household_room(id,floor_id,kind,name,position) values('tweede','verdieping','slaapkamer','Slaapkamer straatzijde',3)")
    db.execute("update household_room set archived=1 where legacy_key='tuin'")
`, process.env.ST_DB]);

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const button = (page, name) => page.getByRole("button", { name, exact: true });
try {
  for (const [name, width] of [["Ada", 360], ["Bo", 400]]) {
    const page = await browser.newPage({ viewport: { width, height: 850 }, reducedMotion: "reduce" });
    await page.goto(origin);
    await signInFixture(page, name);
    await button(page, "Kamertaken").click();
    const chooser = page.getByRole("combobox", { name: "Ruimte" });
    assert.equal(await chooser.getByRole("option", { name: "Tuin", exact: true }).count(), 0);
    assert.equal(await chooser.getByRole("option", { name: "Woonkamer aan het raam" }).getAttribute("value"), "legacy-woonkamer");
    await chooser.selectOption("tweede");
    await page.getByText("Geen open taken in deze ruimte.", { exact: true }).waitFor();
    await chooser.selectOption("legacy-keuken");
    await page.locator(".roomWork summary").click();
    await button(page, "Vaatwasser uitruimen").click();
    await page.getByRole("dialog", { name: "Vaatwasser uitruimen" }).waitFor();
    await page.keyboard.press("Escape");
    assert.equal(await chooser.inputValue(), "legacy-keuken");
    await page.close();
  }
  console.log("OK physical room picker, second bedroom, retired room and task origin");
} finally {
  await browser.close();
}

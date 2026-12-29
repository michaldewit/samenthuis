import assert from "node:assert/strict";

let lastLogin = -Infinity;

// Keep browser fixtures within the real household-wide login limit.
export async function signInFixture(page, name) {
  await page.getByLabel("Naam", {exact:true}).fill(name);
  await page.getByLabel("Wachtwoord").fill("synthetisch-" + name + "!");
  const wait = lastLogin + 1050 - performance.now();
  if (wait > 0) await new Promise(resolve=>setTimeout(resolve, wait));
  const [response] = await Promise.all([
    page.waitForResponse(response=>response.url().endsWith("/api/v1/session") &&
      response.request().method()==="POST"),
    page.getByRole("button",{name:"Aanmelden",exact:true}).click(),
  ]);
  lastLogin = performance.now();
  assert.equal(response.status(),200,"Aanmelden van " + name);
}

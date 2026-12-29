import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const base = process.env.BASE || "http://localhost:4173";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const logs = [];
  p.setDefaultTimeout(8000);
  await p.route("**/api/engagement", (r) => {
    logs.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  await p.route("**/api/traffic", (r) => r.fulfill({ status: 204 }));
  await p.route("**/api/calls", (r) => {
    assert.equal(r.request().method(), "GET");
    return r.fulfill({ json: { slots: [Date.now() + 86400000] } });
  });
  await p.goto(base + "/review/?trade=plumbing&utm_source=bulko");
  await p.locator('a[href="/preview/?demo=plumbing"]').first().click();
  assert.equal(await p.getByLabel("Industry").inputValue(), "Plumbing");
  assert.match(await p.locator("#wish").inputValue(), /routine plumbing/);
  await p.locator("#wish").fill("Never log this test phrase");
  await p.locator(".askLeft .oppGo").click();
  await p.locator(".callTimes button").first().click();
  await p.waitForTimeout(250);
  const last = logs.at(-1);
  assert.equal(last.source, "email");
  assert.equal(last.entry, "plumbing");
  assert.equal(last.page, "preview");
  assert.equal(last.sid, logs[0].sid);
  assert.equal(last.browser, logs[0].browser);
  assert.deepEqual(last.trail, ["book", "calendar", "time"]);
  assert(!JSON.stringify(logs).includes("Never log"));
  await p.goto(base + "/concept/barber/");
  await p.locator(".demohead a").last().click();
  assert.equal(await p.getByLabel("Industry").inputValue(), "Barbershops");
  await p.goto(base + "/examples/paint.html");
  await p.locator("footer a[href*='demo=paint']").click();
  assert.equal(await p.getByLabel("Industry").inputValue(), "Painting");
  const a = "a".repeat(32),
    b = "b".repeat(32);
  const tagged =
    base + "/review/?trade=garden&utm_source=bulko&utm_campaign=outreach#b=";
  await p.goto(tagged + a);
  await p.waitForLoadState("networkidle");
  assert.equal(logs.at(-1).business, a);
  assert(!p.url().includes(a));
  const firstID = logs.at(-1).sid;
  await p.locator('.trial a[href*="demo=garden"]').first().click();
  await p.waitForLoadState("networkidle");
  assert.equal(logs.at(-1).business, a);
  assert.equal(logs.at(-1).sid, firstID);
  await p.goto(base + "/work/");
  await p.waitForLoadState("networkidle");
  assert.equal(logs.at(-1).business, undefined);
  await p.goto(tagged + b);
  await p.waitForLoadState("networkidle");
  assert.equal(logs.at(-1).business, b);
  assert.notEqual(logs.at(-1).sid, firstID);
  await p.goto(base + "/work/?utm_source=bulko&utm_campaign=outreach");
  await p.waitForLoadState("networkidle");
  assert.equal(logs.at(-1).business, undefined);
  await p.goto(base + "/privacy/#measurement");
  await p.getByRole("button", { name: /Exclude this browser/ }).click();
  const n = logs.length;
  await p.goto(base + "/work/");
  await p.waitForLoadState("networkidle");
  assert.equal(logs.length, n);
  console.log("Demo handoff, private inputs, actions and opt-out passed");
} finally {
  await browser.close();
}

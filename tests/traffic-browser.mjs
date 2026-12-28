import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(9000);
  const base = process.env.BASE || "http://localhost:4173",
    events = [];
  await p.route("**/api/traffic", (r) => {
    events.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  let saved;
  await p.route("**/api/inquiry", (r) => {
    saved = r.request().postDataJSON();
    return r.fulfill({ status: 201, json: { reference: "TEST-REF" } });
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await p.goto(
    base + "/review/?trade=garden&utm_source=bulko&utm_campaign=fix",
  );
  await p.locator("form").first().waitFor({ state: "attached" });
  await p.waitForLoadState("networkidle");
  await p.goto(base + "/start/?live=1");
  await p.locator("[name=company]").fill("Test Business");
  await click("Build my preview");
  await click("Get more quote requests");
  await click("Review my project");
  await p.locator("[name=email]").fill("test@example.com");
  await click("Request my proposal");
  await p.getByText("Reference TEST-REF").waitFor();
  assert.deepEqual(
    events.map((e) => e.event),
    ["visit", "visit", "open", "goal", "design", "review"],
  );
  assert.ok(
    events.every(
      (e) =>
        e.source === "email" &&
        e.campaign === "fix" &&
        e.entry === "garden" &&
        e.sid === saved.visit.sid,
    ),
  );
  assert.ok(!JSON.stringify(events).includes("Test Business"));
  await p.goto(base + "/billing/");
  await p.waitForLoadState("networkidle");
  assert.equal(events.length, 6);
  console.log(
    "Tagged landing → preview → request and private page exclusion passed",
  );
} finally {
  await browser.close();
}

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const base = process.env.BASE || "http://localhost:4173";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: "reduce",
  });
  const errors = [],
    events = [],
    requests = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(8000);
  await p.route("**/api/traffic", (r) => {
    events.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });
  await p.route("**/api/inquiry", (r) => {
    requests.push(r.request().postDataJSON());
    return requests.length === 1
      ? r.fulfill({ status: 503, json: {} })
      : r.fulfill({ status: 201, json: { reference: "TEST-PLAN" } });
  });
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const see = async (name) => {
    await p.evaluate(() => document.fonts.ready);
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    fs.mkdirSync(".local", { recursive: true });
    await p.screenshot({
      path: ".local/opp-" + name + ".jpg",
      fullPage: true,
      quality: 86,
    });
  };
  await p.goto(base + "/preview/?utm_source=bulko&utm_campaign=preview");
  await p.locator(".oppField").waitFor();
  const pick = (name) =>
    p.getByLabel("Industry", { exact: true }).selectOption(name);
  const text = (s) => p.locator(s).innerText();
  const lift = () => text(".oppResult strong");
  const fill = (name, v) => p.getByLabel(name, { exact: true }).fill(v);
  await see("desktop");
  assert.equal(await lift(), "+3");
  assert.equal(await text(".base strong"), "37.5%");
  assert.equal(await text(".target strong"), "45%");
  assert.equal(await text(".peer strong"), "42%");
  await click("Request form");
  assert.equal(await p.locator(".oppBars .peer,[name=email]").count(), 0);
  await click("Phone calls");
  await click("Search ads");
  assert.equal(await text(".peer strong"), "6.42%");
  await see("ads");
  await click("Quotes won");
  assert.equal(await text(".peer strong"), "50%");
  await click("Appointments");
  await fill("Incoming calls", "100");
  await fill("Calls booked", "25");
  assert.equal(await lift(), "+5");
  await p.getByRole("slider").press("Home");
  assert.equal(await lift(), "+0");
  await p.getByRole("slider").press("End");
  await fill("Calls booked", "90");
  assert.equal(await lift(), "+10");
  await fill("Incoming calls", "0");
  assert(
    await p.getByRole("button", { name: "See what to change" }).isDisabled(),
  );
  await fill("Incoming calls", "100");
  await fill("Calls booked", "0");
  assert.equal(await lift(), "+0");
  await pick("Salons");
  assert.equal(await text(".peer strong"), "30%");
  assert.equal(await lift(), "+20");
  await pick("Online retail");
  assert.equal(await text(".peer strong"), "1.5%");
  assert.equal(await lift(), "+4");
  await p.setViewportSize({ width: 360, height: 780 });
  for (const name of await p.locator(".oppField option").allTextContents()) {
    await pick(name);
    for (const option of await p.locator(".oppChoices button").all()) {
      await option.click();
      assert(!/NaN|undefined/.test(await text(".oppWrap")));
    }
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name,
    );
  }
  await pick("Landscaping");
  await see("phone");
  await fill("Incoming calls", "100");
  await fill("Calls booked", "25");
  await click("See what to change");
  assert.match(await text(".oppInfo"), /ZIP code/);
  await click("Edit numbers");
  assert.equal(await lift(), "+5");
  await click("Live calendar");
  await fill("Inquiries", "100");
  await fill("Booked visits", "25");
  await click("See what to change");
  assert.match(await text(".oppInfo"), /waitlist/);
  await see("plan");
  await p.setViewportSize({ width: 1366, height: 768 });
  await see("proposal");
  await p.locator(".oppValue summary").click();
  await fill("Share becoming paid jobs (%)", "40");
  await fill("Profit per job ($)", "137");
  assert.match(await text(".oppValue"), /\$274 extra profit/);
  await see("value");
  await fill("Your email", "private@example.org");
  await fill("Website · optional", "example.org/?token=erase");
  assert.equal(requests.length, 0);
  await click("Request my proposal");
  await p.getByRole("alert").waitFor();
  await click("Request my proposal");
  await p.getByText("Reference TEST-PLAN").waitFor();
  assert.equal(requests[1].website, "https://example.org/");
  assert.match(requests[1].notes, /100 · Booked visits 25/);
  assert.match(requests[1].notes, /waitlist/);
  assert(!JSON.stringify(requests[1]).includes("137"));
  assert.deepEqual(
    events.map((e) => e.event),
    ["visit", "open", "goal", "design", "review"],
  );
  assert(!JSON.stringify(events).includes("private@example.org"));
  assert.deepEqual(errors, []);
  console.log(
    "Industry comparison, caps, responsive layout, analytics, simulated failure and proposal receipt passed",
  );
} finally {
  await browser.close();
}

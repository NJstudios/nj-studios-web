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
  await p.route("**/api/engagement", (r) => r.fulfill({ status: 204 }));
  await p.route("**/api/traffic", (r) => {
    events.push(r.request().postDataJSON());
    return r.fulfill({ status: 204 });
  });

  const slots = Array.from({ length: 8 }, (_, i) =>
    Date.UTC(2027, 0, 4, 17, i * 15),
  );
  await p.route("**/api/calls", (r) => {
    if (r.request().method() === "GET") return r.fulfill({ json: { slots } });
    const data = r.request().postDataJSON();
    requests.push(data);
    if (data.cancel) return r.fulfill({ json: { cancelled: true } });
    if (requests.length === 1) {
      slots.shift();
      return r.fulfill({ status: 409, json: { msg: "Choose again" } });
    }
    return r.fulfill({
      status: 201,
      json: { reference: "TEST-PLAN", slot: data.slot, manage: "a".repeat(36) },
    });
  });
  await p.route("**/api/inquiry", (r) => r.abort());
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

  const compare = () => click("Compare my numbers");
  const close = () => click("Back to my request");
  await compare();
  await see("compare");
  assert.equal(await lift(), "+3");
  assert.equal(await text(".base strong"), "37.5%");
  assert.equal(await text(".target strong"), "45%");
  assert.equal(await text(".peer strong"), "42%");
  await click("Request form");
  assert.equal(await p.locator(".oppBars .peer,[name=email]").count(), 0);
  await click("Phone calls");
  await close();
  await click("Get more leads");
  await compare();
  assert.equal(await text(".peer strong"), "6.42%");
  await close();
  await click("Win more quotes");
  await compare();
  assert.equal(await text(".peer strong"), "50%");
  await close();
  await click("Book more visits");
  await compare();
  await fill("Incoming calls", "100");
  await fill("Calls booked", "25");
  assert.equal(await lift(), "+5");
  await p.getByRole("slider").press("Home");
  assert.equal(await lift(), "+0");
  await p.getByRole("slider").press("End");
  await fill("Calls booked", "90");
  assert.equal(await lift(), "+10");
  await fill("Incoming calls", "0");
  await p.getByRole("alert").waitFor();
  await fill("Incoming calls", "100");
  await fill("Calls booked", "0");
  assert.equal(await lift(), "+0");
  await close();
  await pick("Salons");
  await compare();
  assert.equal(await text(".peer strong"), "30%");
  assert.equal(await lift(), "+20");
  await close();
  await pick("Online retail");
  await compare();
  assert.equal(await text(".peer strong"), "1.5%");
  assert.equal(await lift(), "+4");
  await close();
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

  await compare();
  await fill("Incoming calls", "100");
  await fill("Calls booked", "25");
  assert.match(await text(".oppInfo"), /ZIP code/);
  await click("Live calendar");
  await fill("Inquiries", "100");
  await fill("Booked visits", "25");
  assert.match(await text(".oppInfo"), /waitlist/);
  await p.locator(".oppValue summary").click();
  await fill("Share becoming paid jobs (%)", "40");
  await fill("Profit per job ($)", "137");
  assert.match(await text(".oppValue"), /\$274 extra profit/);
  await close();
  await click("Something else");
  assert(
    await p.getByRole("button", { name: "Book a free call" }).isDisabled(),
  );
  await p.locator("#wish").fill("I need recurring visits");
  await click("Book more visits");
  await click("Book a free call");
  await click("Edit request");
  assert.equal(
    await p.locator("#wish").inputValue(),
    "I need recurring visits",
  );
  await click("Book a free call");
  await click("12:00 PM");
  await see("timephone");
  await p.setViewportSize({ width: 1366, height: 768 });
  await see("time");
  await fill("Your name", "Studio Test");
  await fill("Email", "private@example.org");
  await fill("Callback number", "4045550100");
  await click("Confirm my call");
  await p.getByRole("alert").waitFor();
  assert(await p.getByRole("button", { name: "Confirm my call" }).isDisabled());
  await click("12:15 PM");
  await click("Confirm my call");
  await p.getByText("Reference TEST-PLAN").waitFor();
  assert.match(await text(".callReceipt"), /\(404\) 555-0100/);
  assert.equal(await text(".callWhen time"), "12:15 PM – 12:30 PM EST");
  await see("confirmed");
  await p.setViewportSize({width:390,height:844});
  await see("confirmed-phone");
  await p.setViewportSize({width:320,height:568});
  await see("confirmed-small");
  await p.setViewportSize({ width: 1366, height: 768 });
  assert.match(requests[1].scenario, /100 · Booked visits 25/);
  assert.equal(requests[1].message, "I need recurring visits");
  assert(!requests[1].scenario.includes("137"));
  const file = decodeURIComponent(
    await p.getByText("Add to calendar").getAttribute("href"),
  ).replaceAll("\r\n ", "");
  assert(
    file.includes("DTSTART:20270104T171500Z") &&
      file.includes("DTEND:20270104T173000Z"),
  );
  assert(file.includes("#cancel="));
  await p.getByText("Cancel appointment").click();
  await click("Cancel my call");
  await p.getByText("Call cancelled.").waitFor();
  assert.deepEqual(
    events.map((e) => e.event),
    ["visit", "open", "goal", "design", "review"],
  );
  assert(!JSON.stringify(events).includes("private@example.org"));
  assert.deepEqual(errors, []);
  console.log(
    "Goals, benchmarks, mobile calendar, conflict recovery, privacy, event download and cancellation passed",
  );
} finally {
  await browser.close();
}

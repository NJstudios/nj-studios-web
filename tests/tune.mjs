import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { inspectSite } from "../worker/preview.js";
const domain = "cherokeelandscaping.com";
const fixture =
  '<title>Paving, Grading, Milling &amp; Trucking in Gaffney, SC | Cherokee Landscaping</title><meta name="description" content="Paving, grading, asphalt milling and trucking in Gaffney, SC."><meta property="og:image" content="/assets/hero.webp"><h1>Paving the Carolinas.<br>Family owned since 1965.</h1><p>Paving, grading, asphalt milling and trucking</p><a href="tel:+18644906383">Call</a><a>Request a Quote</a>';
const scan = await inspectSite(
  new Request("https://madebybrim.com/api/preview", {
    method: "POST",
    headers: {
      origin: "https://madebybrim.com",
      "content-type": "application/json",
    },
    body: JSON.stringify({ website: domain }),
  }),
  async (url) =>
    url.startsWith("https://cloudflare-dns.com/")
      ? Response.json({
          Status: 0,
          Answer: [{ type: 1, data: "93.184.216.34" }],
        })
      : new Response(fixture, { headers: { "content-type": "text/html" } }),
);
const data = await scan.json();
assert.equal(data.category, "build");
assert.equal(data.insights.brand, "Cherokee Landscaping");
assert.deepEqual(data.insights.services, [
  "Paving",
  "Grading",
  "Asphalt milling",
  "Trucking",
]);
assert.equal(data.insights.image, "https://" + domain + "/assets/hero.webp");
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 1370, height: 830 } });
  p.setDefaultTimeout(7000);
  const base = process.env.BASE || "http://localhost:4173";
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  if (!process.env.REAL_SCAN) {
    await p.route("**/api/preview", (r) => r.fulfill({ json: data }));
    await p.route("https://" + domain + "/**", (r) =>
      r.fulfill({
        contentType: "image/svg+xml",
        body: '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800"><rect width="100%" height="100%" fill="grey"/></svg>',
      }),
    );
  }
  let request;
  await p.route("**/api/inquiry", (r) => {
    request = r.request().postDataJSON();
    return r.fulfill({ status: 201, json: { reference: "DAD01234" } });
  });
  await p.goto(base + "/");
  await p.getByRole("link", { name: "Preview my website" }).click();
  await p.getByRole("button", { name: "Build my preview" }).waitFor();
  assert.equal(await p.locator("[name=email]").count(), 0);
  await p.locator("[name=website]").fill(domain);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Build my preview");
  await click("Get more quote requests");
  const mini = p.frameLocator("iframe[title^=Personalized]");
  await mini.getByText("Cherokee Landscaping", { exact: true }).waitFor();
  await mini.getByText(/Paving the Carolinas/).waitFor();
  await mini.locator(".draftB>img").evaluate((img) => img.decode());
  await p.waitForTimeout(450);
  await p.screenshot({ path: ".local/scanned.png" });
  const id = await mini.locator("body").evaluate(() => performance.timeOrigin);
  await p.locator("textarea").fill("Lead with grading, more calls, blue");
  await mini.getByText(/Grading in Gaffney/).waitFor();
  await mini.getByText(/Call us/).waitFor();
  assert.equal(await p.getByLabel("Accent color").inputValue(), "#408aff");
  await click("Editorial");
  await p.locator(".tuneB summary").click();
  await p.getByLabel("Headline").fill("Our work starts with solid ground.");
  await mini.getByText("Our work starts with solid ground.").waitFor();
  assert.equal(
    id,
    await mini.locator("body").evaluate(() => performance.timeOrigin),
  );
  await p.screenshot({ path: ".local/edited.png", fullPage: true });
  await click("Explore preview");
  await p
    .frameLocator("iframe[title^=Explore]")
    .getByText("Our work starts with solid ground.")
    .waitFor();
  await p.keyboard.press("Escape");
  await p.setViewportSize({ width: 390, height: 844 });
  await p.waitForTimeout(150);
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await p.screenshot({ path: ".local/tuned-mobile.png", fullPage: true });
  await click("Review my project");
  await p.locator("[name=email]").fill("sample@example.com");
  await click("Request my proposal");
  await p.getByText("Reference DAD01234").waitFor();
  assert.equal(request.company, "Cherokee Landscaping");
  assert.match(
    request.notes,
    /Editorial.*408aff.*solid ground.*Call us.*Grading/,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

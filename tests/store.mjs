import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.BASE || "http://localhost:4173";
const b = await chromium.launch({ channel: "chrome" });
const errors = [];
try {
  const p = await b.newPage();
  p.setDefaultTimeout(8500);
  p.on("pageerror", (e) => errors.push(e.message));
  let submissions = 0;
  p.on("request", (r) => {
    if (r.method() !== "POST") return;
    // Hosted previews can run a Cloudflare browser check before any interaction.
    const url = new URL(r.url());
    if(url.origin===new URL(base).origin&&url.pathname==="/api/engagement")return;
    if(url.origin===new URL(base).origin && url.pathname==='/api/traffic'){
      assert.equal(r.postDataJSON().event,'visit');
      assert.deepEqual(Object.keys(r.postDataJSON()).sort(),['campaign','entry','event','sid','source']);
      return;
    }
    if (process.env.BASE && url.origin === new URL(base).origin &&
        url.pathname.startsWith("/cdn-cgi/challenge-platform/")) return;
    submissions++;
  });
  const choice = (name) => p.getByRole("button", { name, exact: true });
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [820, 960],
    [1280, 780],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(base + "/concept/shop#item-1");
    const d = p.locator("dialog");
    await d.waitFor();
    await p.evaluate(() => document.fonts.ready);
    assert.equal(await d.locator("h2").innerText(), "Field watch");
    assert.ok(
      await d.evaluate(
        (d) =>
          d.scrollHeight <= d.clientHeight + 1 &&
          d.scrollWidth <= d.clientWidth + 1,
      ),
      "watch viewport " + width,
    );
    await p.keyboard.press("Escape");
    await d.waitFor({ state: "hidden" });
  }
  await choice("Next product").click();
  await p.locator(".spotlabel a").click();
  await p.locator("dialog select").selectOption({ index: 1 });
  await choice("Add to bag · $95").click();
  await choice("Increase Field watch").click();
  await p.getByText("$190", { exact: true }).first().waitFor();
  await p.reload();
  await choice("Bag (2)").click();
  await choice("Decrease Field watch").click();
  await choice("Checkout").click();
  await choice("Simulate order · $101").waitFor();
  await p.locator("dialog select").selectOption("1");
  await choice("Simulate order · $95").click();
  await p.getByRole("status").waitFor();
  await choice("Done").click();
  await choice("Bag (0)").waitFor();
  await p.goto(base + "/concept/journal");
  await p.locator(".shelf a").first().click();
  await choice("Save story").click();
  await p.keyboard.press("Escape");
  await choice("Saved (1)").click();
  assert.equal(await p.locator(".shelf a").count(), 1);
  for (const [i, trade] of [
    "wash",
    "garden",
    "detail",
    "hvac",
    "barber",
  ].entries()) {
    await p.setViewportSize({
      width: [320, 390, 740, 1024, 1440][i],
      height: 830,
    });
    await p.goto(base + "/review?trade=" + trade);
    await p.evaluate(() => document.fonts.ready);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      trade + " overflow",
    );
    await choice("See the owner view").click();
    await p.locator(".previewpaper dl").waitFor();
    await choice("Try again").click();
    await choice("See the owner view").waitFor();
  }
  assert.equal(submissions, 0);
  if (!process.env.BASE) {
    for (const [name, value] of Object.entries({
      name: "Test",
      company: "Example QA",
      website: "https://example.com",
      email: "demo" + Date.now() + "@example.com",
    }))
      await p.locator(".ask [name=" + name + "]").fill(value);
    await choice("Request my free review").click();
    await p.getByText("Request received").waitFor();
    assert.equal(submissions, 1);
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}

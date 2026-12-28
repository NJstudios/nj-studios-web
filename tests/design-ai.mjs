import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(7500);
  const requests = [];
  p.on("request", (r) => requests.push(r.url()));
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const calls = [];
  await p.route("**/api/design", async (r) => {
    const payload = r.request().postDataJSON();
    calls.push(payload);
    if (payload.note === "Bold, orange")
      return r.fulfill({ json: { patch: {} } });
    if (payload.note.includes("slow"))
      await new Promise((done) => setTimeout(done, 500));
    await r.fulfill({
      json: {
        patch: {
          direction: "luxury magazine",
          layout: "Editorial",
          font: "serif",
          accent: "#ffaa00",
          headline: "<img src=x>",
          image: "https://example.com/photo.png",
          unknown: "ignored",
          subtitle: "Built for local families.",
        },
      },
    });
  });
  let saved;
  await p.route("**/api/inquiry", (r) => {
    saved = r.request().postDataJSON();
    return r.fulfill({ status: 201, json: { reference: "AI000001" } });
  });
  await p.goto((process.env.BASE || "http://localhost:4173") + "/start/?live=1");
  await p.locator("[name=company]").fill("Acme Builders");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Build my preview");
  await click("Get more quote requests");
  await click("Website design");
  const f = p.frameLocator("iframe[title^=Personalized]");
  await f.getByText("Acme Builders").waitFor();
  const input = p.locator("textarea");
  await input.fill(
    "Give it a luxury style, lime buttons on the top right. Write a headline and subtitle.",
  );
  await click("Apply changes");
  // The automatic edit can finish before the manual click, especially on mobile.
  await p.getByText(/Updated|Your preview is up to date/).waitFor();
  await f
    .locator(
      '[data-layout="Editorial"] section[data-row=top] [data-align=right]',
    )
    .waitFor();
  assert.equal(await p.getByLabel("Accent color").inputValue(), "#c2fa38");
  assert.equal(
    await f
      .locator("h1")
      .innerText()
      .then((x) => x.includes("img")),
    false,
  );
  await f.getByText("Built for local families.").waitFor();
  assert.ok(
    !requests.some(
      (r) =>
        r.includes("example.com/photo") ||
        r.includes("huggingface.co") ||
        r.endsWith(".wasm"),
    ),
  );
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click("Undo changes");
  const minimal = p.getByRole("switch", { name: "Simple" });
  await minimal.click();
  await f.locator('[data-simple="yes"]').waitFor();
  await minimal.click();
  await f.locator('[data-simple="no"]').waitFor();
  await f.locator('[data-layout="Bold"]').waitFor();
  await input.fill("a slow luxury design");
  await click("Apply changes");
  await input.fill("Bold, orange");
  await p.waitForTimeout(650);
  assert.equal(await f.locator(".draftB").getAttribute("data-layout"), "Bold");
  await input.fill("Give it a magazine style and write a subtitle");
  await f.getByText("Built for local families.").waitFor();
  assert.ok(calls.length >= 3);
  assert.deepEqual(Object.keys(calls[0]).sort(), [
    "city",
    "goal",
    "kind",
    "note",
    "topics",
  ]);
  assert.ok(!JSON.stringify(calls).includes("Acme Builders"));
  await click("Review my project");
  await p.locator("[name=email]").fill("test@example.com");
  await click("Request my proposal");
  await p.getByText("Reference AI000001").waitFor();
  assert.ok(
    saved.notes.includes("Built for local families.") &&
      saved.notes.includes("serif"),
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

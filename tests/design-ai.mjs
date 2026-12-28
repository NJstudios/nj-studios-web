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
  await p.addInitScript(() => {
    Object.defineProperty(window, "LanguageModel", {
      value: {
        availability: async () => "available",
        create: async () => ({
          prompt: async (text) => {
            if (text.includes("slow"))
              await new Promise((r) => setTimeout(r, 500));
            return JSON.stringify({
              direction: "luxury magazine",
              layout: "Editorial",
              font: "serif",
              accent: "#ffaa00",
              position: "bottom left",
              headline: "<img src=x>",
              image: "https://example.com/photo.png",
              unknown: "ignored",
              subtitle: "Built for local families.",
            });
          },
          destroy: () => {},
        }),
      },
    });
  });
  let saved;
  await p.route("**/api/inquiry", (r) => {
    saved = r.request().postDataJSON();
    return r.fulfill({ status: 201, json: { reference: "AI000001" } });
  });
  await p.goto((process.env.BASE || "http://localhost:4173") + "/preview/");
  await p.locator("[name=company]").fill("Acme Builders");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Build my preview");
  await click("Get more quote requests");
  const f = p.frameLocator("iframe[title^=Personalized]");
  await f.getByText("Acme Builders").waitFor();
  const input = p.locator("textarea");
  await input.fill(
    "Give it a luxury style, lime buttons on the top right. Write a headline and subtitle.",
  );
  await click("Apply changes");
  await p.getByText(/Updated/).waitFor();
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
  await click("Apply changes");
  await f.getByText("Built for local families.").waitFor();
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

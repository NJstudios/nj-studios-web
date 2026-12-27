import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(4500);
  const base = process.env.BASE || "http://localhost:4173";
  let errors = [];
  p.on("pageerror", (err) => errors.push(err.message));
  async function open(path, w = 1440) {
    await p.setViewportSize({ width: w, height: 950 });
    await p.goto(base + path);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(450);
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path + " overflows " + w,
    );
  }
  for (let w of [1440, 820, 390]) {
    await open("/", w);
    await p.screenshot({ path: ".local/home" + w + ".jpg" });
  }
  await p.getByText("Preview", { exact: true }).first().click();
  await p.getByText("Mobile", { exact: true }).click();
  assert.ok(await p.locator("iframe.mobile").count());
  for (let key of ["detail", "garden", "barber"]) {
    await open("/concept/" + key, 390);
    await p.locator(".call").click();
    if (key === "detail")
      await p
        .locator("form input[type=text],form input:not([type])")
        .first()
        .fill("Sample")
        .catch(() => {});
    await p.locator("form .btn").click();
    await p.getByRole("status").waitFor();
  }
  await open("/pricing");
  await p.getByText("Six-month minimum $474. Twelve months $948", {exact:false}).waitFor();
  await p.locator("input[type=checkbox]").check();
  await p.getByText("$350 setup", { exact: false }).waitFor();
  await p.locator(".panel select").nth(1).selectOption("1");
  await p.getByText("$504 due at kickoff including selected extras. Six-month minimum $899. Twelve months $1,373", {exact:false}).waitFor();
  await p.locator(".panel a[href*='package=']").first().click();
  await p.waitForFunction(()=>document.querySelector("textarea")?.value.includes("Extra pages: 1"),null,{timeout:12000});
  assert.equal(await p.locator("select[name=project]").inputValue(),"Launch website");
  assert.equal(await p.locator("select[name=budget]").inputValue(),"$79 · Launch ($474 minimum)");
  await open("/pricing",390);
  await p.locator(".panel select").first().selectOption({label:"Website Plus"});
  await p.getByText("$1,995 for setup", {exact:false}).waitFor();
  await p.locator(".panel select").first().selectOption({label:"Single website fix"});
  await p.getByText("$99 once · no subscription").waitFor();
  await p.locator(".panel a[href*='package=']").first().click();
  // The static form appears before the query-aware browser render.
  await p.waitForFunction(()=>document.querySelector("select[name=project]")?.value==="Single website fix",null,{timeout:12000});
  assert.equal(await p.locator("select[name=project]").inputValue(),"Single website fix");
  assert.equal(await p.locator("select[name=budget]").inputValue(),"$99 · single fix");
  await open("/start");
  await p.locator("form button").click();
  assert.ok(await p.locator(":invalid").count());
  if (!process.env.BASE) {
    for (const [field, value] of Object.entries({
      name: "QA",
      company: "NJ Test",
      email: "qa" + Date.now() + "@example.com",
      notes: "Local smoke test",
    }))
      await p.locator("[name=" + field + "]").fill(value);
    await p.locator("form button").click();
    await p.getByRole("status").waitFor();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

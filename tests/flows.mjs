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
  await p.getByRole("button",{name:"Preview APEX"}).click();
  await p.setViewportSize({ width: 1280, height: 900 });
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

  await open("/offers");
  await p.getByText("$76.01 less per month").waitFor();
  await p.getByRole("button", { name: "See plans & sources" }).click();
  await p.getByText("Wise Guys").waitFor();
  await p.keyboard.press("Escape");
  await p.getByRole("button", { name: "Break-even" }).click();
  await p.getByText("$450.01 left after the fee").waitFor();
  await p.getByRole("button", { name: "One fix" }).click();
  await p.getByText("$480.01 left after the fee").waitFor();
  await p.getByRole("link", { name: "Start a project" }).click();
  await p.getByRole("button", { name: "Customize my preview instead" }).click();
  assert.ok(await p.locator(":invalid").count());
  for (const [field, value] of Object.entries({
    company: "Example",
    email: "test@example.com",
  }))
    await p.locator("[name=" + field + "]").fill(value);
  await p.getByRole("button", { name: "Customize my preview instead" }).click();
  await p.getByRole("button", { name: "Improve one thing" }).click();
  await p.getByRole("button", { name: "Review my project" }).click();
  assert.equal(await p.locator("select[name=project]").inputValue(), "0");
  // Run both submit paths without sending a real lead, even against a hosted build.
  const requests = [];
  await p.route("**/api/inquiry", async route => {
    requests.push(route.request().postDataJSON());
    await route.fulfill({ status:201, json:{ reference:"DAD01234" } });
  });
  await p.getByRole("button", { name: "Request my proposal" }).click();
  await p.getByText("Reference DAD01234").waitFor();
  await open("/start/",390);
  await p.locator("[name=email]").fill("test@example.com");
  await p.getByRole("button", { name: "Request a free preview" }).click();
  await p.getByText("Reference DAD01234").waitFor();
  assert.equal(requests.length,2);
  assert.equal(requests[1].project,"Preview request");
  assert.equal(requests[1].email,"test@example.com");
  assert.ok(requests[1].timeline && requests[1].company);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

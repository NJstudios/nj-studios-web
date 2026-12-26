import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import sharp from "sharp";
fs.mkdirSync(".local", { recursive: true });
const b = await chromium.launch({ channel: "chrome" });
try {
  const base = process.env.BASE || "http://localhost:4173";
  const errors = [];
  await Promise.all(
    [390, 820, 1440].map(async (width) => {
      const p = await b.newPage({ viewport: { width, height: 900 } });
      p.setDefaultTimeout(5500);
      p.on("pageerror", (err) => errors.push(err.message));
      let thumbs = [];
      for (let [i, path] of [
        "detail",
        "garden",
        "barber",
        "shop",
        "cafe",
        "photo",
        "build",
        "journal",
        "/studioos",
        "/work",
        "/services",
        "/about",
        "/pricing",
        "/start",
        "/studio/",
        "/studio/#contractor",
        "/studio/#finance",
      ].entries()) {
        await p.goto(base + (path.startsWith("/") ? path : "/concept/" + path));
        await p.evaluate(() => document.fonts.ready);
        await p.waitForTimeout(240);
        if (
          !(await p.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ))
        )
          errors.push(path + " overflow " + width);
        if (i < 9) {
          let shot = await p.screenshot();
          thumbs.push({
            input: await sharp(shot)
              .resize(width === 390 ? 155 : 330, 240, { fit: "contain" })
              .png()
              .toBuffer(),
            left: (i % 3) * (width === 390 ? 155 : 330),
            top: Math.floor(i / 3) * 240,
          });
        }
        if (i < 8) await p.locator(".scene img").first().waitFor();
        if (i >= 14) {
          assert.match(await p.locator("body").innerText(), /simulat|demo/i);
          continue;
        }
        if (i < 3 || i > 7 || width === 820) continue;
        if (i === 7) await p.locator("[type=search]").fill("river");
        await p.locator(".shelf a").first().click();
        await p.locator("dialog").waitFor();
        if (i === 3 || i === 4) {
          await p.locator("dialog select").selectOption({ index: 1 });
          await p.locator("dialog form button").click();
          await p.getByText("Checkout", { exact: true }).click();
        } else await p.locator("dialog").getByRole("button",{name:i===7?"Subscribe":i===6?"Request a quote":"Book a shoot",exact:true}).click();
        if (i === 5 || i === 6)
          await p.locator("dialog textarea").fill("Test site");
        await p.locator("dialog form button.btn").click();
        await p.getByRole("status").waitFor();
      }
      await sharp({
        create: {
          width: width === 390 ? 465 : 990,
          height: 720,
          channels: 3,
          background: "#eee",
        },
      })
        .composite(thumbs)
        .jpeg()
        .toFile(".local/demo" + width + ".jpg");
    }),
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}

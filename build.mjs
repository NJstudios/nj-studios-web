import fs from "node:fs";
fs.mkdirSync("dist/server", { recursive: true });
fs.cpSync("worker/index.js", "dist/server/index.js");
fs.cpSync(".openai/hosting.json", "dist/.openai/hosting.json");
fs.cpSync("drizzle", "dist/.openai/drizzle", { recursive: true });
let html = fs.readFileSync("dist/client/index.html", "utf8");

import { renderToString } from "react-dom/server";
import { page, sites } from "./.local/render/main.js";
for (const path of [
  "",
  "work",
  "about",
  "pricing",
  "services",
  "contact",
  "review",
  "start",
  "studioos",
  ...sites.map((x) => "concept/" + x.key),
]) {
  const site = sites.find((s) => "concept/" + s.key === path);
  const title = site
    ? site.name + " · " + site.industry + " concept"
    : path === "studioos"
      ? "StudioOS"
      : path.charAt(0).toUpperCase() + path.slice(1);
  const escapeHtml = (x) =>
    x
      .replaceAll("&", "&amp;")
      .replaceAll('"', "&quot;")
      .replaceAll("<", "&lt;");
  const dir = "dist/client/" + path;
  const content = renderToString(page("/" + path));
  let doc = html.replace(
    '<div id="root"></div>',
    () => '<div id="root">' + content + "</div>",
  );
  if (title)
    doc = doc.replace("<title>", "<title>" + escapeHtml(title) + " · ");
  if (site)
    doc = doc
      .replace(
        /name="description"\s+content="[^"]+"/,
        'name="description" content="' +
          escapeHtml(
            site.tag +
              " by " +
              site.name +
              ". Interactive design concept. All actions simulated.",
          ) +
          '"',
      )
      .replace("/social.png", "/p" + site.photo + ".jpg");
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(dir + "/index.html", doc);
}

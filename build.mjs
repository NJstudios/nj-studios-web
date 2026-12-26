import fs from "node:fs";
fs.mkdirSync("dist/server", { recursive: true });
fs.cpSync("worker/index.js", "dist/server/index.js");
fs.cpSync(".openai/hosting.json", "dist/.openai/hosting.json");
fs.cpSync("drizzle", "dist/.openai/drizzle", { recursive: true });
let html = fs.readFileSync("dist/client/index.html", "utf8");
for (let path of [
  "work",
  "about",
  "pricing",
  "services",
  "contact",
  "start",
  "studioos",
  ...[
    "detail",
    "garden",
    "barber",
    "journal",
    "shop",
    "photo",
    "cafe",
    "build",
  ].map((x) => "concept/" + x),
]) {
  fs.mkdirSync("dist/client/" + path, { recursive: true });
  fs.writeFileSync(
    "dist/client/" + path + "/index.html",
    html.replace(
      "<title>",
      "<title>" + path.split("/").pop().toUpperCase() + " · ",
    ),
  );
}

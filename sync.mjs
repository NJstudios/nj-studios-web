// Run only from the development checkout with a freshly built public demo.
import fs from "node:fs";
const root = "../studio-os/";
const source = root + "dist/";
const files = fs.readdirSync(source, { recursive: true, withFileTypes: true });
for (const f of files) {
  if (!f.isFile()) continue;
  if (!/\.(css|woff2|js|html)$/.test(f.name)) throw Error("Unexpected asset");
  if (
    !f.name.endsWith("woff2") &&
    /Fort Lauderdale|Mountain Ridge Detailing|\/api\/|127\.0\.0\.1|Love Landscape Group|Emergency reserve|Spring funding|owner-key|inbox.pem/i.test(
      fs.readFileSync(f.parentPath + "/" + f.name, "utf8"),
    )
  )
    throw Error("Private reference in " + f.name);
}
if (!files.some((f) => f.name.endsWith(".js")))
  throw Error("Missing public demo");
fs.cpSync(source, "public/studio", { recursive: true });
for (let [file, n] of [
  ["desktop", 1440],
  ["mobile", 390],
])
  fs.copyFileSync(
    root + "proof/studio" + n + ".png",
    "public/" + file + ".png",
  );

for(const f of ['public/studio/index.html',...fs.readdirSync('public/studio/assets').filter(n=>n.endsWith('.js')).map(n=>'public/studio/assets/'+n)])fs.writeFileSync(f,fs.readFileSync(f,'utf8').replaceAll('StudioOS','Growth'));

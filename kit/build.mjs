import fs from "node:fs";
import path from "node:path";
const c = JSON.parse(
  fs.readFileSync(process.argv[2] || "kit/example.json", "utf8"),
);
const input = path.resolve(process.argv[3] || "public");
const output = path.resolve(".local/client-preview");
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
function url(v) {
  const u = new URL(v);
  if (u.protocol !== "https:") throw Error("Use HTTPS");
  return esc(u.href);
}
function asset(x) {
  if (!/^[\w.-]+\.(png|webp|jpg|svg|avif)$/i.test(x))
    throw Error("Invalid image name");
  fs.copyFileSync(path.join(input, x), path.join(output, x));
  return esc(x);
}
if (
  !c.name ||
  !c.title ||
  !c.services?.length ||
  !c.sections.includes("contact") ||
  ![c.color, c.accent].every((x) => /^#[a-f0-9]{6}$/i.test(x)) ||
  !/^[a-z ,\-]+$/i.test(c.font)
)
  throw Error("Check content, CSS colors and font");
if (!c.concept && (!c.integrations.form || c.domain.includes(".test")))
  throw Error("Configure an approved inquiry endpoint and domain first");
fs.mkdirSync(output, { recursive: true });
const integrations = c.integrations;
const services =
  '<section id="services"><h2>Services</h2><div>' +
  c.services
    .map(
      (s) =>
        '<article><img alt="" src="' +
        asset(s.image) +
        '"><h3>' +
        esc(s.title) +
        "</h3><p>" +
        esc(s.detail) +
        "</p><b>" +
        esc(s.price) +
        "</b></article>",
    )
    .join("") +
  "</div></section>";
const contact =
  '<section id="contact"><h2>' +
  esc(c.cta) +
  "</h2><p>" +
  esc(c.location) +
  " · " +
  esc(c.hours) +
  "</p><p>" +
  esc(c.phone) +
  " · " +
  esc(c.email) +
  "</p>" +
  c.socials
    .map((x) => '<a href="' + url(x.url) + '">' + esc(x.label) + "</a>")
    .join(" ") +
  (c.concept
    ? "<p>Concept preview · Contact and bookings disabled</p>"
    : '<form action="' +
      url(integrations.form) +
      '" method="post"><label>Email<input type="email" name="email" required></label><label>Request<textarea name="message" required maxlength="1400"></textarea></label><button>Send request</button></form>') +
  "</section>";
const nav = c.sections
  .map((x) => '<a href="#' + esc(x) + '">' + esc(x) + "</a>")
  .join(" ");
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(c.title)}</title><meta name="description" content="${esc(c.summary)}"><link rel="canonical" href="${url(c.domain)}">${c.concept ? '<meta name="robots" content="noindex">' : integrations.analytics ? '<script defer src="' + url(integrations.analytics) + '"></script>' : ""}
<style>*{box-sizing:border-box}body{margin:0;font:18px/1.5 system-ui;color:${c.color}}header{display:flex;align-items:center;gap:1em;flex-wrap:wrap;padding:1em 6%}a{color:inherit;text-transform:capitalize}header img{width:36px}header b{margin-right:auto;font-size:1.5em}main{padding:12vh 6%;color:white;background:linear-gradient(90deg,#000b,#0003),url("${asset(c.image)}") center/cover}main p{max-width:40ch;font-size:1.2em}h1,h2,h3{font-family:${c.font};font-weight:400;line-height:1.04;letter-spacing:-.04em;margin:.35em 0}h1{font-size:clamp(3em,8vw,8em);max-width:14ch}h2{font-size:3em}h3{font-size:2em}section{padding:5vh 6%}div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:28px}article img{width:100%;aspect-ratio:1.8;object-fit:cover}#contact{background:${c.color};color:white}main a,button{display:inline-block;padding:14px 28px;background:${c.accent};color:#121212;border:0;text-decoration:none;border-radius:40px;font:inherit}input,textarea{display:block;width:min(100%,520px);padding:14px;margin-bottom:16px}</style>
<header><img src="${asset(c.logo)}" alt=""><b>${esc(c.name)}</b>${nav}</header><main><h1>${esc(c.hero)}</h1><p>${esc(c.summary)}</p><a href="${!c.concept && integrations.booking ? url(integrations.booking) : "#contact"}">${esc(c.cta)}</a></main>${c.sections.map((x) => ({ services, contact })[x] || "").join("")}</html>`;
fs.writeFileSync(path.join(output, "index.html"), html);
console.log("Preview in " + output);

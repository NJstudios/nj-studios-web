import fs from "node:fs";
fs.mkdirSync("dist/server", { recursive: true });
fs.writeFileSync(
  "dist/server/index.js",
  fs
    .readFileSync("worker/index.js", "utf8")
    .replace("import {recordTraffic,trafficReport,trafficLabels,saveTraffic} from './traffic.js'",()=>fs.readFileSync("worker/traffic.js","utf8"))
    .replace("import {calendarSync} from './calendar-sync.js'",()=>fs.readFileSync("worker/calendar-sync.js","utf8"))
    .replace("import {callCalendar} from './calls.js'",()=>fs.readFileSync("worker/calls.js","utf8"))
    .replace("import {design} from './design.js'",()=>fs.readFileSync("worker/design.js","utf8"))
    .replace("import {commerce} from './commerce.js'",()=>fs.readFileSync("worker/commerce.js","utf8"))
    .replace("import {inspectSite} from './preview.js'", () =>
      fs.readFileSync("worker/preview.js", "utf8"),
    ),
);
fs.cpSync(".openai/hosting.json", "dist/.openai/hosting.json");
fs.cpSync("drizzle", "dist/.openai/drizzle", { recursive: true });
// Static interactive demos share the same privacy switches and first-party measurements.
import { stripTypeScriptTypes } from "node:module";
const activityModule=stripTypeScriptTypes(fs.readFileSync("src/traffic.ts","utf8"));
fs.writeFileSync("dist/client/examples/activity.js",activityModule+"\nstartTraffic(location.pathname);");
for(const name of ["paint","detail","buffet"]){
  const file="dist/client/examples/"+name+".html";
  fs.writeFileSync(file,fs.readFileSync(file,"utf8").replace("/src/measureExamples.ts","/examples/activity.js"));
}
let html = fs.readFileSync("dist/client/index.html", "utf8");

import { renderToString } from "react-dom/server";
import { page, sites } from "./.local/render/main.js";
for (const path of [
  "",
  "work",
  "payment","billing","offer","delivery",
  "privacy",
  "terms",
  "offers",
  "showcase",
  "growth",
  "about",
  "pricing",
  "services",
  "contact",
  "review",
  "start",
  "preview",
  "studioos",
  ...sites.map((x) => "concept/" + x.key),
]) {
  const site = sites.find((s) => "concept/" + s.key === path);
  const title = site
    ? site.name + " · " + site.industry + " concept"
    : path === "studioos" || path === "growth"
      ? "Growth CRM"
      : path === "preview" ? "Book a free call" : path.charAt(0).toUpperCase() + path.slice(1);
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
  if(!path) doc=doc.replace("<head>",'<head><meta name="google-site-verification" content="_WX78Uxt30VYNEcHIUqCBLJ9noV30S9D_Az2k81Zx1s" />')
  if (["payment","billing","offer","delivery"].includes(path)) doc=doc.replace("<head>",'<head><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">')
  if (title)
    doc = doc.replace("<title>", "<title>" + escapeHtml(title) + " · ");
  const primary =
    {
      about: "",
      work: "",
      pricing: "offers",
      services: "offers",
      studioos: "growth",
      contact: "start",
    }[path] ?? path;
  const canonical = "https://madebybrim.com/" + (primary ? primary + "/" : "");
  const description = {
    showcase: "Try three interactive website demos for painting, catering and mobile detailing. Get a free website preview from Brim.",
    offers:
      "Compare Brim’s website plans, a $19.99 single fix and local pricing. See how many new customers would cover your investment.",
    growth:
      "Explore Growth CRM with interactive sales charts, project tracking and invoices using fictional sample records.",
    preview: "Tell Noah what your website should do. Choose a time for a free 15-minute call with Brim.",
    start:
      "Preview a direction for your business website. Request a custom scope from Noah Morris in Atlanta with no payment today.",
    review:
      "Try a quote request for a service business, then see what the owner receives. Ask Noah for a free website review.",
    privacy:
      "How Brim handles public website previews, inquiries and contact information.",
    terms:
      "Brim website terms, project estimates, payment plans and cancellation.",
  }[primary];
  if (description)
    doc = doc.replace(
      /name="description"\s+content="[^"]+"/,
      'name="description" content="' + escapeHtml(description) + '"',
    );
  doc = doc.replace(
    "</head>",
    '<link rel="canonical" href="' +
      canonical +
      '"/><meta property="og:url" content="' +
      canonical +
      '"/></head>',
  );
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

const paths = [
  "",
  "offers/",
  "showcase/",
  "growth/",
  "start/",
  "preview/",
  "review/",
  "privacy/",
  "terms/",
  ...sites.map((s) => "concept/" + s.key + "/"),
];
fs.writeFileSync(
  "dist/client/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    paths
      .map(
        (path) => "<url><loc>https://madebybrim.com/" + path + "</loc></url>",
      )
      .join("") +
    "</urlset>",
);
fs.writeFileSync(
  "dist/client/robots.txt",
  "User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: https://madebybrim.com/sitemap.xml\n",
);

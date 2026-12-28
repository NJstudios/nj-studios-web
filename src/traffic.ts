type Visit = {
  sid: string;
  source: string;
  campaign: string;
  entry: string;
  last: number;
};
const storeKey = "brim-visit-v1";
let enabled = false,
  current: Visit | undefined;
const tags = [
  "launch",
  "fix",
  "website",
  "local",
  "preview",
  "referral",
  "outreach",
  "social",
  "search",
  "demo",
  "followup",
];
const domains: Record<string, string> = {
  "google.com": "google",
  "bing.com": "bing",
  "duckduckgo.com": "duckduckgo",
  "yahoo.com": "yahoo",
  "facebook.com": "facebook",
  "fb.com": "facebook",
  "instagram.com": "instagram",
  "linkedin.com": "linkedin",
  "lnkd.in": "linkedin",
  "nextdoor.com": "nextdoor",
  "youtube.com": "youtube",
  "youtu.be": "youtube",
  "tiktok.com": "tiktok",
  "reddit.com": "reddit",
  "x.com": "x",
  "twitter.com": "x",
  "t.co": "x",
  "fiverr.com": "fiverr",
  "chatgpt.com": "chatgpt",
  "mail.google.com": "email",
  "outlook.live.com": "email",
};
function context() {
  const q = new URLSearchParams(location.search);
  const tag = q.get("utm_source")?.toLowerCase();
  const label = q.get("utm_campaign")?.toLowerCase();
  const campaign = label ? (tags.includes(label) ? label : "other") : "none";
  const host = document.referrer ? new URL(document.referrer).hostname : "";
  const ref =
    host && host !== location.hostname && !host.endsWith(".madebybrim.com");
  const source = tag
    ? tag === "bulko"
      ? "email"
      : [
            ...Object.values(domains),
            "email",
            "qr",
            "partner",
            "referral",
          ].includes(tag)
        ? tag
        : "other"
    : ref
      ? Object.entries(domains)
          .sort(([a], [b]) => b.length - a.length)
          .find(([h]) => host === h || host.endsWith("." + h))?.[1] ||
        "referral"
      : "direct";
  const path = location.pathname.split("/").filter(Boolean);
  const trade = q.get("trade") || "";
  const entry =
    path[0] === "review" &&
    [
      "detail",
      "garden",
      "barber",
      "shop",
      "cafe",
      "photo",
      "build",
      "wash",
      "hvac",
      "roof","tree","plumbing","electric","clean","event","project","wrap",
    ].includes(trade)
      ? trade
      : path[0] === "concept"
        ? path[1]
        : ["offers", "pricing", "services"].includes(path[0])
          ? "offers"
          : path[0] === "contact"
            ? "start"
            : path[0] === "studioos"
              ? "growth"
              : path[0] === "about"
                ? "home"
                : path[0] || "home";
  return { source, campaign, entry, newSource: !!(ref || tag || label) };
}
function session() {
  const now = Date.now();
  if (!current || now - current.last > 1800000) {
    const { source, campaign, entry } = context();
    current = { sid: crypto.randomUUID(), source, campaign, entry, last: now };
  }
  current.last = now;
  try {
    sessionStorage.setItem(storeKey, JSON.stringify(current));
  } catch {}
  return current;
}
export function visitInfo() {
  if (!enabled) return;
  try {
    const { source, entry, campaign, sid } = session();
    return { source, entry, campaign, sid };
  } catch {
    return;
  }
}
export function track(event: string) {
  const visit = visitInfo();
  if (!visit) return;
  void fetch("/api/traffic", {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
    headers: { "Content-Type": "application/json", "X-Brim-Visit": "1" },
    body: JSON.stringify({ ...visit, event }),
  }).catch(() => {});
}
export function startTraffic(path: string) {
  if (
    window.top !== window ||
    ["/offer", "/billing", "/payment", "/delivery"].includes(path) ||
    location.hash.startsWith("#preview=") ||
    location.hash.startsWith("#cancel=") ||
    new URLSearchParams(location.search).has("sample") ||
    navigator.doNotTrack === "1" ||
    Reflect.get(navigator, "globalPrivacyControl")
  )
    return;
  try {
    const { source, campaign, newSource } = context();
    const previous = JSON.parse(sessionStorage.getItem(storeKey) || "null");
    if (
      previous &&
      Date.now() - previous.last < 1800000 &&
      (!newSource ||
        (source === previous.source && campaign === previous.campaign))
    )
      current = previous;
  } catch {}
  enabled = true;
  track("visit");
  if (location.hostname === "madebybrim.com") {
    const script = document.createElement("script");
    script.type = "module";
    script.src = "https://static.cloudflareinsights.com/beacon.min.js";
    script.setAttribute(
      "data-cf-beacon",
      JSON.stringify({ token: "359a3be2506c4940ace2f7b96c1624dc" }),
    );
    document.head.appendChild(script);
  }
}

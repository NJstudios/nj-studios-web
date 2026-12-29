type Visit = {
  sid: string;
  source: string;
  campaign: string;
  entry: string;
  last: number;
  business?: string;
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
      "roof",
      "tree",
      "plumbing",
      "electric",
      "clean",
      "event",
      "project",
      "wrap",
    ].includes(trade)
      ? trade
      : path[0] === "examples"
        ? path[1]?.split(".")[0] || "examples"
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
    excluded() ||
    location.hash === "#measurement" ||
    path.startsWith("/demo/") ||
    ["/offer", "/billing", "/payment", "/delivery"].includes(path) ||
    location.hash.startsWith("#preview=") ||
    location.hash.startsWith("#cancel=") ||
    new URLSearchParams(location.search).has("sample") ||
    navigator.doNotTrack === "1" ||
    Reflect.get(navigator, "globalPrivacyControl")
  )
    return;
  // A link identifies an invitation, never an authenticated person. Keep it out of
  // the landing page request and remove it from the address bar before loading the beacon.
  const incoming = location.hash.match(/^#b=([a-f0-9]{32})$/)?.[1];
  const tagged = location.hash.startsWith("#b=");
  if (tagged) {
    try {
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    } catch {}
  }
  window.addEventListener("hashchange", () => {
    if (location.hash.startsWith("#b=")) location.reload();
  });
  try {
    const { source, campaign, newSource } = context();
    const previous = JSON.parse(sessionStorage.getItem(storeKey) || "null");
    const internal =
      document.referrer &&
      new URL(document.referrer).origin === location.origin;
    const reload =
      (
        performance.getEntriesByType(
          "navigation",
        )[0] as PerformanceNavigationTiming
      )?.type === "reload";
    if (
      previous &&
      !tagged &&
      (!previous.business || (!newSource && internal) || reload) &&
      Date.now() - previous.last < 1800000 &&
      (!newSource ||
        (source === previous.source && campaign === previous.campaign))
    )
      current = previous;
  } catch {}
  if (incoming) {
    const { source, entry, campaign } = context();
    current = {
      sid: crypto.randomUUID(),
      source,
      entry,
      campaign,
      last: Date.now(),
      business: incoming,
    };
  }
  enabled = true;
  track("visit");
  try {
    observe();
  } catch {}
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

const offKey = "brim-measurement-off";
const browserKey = "brim-browser";
const pulseKey = "brim-activity";
export function excluded() {
  try {
    return localStorage.getItem(offKey) === "1";
  } catch {
    return false;
  }
}
export function excludeHere(value: boolean) {
  try {
    if (value) localStorage.setItem(offKey, "1");
    else localStorage.removeItem(offKey);
    localStorage.removeItem(browserKey);
    sessionStorage.removeItem(storeKey);
    sessionStorage.removeItem(pulseKey);
    if (value) enabled = false;
    return true;
  } catch {
    return false;
  }
}
function browserToken() {
  try {
    const old = JSON.parse(localStorage.getItem(browserKey) || "null");
    if (old?.expires > Date.now()) return old.id as string;
    const id = crypto.randomUUID();
    localStorage.setItem(
      browserKey,
      JSON.stringify({ id, expires: Date.now() + 30 * 86400000 }),
    );
    return id;
  } catch {
    return null;
  }
}
// Static categories only. Never read button text, field values, query strings or link fragments.
function clickName(el: Element) {
  const target = el.closest<HTMLElement>(
    "a,button,summary,select,[role=button],video",
  );
  if (!target) return;
  if (target.dataset.measure) return target.dataset.measure;
  if (target instanceof HTMLAnchorElement) {
    if (target.download) return "download";
    const parts = target.pathname.split("/").filter(Boolean);
    if (parts[0] === "examples") return parts[1]?.split(".")[0] || "demo";
    return (
      (
        {
          preview: "book",
          services: "pricing",
          offers: "pricing",
          pricing: "pricing",
          start: "editor",
          review: "demo",
          showcase: "video",
          work: "work",
          growth: "growth",
          concept: "open",
          contact: "contact",
          privacy: "privacy",
          terms: "terms",
        } as Record<string, string>
      )[parts[0]] || (!parts.length ? "home" : "other")
    );
  }
  const items = [
    [".orb", "menu"],
    ["[aria-label='Next concept']", "next"],
    ["[aria-label='Previous concept']", "previous"],
    [".tileB,.trades", "demo"],
    [".previewpaper form,#desk,#showOwner", "owner"],
    [".callTimes", "time"],
    [".callDates", "day"],
    [".callBack", "back"],
    [".oppForm .oppGo", "confirm"],
    [".askLeft .oppGo", "calendar"],
    [".oppChoices", "goal"],
    [".oppField", "industry"],
    [".askCalc", "compare"],
    [".oppReset", "reset"],
    [".close,[data-close]", "close"],
    [".ask form button", "send"],
    ["video", "video"],
    ["summary", "more"],
    [".device", "style"],
    [".previewpaper", "reset"],
  ];
  return (
    items.find(
      ([selector]) => target.matches(selector) || target.closest(selector),
    )?.[1] ||
    (location.pathname.startsWith("/examples/") ||
    location.pathname.startsWith("/concept/")
      ? "simulate"
      : "other")
  );
}
function observe() {
  const page = context().entry;
  const fresh = (sid: string) => ({
    sid,
    seq: 0,
    ms: 0,
    signal: false,
    clicks: {} as Record<string, number>,
    trail: [] as string[],
  });
  function read(sid: string) {
    try {
      const stored = JSON.parse(sessionStorage.getItem(pulseKey) || "null");
      if (stored?.sid === sid) return stored as ReturnType<typeof fresh>;
    } catch {}
    return fresh(sid);
  }
  let data = read(session().sid);
  let last = performance.now(),
    lastInput = last,
    focused = document.hasFocus() && !document.hidden;
  let published = -1,
    pending = false;
  function tick() {
    const now = performance.now();
    if (focused)
      data.ms += Math.max(0, Math.min(now, lastInput + 30000) - last);
    last = now;
  }
  function flush(force = false) {
    tick();
    const seconds = Math.min(86400, Math.floor(data.ms / 1000));
    if (!enabled || excluded() || (!force && !pending && published === seconds))
      return;
    const info = visitInfo();
    if (!info) return;
    if (info.sid !== data.sid) data = fresh(info.sid);
    data.seq++;
    try {
      sessionStorage.setItem(pulseKey, JSON.stringify(data));
    } catch {}
    published = seconds;
    pending = false;
    const { seq, clicks, signal, trail } = data;
    void fetch("/api/engagement", {
      method: "POST",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      keepalive: true,
      headers: { "Content-Type": "application/json", "X-Brim-Visit": "1" },
      body: JSON.stringify({
        ...info,
        business: current?.business,
        browser: browserToken(),
        page,
        seq,
        clicks,
        signal,
        trail,
        seconds: Math.min(86400, Math.floor(data.ms / 1000)),
      }),
    }).catch(() => {
      pending = true;
    });
  }
  function input(e: Event) {
    if (!e.isTrusted || document.hidden || !enabled) return;
    tick();
    lastInput = last;
    if (current && Date.now() - current.last > 1800000)
      data = fresh(session().sid);
    if (!data.signal) pending = true;
    data.signal = true;
    if (e.type === "click" && e.target instanceof Element) {
      const name = clickName(e.target);
      if (!name) return;
      data.clicks[name] = Math.min(999, (data.clicks[name] || 0) + 1);
      data.trail = [...data.trail.slice(-17), name];
      flush(true);
    }
  }
  for (const ev of ["click", "wheel", "touchmove", "keydown", "pointerdown"])
    document.addEventListener(ev, input, { capture: true, passive: true });
  function focusChange() {
    tick();
    focused = document.hasFocus() && !document.hidden;
    if (focused) lastInput = last;
    else flush();
  }
  window.addEventListener("focus", focusChange);
  window.addEventListener("blur", focusChange);
  document.addEventListener("visibilitychange", focusChange);
  window.addEventListener("pagehide", () => {
    flush();
    focused = false;
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      // Back/forward navigation must not reattach an earlier page to another link.
      try {
        const stored = JSON.parse(sessionStorage.getItem(storeKey) || "null");
        if (stored?.sid !== current?.sid) {
          enabled = false;
          return;
        }
      } catch {}
      data = read(session().sid);
      focusChange();
      flush(true);
    }
  });
  window.addEventListener("storage", (e) => {
    if (e.key === offKey && excluded()) enabled = false;
  });
  flush(true);
  setInterval(() => flush(), 10000);
}

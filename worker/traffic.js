// Accept only coarse labels. No user URLs, form fields, IPs or request IDs.
const trafficGroups = {
  source: [
    "direct",
    "google",
    "bing",
    "duckduckgo",
    "yahoo",
    "facebook",
    "instagram",
    "linkedin",
    "nextdoor",
    "youtube",
    "tiktok",
    "reddit",
    "x",
    "fiverr",
    "referral",
    "email",
    "other",
    "qr",
    "partner",
    "chatgpt",
  ],
  campaign: [
    "none",
    "other",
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
  ],
  entry: [
    "showcase",
    "paint",
    "buffet",
    "examples",
    "home",
    "preview",
    "start",
    "review",
    "offers",
    "work",
    "growth",
    "detail",
    "garden",
    "barber",
    "shop",
    "cafe",
    "photo",
    "build",
    "journal",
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
    "privacy",
    "terms",
  ],
};
const trafficStages = ["visit", "open", "goal", "design", "review"];
const trafficExtras = ["edit", "compare", "expand", "error"];
const trafficWindow = 30 * 86400000;
// Bound bursts at each edge isolate without retaining network identifiers.
let trafficMinute = 0,
  trafficCount = 0;
export function trafficLabels(d) {
  if (
    !d ||
    typeof d !== "object" ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(
      d.sid,
    ) ||
    typeof d.sid !== "string"
  )
    return;
  if (Object.entries(trafficGroups).some(([k, list]) => !list.includes(d[k])))
    return;
  return { sid: d.sid, source: d.source, campaign: d.campaign, entry: d.entry };
}
export async function saveTraffic(db, labels, event, now = Date.now()) {
  const stage =
    event === "booked" || event === "full"
      ? 5
      : Math.max(0, trafficStages.indexOf(event));
  const flags = [...trafficExtras, "full", "quick", "audit"].map((k) =>
    Number(event === k || (event === "booked" && k === "full")),
  );
  await db
    .prepare(
      `INSERT INTO traffic (sid,started,source,campaign,entry,stage,edited,compared,expanded,errors,full,quick,audit,booked)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(sid) DO UPDATE SET booked=max(booked,excluded.booked),stage=max(stage,excluded.stage),edited=max(edited,excluded.edited),
    compared=max(compared,excluded.compared),expanded=max(expanded,excluded.expanded),errors=max(errors,excluded.errors),
    full=max(full,excluded.full),quick=max(quick,excluded.quick),audit=max(audit,excluded.audit)`,
    )
    .bind(
      labels.sid,
      now,
      labels.source,
      labels.campaign,
      labels.entry,
      stage,
      ...flags,
      Number(event === "booked"),
    )
    .run();
  if (event === "visit")
    await db
      .prepare("DELETE FROM traffic WHERE started<?")
      .bind(now - trafficWindow)
      .run();
}
// Only the edge-provided network address is used. No forwarded-for or client supplied ID.
async function trafficTag(key, kind, value) {
  if (!key || !value) return null;
  const enc = new TextEncoder();
  const secret = await crypto.subtle.importKey(
    "raw",
    enc.encode(key),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return Array.from(
    new Uint8Array(
      await crypto.subtle.sign("HMAC", secret, enc.encode(kind + "/" + value)),
    ).slice(0, 16),
    (x) => x.toString(16).padStart(2, "0"),
  ).join("");
}
const allowedClicks = new Set([
  "book",
  "pricing",
  "work",
  "menu",
  "next",
  "previous",
  "demo",
  "simulate",
  "owner",
  "industry",
  "goal",
  "compare",
  "calendar",
  "day",
  "time",
  "details",
  "confirm",
  "back",
  "growth",
  "editor",
  "contact",
  "send",
  "home",
  "other",
  "download",
  "close",
  "video",
  "reset",
  "more",
  "privacy",
  "terms",
  "style",
  "open",
  "paint",
  "detail",
  "buffet",
  "barber",
  "shop",
  "cafe",
  "garden",
  "photo",
  "build",
  "journal",
]);
function cleanSnapshot(d) {
  const { seconds, seq, signal, clicks, trail, page, business } = d;
  if (
    business !== undefined &&
    (typeof business !== "string" || !/^[0-9a-f]{32}$/.test(business))
  )
    return;
  if (
    !Number.isInteger(seconds) ||
    seconds < 0 ||
    seconds > 86400 ||
    !Number.isInteger(seq) ||
    seq < 1 ||
    seq > 100000 ||
    typeof signal !== "boolean" ||
    !clicks ||
    typeof clicks !== "object" ||
    Array.isArray(clicks) ||
    !Array.isArray(trail) ||
    trail.length > 18 ||
    !trafficGroups.entry.includes(page) ||
    trail.some((a) => !allowedClicks.has(a)) ||
    Object.entries(clicks).some(
      ([a, n]) =>
        !allowedClicks.has(a) || !Number.isInteger(n) || n < 1 || n > 999,
    )
  )
    return;
  return JSON.stringify({
    seconds,
    seq,
    signal,
    clicks,
    trail,
    page,
    business,
  });
}
export async function recordTraffic(req, db, key) {
  const pulse = new URL(req.url).pathname === "/api/engagement";
  const limit = pulse ? 2000 : 360;
  const h = req.headers;
  if (
    req.method !== "POST" ||
    h.get("origin") !== new URL(req.url).origin ||
    h.get("content-type") !== "application/json" ||
    !h.has("x-brim-visit") ||
    Number(h.get("content-length")) > limit
  )
    return new Response(null, { status: 403 });
  if (
    h.get("dnt") === "1" ||
    h.get("sec-gpc") === "1" ||
    /safelinks|proofpoint|urlscan|barracuda|mimecast|bot\b|spider|crawler|headless|preview\b|facebookexternalhit|lighthouse|monitoring/i.test(
      h.get("user-agent") || "",
    )
  )
    return new Response(null, { status: 204 });
  const raw = await req.text();
  let d;
  if (raw.length <= limit)
    try {
      d = JSON.parse(raw);
    } catch {}
  const labels = trafficLabels(d);
  if (
    !labels ||
    (!pulse &&
      !trafficStages.includes(d.event) &&
      !trafficExtras.includes(d.event))
  )
    return new Response(null, { status: 400 });
  const minute = Math.floor(Date.now() / 60000);
  if (minute !== trafficMinute) {
    trafficMinute = minute;
    trafficCount = 0;
  }
  if (++trafficCount > 600) return new Response(null, { status: 429 });
  if (pulse) {
    const data = cleanSnapshot(d);
    if (
      !data ||
      !(d.browser === null || trafficLabels({ ...labels, sid: d.browser }))
    )
      return new Response(null, { status: 400 });
    const [browser, network] = await Promise.all([
      trafficTag(key, "browser", d.browser),
      trafficTag(key, "ip", h.get("cf-connecting-ip")),
    ]);
    const now = Date.now();
    await db
      .prepare(
        `INSERT INTO traffic (sid,started,source,campaign,entry,stage,edited,compared,expanded,errors,full,quick,audit,browser,network,activity,seen)
      VALUES (?,?,?,?,?,0,0,0,0,0,0,0,0,?,?,?,?)
      ON CONFLICT(sid) DO UPDATE SET browser=coalesce(browser,excluded.browser),network=coalesce(network,excluded.network),
      activity=excluded.activity,seen=excluded.seen
      WHERE activity IS NULL OR (json_extract(activity,'$.seq') < json_extract(excluded.activity,'$.seq')
        AND json_extract(activity,'$.business') IS json_extract(excluded.activity,'$.business'))`,
      )
      .bind(
        labels.sid,
        now,
        labels.source,
        labels.campaign,
        labels.entry,
        browser,
        network,
        data,
        now,
      )
      .run();
  } else await saveTraffic(db, labels, d.event);
  return new Response(null, { status: 204 });
}
export async function trafficReport(db, now = Date.now(), req, key) {
  const from = now - trafficWindow;
  await db.prepare("DELETE FROM traffic WHERE started<?").bind(from).run();
  const { results } = await db
    .prepare(
      `SELECT CAST((?-started)/86400000 AS INTEGER) AS age,source,campaign,entry,
    count(*) visits,sum(stage>=1) opened,sum(stage>=2) goal,sum(stage>=3) design,sum(stage>=4) review,
    sum(full) AS "full",sum(quick) quick,sum(audit) audit,sum(full OR quick OR audit) leads,
    sum(edited) edited,sum(compared) compared,sum(expanded) expanded,sum(errors) errors
    FROM traffic WHERE started>? GROUP BY age,source,campaign,entry`,
    )
    .bind(now, from)
    .all();
  const owner = await trafficTag(
    key,
    "ip",
    req?.headers.get("cf-connecting-ip"),
  );
  const { results: sessions } = await db
    .prepare(
      `SELECT started,source,campaign,entry,browser,network,seen,activity,booked,(full OR quick OR audit) lead
    FROM traffic WHERE started>? AND activity IS NOT NULL ORDER BY started DESC LIMIT 5001`,
    )
    .bind(from)
    .all();
  const aliases = new Map();
  function alias(x) {
    if (!x) return null;
    if (!aliases.has(x)) aliases.set(x, aliases.size + 1);
    return aliases.get(x);
  }
  const visits = sessions
    .slice(0, 5000)
    .map(({ browser, network, activity, ...rest }) => ({
      ...rest,
      ...JSON.parse(activity),
      browser: alias(browser),
      network: alias(network),
      same: !!owner && network === owner,
    }));
  return Response.json(
    {
      asOf: now,
      rows: results,
      visits,
      networkCheck: !!owner,
      truncated: sessions.length > 5000,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

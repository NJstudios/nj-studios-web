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
    "roof","tree","plumbing","electric","clean","event","project","wrap",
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
    event === "full" ? 5 : Math.max(0, trafficStages.indexOf(event));
  const flags = [...trafficExtras, "full", "quick", "audit"].map((k) =>
    Number(event === k),
  );
  await db
    .prepare(
      `INSERT INTO traffic (sid,started,source,campaign,entry,stage,edited,compared,expanded,errors,full,quick,audit)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(sid) DO UPDATE SET stage=max(stage,excluded.stage),edited=max(edited,excluded.edited),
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
    )
    .run();
  if (event === "visit")
    await db
      .prepare("DELETE FROM traffic WHERE started<?")
      .bind(now - trafficWindow)
      .run();
}
export async function recordTraffic(req, db) {
  const h = req.headers;
  if (
    req.method !== "POST" ||
    h.get("origin") !== new URL(req.url).origin ||
    h.get("content-type") !== "application/json" ||
    !h.has("x-brim-visit") ||
    Number(h.get("content-length")) > 360
  )
    return new Response(null, { status: 403 });
  if (
    /bot\b|spider|crawler|headless|preview\b|facebookexternalhit|lighthouse|monitoring/i.test(
      h.get("user-agent") || "",
    )
  )
    return new Response(null, { status: 204 });
  const raw = await req.text();
  let d;
  if (raw.length <= 360)
    try {
      d = JSON.parse(raw);
    } catch {}
  const labels = trafficLabels(d);
  if (
    !labels ||
    (!trafficStages.includes(d.event) && !trafficExtras.includes(d.event))
  )
    return new Response(null, { status: 400 });
  const minute = Math.floor(Date.now() / 60000);
  if (minute !== trafficMinute) {
    trafficMinute = minute;
    trafficCount = 0;
  }
  if (++trafficCount > 600) return new Response(null, { status: 429 });
  await saveTraffic(db, labels, d.event);
  return new Response(null, { status: 204 });
}
export async function trafficReport(db, now = Date.now()) {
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
  return Response.json(
    { asOf: now, rows: results },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

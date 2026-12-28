// All appointments are UTC instants. Noon Eastern shifts by an hour at DST.
const eastern = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  hour: "2-digit",
  hourCycle: "h23",
});
const callDisplay = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  weekday: "short",
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});
const dayMs = 86400000;
export function callSlots(now) {
  const list = [];
  // Both 16:00 and 17:00 UTC fall on the same Eastern date.
  const start = Math.floor(now / dayMs) * dayMs;
  for (let d = 0; d <= 15; d++) {
    const utc = start + d * dayMs + 16 * 3600000;
    const parts = eastern.formatToParts(utc);
    if (["Sat", "Sun"].includes(parts.find((p) => p.type === "weekday").value))
      continue;
    const hour = Number(parts.find((p) => p.type === "hour").value);
    const noon = utc + (12 - hour) * 3600000;
    for (let i = 0; i < 8; i++) {
      const slot = noon + i * 900000;
      if (slot >= now + dayMs && slot < now + 15 * dayMs) list.push(slot);
    }
  }
  return list;
}
const callJSON = (body, status = 200) =>
  Response.json(body, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
const callConflict = () =>
  callJSON(
    { msg: "That time is no longer available. Pick another time." },
    409,
  );
export async function callCalendar(
  req,
  env,
  ctx,
  { answer, notifyOwner, inquiryRef, trafficLabels, saveTraffic },
) {
  const db = env.DB;
  try {
    if (req.method === "GET") {
      const now = Date.now();
      const taken = await db
        .prepare(
          "SELECT json_extract(brief,'$._call') AS slot FROM inquiries WHERE json_extract(brief,'$._call')>=?",
        )
        .bind(now)
        .all();
      const reserved = new Set(taken.results.map((row) => row.slot));
      return callJSON({
        slots: callSlots(now).filter((slot) => !reserved.has(slot)),
      });
    }
    if (
      req.method !== "POST" ||
      req.headers.get("origin") !== new URL(req.url).origin ||
      req.headers.get("content-type") !== "application/json"
    )
      return answer(403, "Use the Brim calendar.");
    if (Number(req.headers.get("content-length")) > 6000)
      return answer(413, "Please shorten your message.");
    const x = await req.json().catch(() => null);
    if (!x || x.fax || JSON.stringify(x).length > 6000)
      return answer(400, "Check your booking.");
    if (x.cancel) {
      if (typeof x.cancel !== "string" || !/^[a-f0-9-]{36}$/.test(x.cancel))
        return answer(400, "Invalid cancellation link.");
      const now = Date.now();
      const result = await db
        .prepare(
          "UPDATE inquiries SET brief=json_remove(json_set(brief,'$.project','Cancelled call','$._slot',json_extract(brief,'$._call'),'$._cancelled',?,'$._alert','pending','$._attempt',0,'$._tried',0),'$._call','$._manage') WHERE json_extract(brief,'$._manage')=? AND json_extract(brief,'$._call')>?",
        )
        .bind(now, x.cancel, now)
        .run();
      if (!result.meta.changes)
        return answer(
          404,
          "No upcoming call found. It may already be cancelled.",
        );
      await notifyOwner(env, ctx).catch(() => {});
      return callJSON({ cancelled: true });
    }
    const clean = (s, max) =>
      typeof s === "string" && s.length <= max
        ? s.replace(/\s+/g, " ").trim()
        : "";
    const email = clean(x.email, 254).toLowerCase(),
      phone = clean(x.phone, 32),
      name = clean(x.name, 90);
    const goal = clean(x.goal, 110),
      field = clean(x.industry, 70),
      message = clean(x.message, 600),
      scenario = clean(x.scenario, 320);
    if (
      !name ||
      !field ||
      !(message || goal) ||
      !/^[-a-z0-9_+.%']+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email) ||
      !/^[-+0-9(). ]+$/.test(phone) ||
      !/^(\d{7,15})$/.test(phone.replace(/\D/g, ""))
    )
      return answer(400, "Check your name, email, phone and goal.");
    const now = Date.now(),
      slot = x.slot;
    if (!callSlots(now).includes(slot)) return callConflict();
    const id = crypto.randomUUID(),
      manage = crypto.randomUUID();
    const brief = {
      name,
      email,
      phone,
      company: name,
      project: "Intro call",
      style: field,
      timeline: callDisplay.format(slot),
      budget: "Free · 15 min",
      notes: ["Call " + phone, goal, message, scenario]
        .filter(Boolean)
        .join("\n"),
      _call: slot,
      _manage: manage,
      _alert: "pending",
      _attempt: 0,
      _tried: 0,
    };
    // One SQLite write reserves the instant and creates the Fieldbook inquiry.
    const inserted = await db
      .prepare(
        "INSERT INTO inquiries(id,received,email,brief) SELECT ?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM inquiries WHERE json_extract(brief,'$._call')=?) AND (SELECT COUNT(*) FROM inquiries WHERE email=? AND received>?)<3 AND (SELECT COUNT(*) FROM inquiries WHERE received>?)<40",
      )
      .bind(
        id,
        now,
        email,
        JSON.stringify(brief),
        slot,
        email,
        now - 3600000,
        now - 60000,
      )
      .run();
    if (!inserted.meta.changes) {
      if (
        await db
          .prepare(
            "SELECT 1 FROM inquiries WHERE json_extract(brief,'$._call')=?",
          )
          .bind(slot)
          .first()
      )
        return callConflict();
      return answer(429, "Too many requests. Please try later.");
    }
    const labels = trafficLabels(x.visit);
    if (labels) {
      const saved = saveTraffic(db, labels, "booked").catch(() => {});
      if (ctx?.waitUntil) ctx.waitUntil(saved);
      else await saved;
    }
    await notifyOwner(env, ctx).catch(() => {});
    return callJSON({ reference: inquiryRef(id), slot, manage }, 201);
  } catch {
    return answer(
      503,
      "Calendar unavailable. Please email noah@madebybrim.com.",
    );
  }
}

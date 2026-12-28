import {recordTraffic,trafficReport,trafficLabels,saveTraffic} from './traffic.js'
import {calendarSync} from './calendar-sync.js'
import {callCalendar} from './calls.js'
import {design} from './design.js'
import {commerce} from './commerce.js'
import {inspectSite} from './preview.js'
const answer = (status, msg) =>
  Response.json({ msg }, { status, headers: { "Cache-Control": "no-store" } });
const inquiryRef = id => id.slice(0,8).toUpperCase();

// Only send server-generated text to the configured owner. The brief stays private.
export async function ownerAlert(env, row, transport = fetch) {
  const to = env.BRIM_ALERT_TO;
  const ref = inquiryRef(row.id);
  const kind = row.callTime ? "call booked" : row.cancelled ? "call cancelled" : row.project === "Preview request" ? "preview request" : "project request";
  const response = await transport(
    "https://api.cloudflare.com/client/v4/accounts/" + env.BRIM_ALERT_ACCOUNT + "/email/sending/send",
    {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(20000),
      headers: { Authorization: "Bearer " + env.BRIM_ALERT_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: "alerts@madebybrim.com", to,
        subject: "Brim " + kind + " " + ref,
        text: "Hi Noah,\n\n" + (row.callTime ? "A visitor booked a call" : row.cancelled ? "A call was cancelled" : "Brim saved a " + kind) + " at " + new Date(row.received).toISOString() +
          ".\n" + (row.callTime ? "\n15-minute call · " + new Date(row.callTime).toLocaleString("en-US",{timeZone:"America/New_York",timeZoneName:"short"}) + "\n" : "") + "\nOpen Website inbox in Fieldbook to review request " + ref +
          (row.callTime ? " for the callback number." : row.cancelled ? " for details." : " and reply to the business.") + "\n\nBrim",
      }),
    },
  );
  const body = await response.json().catch(() => null);
  if (response.status === 429 || response.status >= 500) return "retry";
  if (!response.ok || body?.success === false) return "failed";
  const result = body?.result;
  if (result?.permanent_bounces?.includes(to)) return "bounced";
  if (!body?.success || !result?.message_id) return "unknown";
  if (result.delivered?.includes(to)) return "delivered";
  return result.queued?.includes(to) ? "queued" : "unknown";
}

// Atomic claim prevents concurrent submissions and Fieldbook reads from double-sending.
// Retry explicit transient rejections only. A timeout can mean delivery already happened.
export async function dispatchAlert(env, transport = fetch) {
  if (!env.BRIM_ALERT_TO || !env.BRIM_ALERT_TOKEN ||
      !/^[a-f0-9]{32}$/i.test(env.BRIM_ALERT_ACCOUNT || "")) return;
  const now = Date.now();
  const row = await env.DB.prepare(`
    UPDATE inquiries SET brief=json_set(brief, '$._alert', 'sending',
      '$._attempt', json_extract(brief, '$._attempt')+1, '$._tried', ?)
    WHERE id=(
      SELECT id FROM inquiries WHERE received>? AND (
        json_extract(brief, '$._alert')='pending' OR
        (json_extract(brief, '$._alert')='retry' AND json_extract(brief,'$._tried')<?)
      ) AND json_extract(brief,'$._attempt') BETWEEN 0 AND 2
      ORDER BY received LIMIT 1
    ) AND (SELECT count(*) FROM inquiries WHERE received>? AND json_extract(brief,'$._tried')>?)<15
    RETURNING id,received,json_extract(brief,'$.project') AS project,json_extract(brief,'$._call') AS callTime,json_extract(brief,'$._cancelled') AS cancelled,json_extract(brief,'$._attempt') AS attempt
  `).bind(now, now-86400000, now-300000, now-86400000, now-3600000).first();
  if (!row) return;
  let status = await ownerAlert(env, row, transport).catch(() => "unknown");
  if (status === "retry" && row.attempt >= 3) status = "failed";
  await env.DB.prepare("UPDATE inquiries SET brief=json_set(brief,'$._alert',?) WHERE id=?")
    .bind(status,row.id).run();
}
async function notifyOwner(env,ctx) {
  const task = dispatchAlert(env).catch(() => console.warn("Owner alert pending. Check Website inbox."));
  if (ctx?.waitUntil) ctx.waitUntil(task);
  else await task;
}
export async function submit(req, db, env = {}, ctx) {
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return answer(403, "Use the project form.");
  try {
    if (+req.headers.get("content-length") > 12000)
      return answer(413, "Please shorten your message.");
    const data = await req.json().catch(() => null);
    const labels=trafficLabels(data?.visit);
    if(data && typeof data==='object')delete data.visit;
    if (
      !data ||
      typeof data !== "object" ||
      data.fax || ["_call","_manage","_cancelled","_google","_slot"].some(k=>Object.hasOwn(data,k)) ||
      JSON.stringify(data).length > 6000 ||
      Object.values(data).some(
        (v) => typeof v !== "string" || v.length > 1800,
      ) ||
      [
        "email",
        "name",
        "company",
        "project",
        "timeline",
        "style",
        "budget",
        "notes",
      ].some((k) => !data[k]?.trim()) ||
      !/^\S+@[^@\s]+\.[^@\s]+$/.test(data.email) ||
      data.email.length > 254 ||
      (data.website && !/^https?:\/\//i.test(data.website))
    )
      return answer(400, "Check your contact information and project details.");
    const id = crypto.randomUUID(),
      email = data.email.trim().toLowerCase(),
      t = Date.now();
    const result = await db
      .prepare(
        "INSERT INTO inquiries (id,received,email,brief) SELECT ?,?,?,? WHERE (SELECT count(*) FROM inquiries WHERE received>? AND email=?)<3 AND (SELECT count(*) FROM inquiries WHERE received>?)<40",
      )
      .bind(
        id,
        t,
        email,
        JSON.stringify({...data, _alert:"pending", _attempt:0, _tried:0}),
        t - 3600000,
        email,
        t - 60000,
      )
      .run();
    if (!result.meta.changes) return answer(429, "Too many requests. Please try again later.");
    if(labels) {
      const event=data.project==='Preview request'?'quick':data.project==='One free website review'?'audit':'full';
      const saved=saveTraffic(db,labels,event).catch(()=>{});
      if(ctx?.waitUntil)ctx.waitUntil(saved);else await saved;
    }
    await notifyOwner(env,ctx).catch(() => {});
    return Response.json({msg:"Your brief is in. Noah will reply by email.",reference:inquiryRef(id)},
      {status:201,headers:{"Cache-Control":"no-store"}});
  } catch {
    return answer(503, "We couldn’t save your brief. Please retry later.");
  }
}
export default {
  async fetch(req, env, ctx) {
    let u = new URL(req.url);
    if (["/api/desk","/api/share","/api/receipt","/api/stripe/webhook"].includes(u.pathname))return commerce(req,env);
    if (u.pathname === "/api/calendar-sync") return calendarSync(req,env);
    if (u.pathname === "/api/calls") return callCalendar(req,env,ctx,{answer,notifyOwner,inquiryRef,trafficLabels,saveTraffic});
    if (u.pathname === "/api/design") return design(req);
    if (u.pathname === "/api/preview") return inspectSite(req);
    if (["/api/traffic","/api/engagement"].includes(u.pathname)) return recordTraffic(req,env.DB,env.BRIM_TRAFFIC_KEY);
    const reporting=u.pathname==='/api/analytics';
    if (u.pathname === "/api/inbox" || reporting) {
      const t = req.headers.get("x-nj-time"),
        sig = req.headers.get("x-nj-signature");
      if (
        req.method !== "POST" ||
        !t ||
        !sig ||
        !/^\d{13}$/.test(t) ||
        Math.abs(Date.now() - Number(t)) > 60000 ||
        !env.INBOX_VERIFY_KEY
      )
        return answer(403, "Denied");
      const bytes = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
      try {
        const key = await crypto.subtle.importKey(
          "spki",
          bytes(env.INBOX_VERIFY_KEY),
          "Ed25519",
          false,
          ["verify"],
        );
        if (
          !(await crypto.subtle.verify(
            "Ed25519",
            key,
            bytes(sig),
            new TextEncoder().encode((reporting?"Brim-analytics/":"NJ-inbox/") + t),
          ))
        )
          return answer(403, "Denied");
      } catch {
        return answer(403, "Denied");
      }
      if(reporting)return trafficReport(env.DB,Date.now(),req,env.BRIM_TRAFFIC_KEY);
      await notifyOwner(env,ctx).catch(() => {});
      const ret = await env.DB.prepare(
        "SELECT id,email,received,brief FROM inquiries ORDER BY CASE WHEN json_extract(brief,'$._call')>unixepoch()*1000-900000 THEN json_extract(brief,'$._call') ELSE 9999999999999 END, received DESC LIMIT 200",
      ).all();
      return Response.json(ret.results, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    if (u.pathname === "/api/inquiry") return submit(req, env.DB, env, ctx);
    if (req.method !== "GET" && req.method !== "HEAD")
      return new Response(null, { status: 405 });
    if (env.ASSETS) {
      let r = await env.ASSETS.fetch(req);
      if (r.status !== 404) return r;
    }
    return new Response("Not found", { status: 404 });
  },
};

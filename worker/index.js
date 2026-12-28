import {commerce} from './commerce.js'
import {inspectSite} from './preview.js'
const answer = (status, msg) =>
  Response.json({ msg }, { status, headers: { "Cache-Control": "no-store" } });
export async function submit(req, db) {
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
    if (
      !data ||
      typeof data !== "object" ||
      data.fax ||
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
    const email = data.email.trim().toLowerCase(),
      t = Date.now();
    const result = await db
      .prepare(
        "INSERT INTO inquiries (id,received,email,brief) SELECT ?,?,?,? WHERE (SELECT count(*) FROM inquiries WHERE received>? AND email=?)<3 AND (SELECT count(*) FROM inquiries WHERE received>?)<40",
      )
      .bind(
        crypto.randomUUID(),
        t,
        email,
        JSON.stringify(data),
        t - 3600000,
        email,
        t - 60000,
      )
      .run();
    return result.meta.changes
      ? answer(201, "Your brief is in. Noah will reply by email.")
      : answer(429, "Too many requests. Please try again later.");
  } catch {
    return answer(503, "We couldn’t save your brief. Please retry later.");
  }
}
export default {
  async fetch(req, env) {
    let u = new URL(req.url);
    if (["/api/desk","/api/share","/api/receipt","/api/stripe/webhook"].includes(u.pathname))return commerce(req,env);
    if (u.pathname === "/api/preview") return inspectSite(req);
    if (u.pathname === "/api/inbox") {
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
            new TextEncoder().encode("NJ-inbox/" + t),
          ))
        )
          return answer(403, "Denied");
      } catch {
        return answer(403, "Denied");
      }
      const ret = await env.DB.prepare(
        "SELECT id,email,received,brief FROM inquiries ORDER BY received DESC LIMIT 100",
      ).all();
      return Response.json(ret.results, {
        headers: { "Cache-Control": "private, no-store" },
      });
    }
    if (u.pathname === "/api/inquiry") return submit(req, env.DB);
    if (req.method !== "GET" && req.method !== "HEAD")
      return new Response(null, { status: 405 });
    if (env.ASSETS) {
      let r = await env.ASSETS.fetch(req);
      if (r.status !== 404) return r;
    }
    return new Response("Not found", { status: 404 });
  },
};

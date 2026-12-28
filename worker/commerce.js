const encB = new TextEncoder();
const asBytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
const outB = (v, status = 200) =>
  Response.json(v, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
const digestB = async (s) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encB.encode(s))),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
async function verifiedEvent(req, raw, env) {
  const hdr = (req.headers.get("stripe-signature") || "").split(","),
    t = hdr.find((v) => v.startsWith("t="))?.slice(2);
  if (!t || !/^\d+$/.test(t) || Math.abs(Date.now() / 1000 - Number(t)) > 300)
    return null;
  const event = JSON.parse(raw);
  const sec =
    event.livemode === true
      ? await readHook(env, "live")
      : event.livemode === false
        ? await readHook(env, "test")
        : null;
  if (!sec?.startsWith("whsec_")) return null;
  const key = await crypto.subtle.importKey(
    "raw",
    encB.encode(sec),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );
  for (const part of hdr.filter((v) => /^v1=[a-f0-9]{64}$/.test(v))) {
    if (
      await crypto.subtle.verify(
        "HMAC",
        key,
        Uint8Array.from(part.slice(3).match(/../g), (h) => parseInt(h, 16)),
        encB.encode(t + "." + raw),
      )
    )
      return event;
  }
  return null;
}
export function slimEvent(ev) {
  const o = ev.data.object,
    type = ev.type,
    id = (x) => (typeof x === "string" ? x : x?.id || "");
  const session = type.startsWith("checkout.session.") ? o.id : "";
  const invoice = type.startsWith("invoice.") ? o.id : id(o.invoice);
  // Portal cancellations may specify a timestamp while the subscription is
  // still active. canceled_at alone can refer to a past cancellation request.
  const cancelAt =
    type.startsWith("customer.subscription.") &&
    o.status !== "canceled" &&
    Number.isSafeInteger(o.cancel_at) &&
    o.cancel_at > 0
      ? o.cancel_at
      : null;
  return {
    id: ev.id,
    type,
    live: ev.livemode,
    created: ev.created,
    object: o.id,
    session,
    invoice,
    customer: id(o.customer),
    subscription: type.startsWith("customer.subscription.")
      ? o.id
      : id(o.subscription) || id(o.parent?.subscription_details?.subscription),
    payment: id(o.payment_intent),
    charge:
      type.startsWith("charge.") && !type.includes("dispute")
        ? o.id
        : id(o.charge),
    currency: o.currency,
    amount: session
      ? o.amount_total
      : type === "invoice.paid"
        ? o.amount_paid
        : (o.amount_due ?? o.amount),
    manual: !!o.paid_out_of_band,
    agreement:
      o.metadata?.agreement ||
      o.parent?.subscription_details?.metadata?.agreement,
    status: cancelAt && o.status === "active" ? "cancellation scheduled" : o.payment_status || o.status,
    cancelAt,
    cancelAtEnd: o.status !== "canceled" && !!o.cancel_at_period_end,
    mode: o.mode,
  };
}
export async function commerce(req, env) {
  const path = new URL(req.url).pathname,
    db = env.DB;
  if (req.method !== "POST") return outB({}, 405);
  const webhook = path === "/api/stripe/webhook";
  const limit = webhook ? 524288 : 20000;
  if (Number(req.headers.get("content-length")) > limit) return outB({}, 413);
  try {
    const raw = await req.text();
    if (raw.length > limit) return outB({}, 413);
    if (webhook) {
      const event = await verifiedEvent(req, raw, env);
      if (!event?.id || event.account) return outB({}, 400);
      if (
        !/^(checkout\.session\.(completed|expired|async_payment_succeeded|async_payment_failed)|invoice\.(paid|payment_failed|voided|finalization_failed)|customer\.subscription\.(created|updated|deleted|paused|resumed)|customer\.updated|charge\.(dispute\.created|refunded)|radar\.early_fraud_warning\.created)$/.test(
          event.type,
        )
      )
        return outB({ ignored: true });
      const e = slimEvent(event);
      await db
        .prepare(
          "INSERT OR IGNORE INTO stripe_events(id,payload,received,session) VALUES(?,?,?,?)",
        )
        .bind(e.id, JSON.stringify(e), Date.now(), e.session)
        .run();
      return outB({ received: true });
    }
    if (req.headers.get("content-type") !== "application/json")
      return outB({}, 415);
    const input = JSON.parse(raw);
    if (path === "/api/desk") {
      const t = req.headers.get("x-brim-time"),
        sig = req.headers.get("x-brim-signature");
      if (
        !env.INBOX_VERIFY_KEY ||
        !sig ||
        !t ||
        !/^\d+$/.test(t) ||
        Math.abs(Date.now() - Number(t)) > 60000
      )
        return outB({}, 403);
      const key = await crypto.subtle.importKey(
        "spki",
        asBytes(env.INBOX_VERIFY_KEY),
        "Ed25519",
        false,
        ["verify"],
      );
      if (
        !(await crypto.subtle.verify(
          "Ed25519",
          key,
          asBytes(sig),
          encB.encode("Brim/desk/" + t + "/" + raw),
        ))
      )
        return outB({}, 403);
      if (input.action === "installHook") return await installHook(env, input);
      if (input.action === "sync") {
        await db
          .prepare(
            "UPDATE shares SET payload='{}' WHERE expires<? AND payload<>'{}'",
          )
          .bind(Date.now())
          .run();
        const events = await db
          .prepare(
            "SELECT rowid AS seq, payload FROM stripe_events WHERE rowid>? ORDER BY rowid LIMIT 200",
          )
          .bind(Number(input.cursor) || 0)
          .all();
        const answers = await db
          .prepare(
            "SELECT id,response FROM shares WHERE response<>'' AND expires>? ORDER BY expires DESC LIMIT 500",
          )
          .bind(Date.now() - 30 * 86400000)
          .all();
        return outB({
          events: events.results.map((r) => ({
            ...JSON.parse(r.payload),
            seq: r.seq,
          })),
          answers: answers.results,
          ready: {
            provision: !!env.BRIM_HOOK_KEK,
            test: (await readHook(env, "test")).startsWith("whsec_"),
            live: (await readHook(env, "live")).startsWith("whsec_"),
          },
        });
      }
      if (!/^[a-f0-9]{64}$/.test(input.id)) return outB({}, 400);
      if (input.action === "revoke") {
        await db
          .prepare("UPDATE shares SET expires=0,payload='{}' WHERE id=?")
          .bind(input.id)
          .run();
        return outB({ ok: true });
      }
      if (
        input.action !== "publish" ||
        !["billing", "offer", "delivery"].includes(input.data?.kind) ||
        !Number.isSafeInteger(input.expires) ||
        input.expires <= Date.now() ||
        input.expires > Date.now() + 91 * 86400000
      )
        return outB({}, 400);
      await db
        .prepare(
          "INSERT OR IGNORE INTO shares(id,payload,expires,response) VALUES(?,?,?,'')",
        )
        .bind(input.id, JSON.stringify(input.data), input.expires)
        .run();
      return outB({ ok: true });
    }
    if (req.headers.get("origin") !== new URL(req.url).origin)
      return outB({}, 403);
    if (path === "/api/receipt") {
      if (!/^cs_(test|live)_[a-zA-Z0-9]{12,180}$/.test(input.session))
        return outB({}, 400);
      const record = await db
        .prepare(
          "SELECT payload FROM stripe_events WHERE session=? ORDER BY rowid DESC LIMIT 8",
        )
        .bind(input.session)
        .all();
      const list = record.results.map((r) => JSON.parse(r.payload));
      const paid = list.find(
        (x) =>
          x.status === "paid" &&
          [
            "checkout.session.completed",
            "checkout.session.async_payment_succeeded",
          ].includes(x.type),
      );
      return outB(
        paid
          ? {
              paid: true,
              live: paid.live,
              amount: paid.amount,
              currency: paid.currency,
              monthly: paid.mode === "subscription",
            }
          : {
              paid: false,
              failed: list.some((x) => x.type.endsWith("failed")),
            },
      );
    }
    if (!/^[a-f0-9]{64}$/.test(input.token)) return outB({}, 404);
    const id = await digestB(input.token);
    const row = await db
      .prepare(
        "SELECT payload,response,expires FROM shares WHERE id=? AND expires>?",
      )
      .bind(id, Date.now())
      .first();
    if (!row) return outB({}, 404);
    const data = JSON.parse(row.payload);
    if (data.release) return await projectView(db, row, id, data, input.reply);
    if (input.reply) {
      if (
        data.kind !== "offer" ||
        !["interested", "changes", "declined"].includes(input.reply)
      )
        return outB({}, 400);
      const a = await db
        .prepare(
          "UPDATE shares SET response=? WHERE id=? AND response='' AND expires>?",
        )
        .bind(input.reply, id, Date.now())
        .run();
      if (!a.meta.changes) return outB({}, 409);
      row.response = input.reply;
    }
    return outB({ ...data, response: row.response, expires: row.expires });
  } catch (e) {
    return outB({}, e instanceof SyntaxError ? 400 : 503);
  }
}

const asB64 = (a) => btoa(String.fromCharCode(...a));
const hookKey = (env) =>
  crypto.subtle.importKey("raw", asBytes(env.BRIM_HOOK_KEK), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
const hookParams = (iv, mode) => ({
  name: "AES-GCM",
  iv,
  additionalData: encB.encode("brim-hook-v1/" + mode),
});
async function readHook(env, mode) {
  const configured =
    mode === "live"
      ? env.STRIPE_LIVE_WEBHOOK_SECRET
      : env.STRIPE_TEST_WEBHOOK_SECRET;
  if (configured) return configured;
  if (!env.BRIM_HOOK_KEK) return "";
  const row = await env.DB.prepare("SELECT box FROM stripe_hooks WHERE mode=?")
    .bind(mode)
    .first();
  if (!row) return "";
  const [iv, blob] = row.box.split(".");
  return new TextDecoder().decode(
    await crypto.subtle.decrypt(
      hookParams(asBytes(iv), mode),
      await hookKey(env),
      asBytes(blob),
    ),
  );
}
async function installHook(env, input) {
  const { mode, value } = input;
  if (
    !env.BRIM_HOOK_KEK ||
    !["test", "live"].includes(mode) ||
    !/^whsec_[A-Za-z0-9]{12,160}$/.test(value)
  )
    return outB({}, 400);
  const prior = await readHook(env, mode);
  if (prior) return prior === value ? outB({ installed: true }) : outB({}, 409);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const box =
    asB64(iv) +
    "." +
    asB64(
      new Uint8Array(
        await crypto.subtle.encrypt(
          hookParams(iv, mode),
          await hookKey(env),
          encB.encode(value),
        ),
      ),
    );
  await env.DB.prepare(
    "INSERT OR IGNORE INTO stripe_hooks(mode,box) VALUES(?,?)",
  )
    .bind(mode, box)
    .run();
  return (await readHook(env, mode)) === value
    ? outB({ installed: true })
    : outB({}, 409);
}
async function projectView(db, row, id, d, reply) {
  const { release: r, reference, client, title, amount, monthly, live } = d;
  let state = row.response;
  if (reply) {
    if (!["approved", "changes"].includes(reply) || r.until <= Date.now())
      return outB({}, 400);
    const result = await db
      .prepare(
        "UPDATE shares SET response=? WHERE id=? AND response='' AND expires>?",
      )
      .bind(reply, id, Date.now())
      .run();
    if (!result.meta.changes) return outB({}, 409);
    state = reply;
  }
  const basic = {
    kind: "billing",
    reference,
    client,
    title,
    amount,
    monthly,
    live,
    preview: r.preview,
    response: state,
    expires: row.expires,
    until: r.until,
  };
  if (state !== "approved") return outB(basic);
  const rows = await db
    .prepare(
      "SELECT payload FROM stripe_events WHERE session=? ORDER BY rowid DESC LIMIT 12",
    )
    .bind(r.session)
    .all();
  const events = rows.results.map((row) => JSON.parse(row.payload));
  const paid = events.some(
    (x) =>
      x.status === "paid" &&
      x.live === live &&
      x.session === r.session &&
      x.customer === r.customer &&
      x.agreement === reference &&
      x.currency === "usd" &&
      x.amount === amount &&
      x.mode === (monthly ? "subscription" : "payment") &&
      [
        "checkout.session.completed",
        "checkout.session.async_payment_succeeded",
      ].includes(x.type),
  );
  if (paid) return outB({ ...basic, paid: true, links: r.links });
  const pending = events.some((x) => x.type === "checkout.session.completed");
  const failed = events.some(
    (x) => x.type.endsWith("failed") || x.type.endsWith("expired"),
  );
  return outB({
    ...basic,
    pending,
    failed,
    resume: r.session,
    ...(!failed && !pending && r.until > Date.now()
      ? { payUrl: d.payUrl }
      : {}),
  });
}

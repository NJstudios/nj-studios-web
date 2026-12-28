import { commerce, slimEvent } from "../worker/commerce.js";
import { signals } from "../worker/preview.js";
import test from "node:test";
import assert from "node:assert/strict";
test("timestamp-only portal cancellation, reactivation and actual end are distinct", () => {
  const sub = (fields) => slimEvent({
    type: "customer.subscription.updated",
    data: { object: { id: "sub_example", status: "active", ...fields } },
  });
  const scheduled = sub({ cancel_at: 1800000000, cancel_at_period_end: false });
  assert.equal(scheduled.status, "cancellation scheduled");
  assert.equal(scheduled.cancelAt, 1800000000);
  assert.equal(sub({ cancel_at_period_end: true }).cancelAtEnd, true);
  assert.equal(sub({ cancel_at: null, canceled_at: 1700000000 }).status, "active");
  const ended = sub({ status: "canceled", cancel_at: 1800000000, cancel_at_period_end: true });
  assert.equal(ended.cancelAtEnd, false);
  assert.equal(ended.status, "canceled");
  assert.equal(sub({ status: "past_due", cancel_at: 1800000000 }).status, "past_due");
});
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPairSync, sign, createHash, createHmac } from "node:crypto";
const db = new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0001_brim_billing.sql", "utf8"));
const { privateKey, publicKey } = generateKeyPairSync("ed25519"),
  secret = "whsec_mock",
  origin = "https://madebybrim.com";
const env = {
  INBOX_VERIFY_KEY: publicKey
    .export({ type: "spki", format: "der" })
    .toString("base64"),
  STRIPE_TEST_WEBHOOK_SECRET: secret,
  DB: {
    prepare(q) {
      const s = db.prepare(q);
      return {
        bind: (...a) => ({
          first: () => s.get(...a),
          all: () => ({ results: s.all(...a) }),
          run: () => ({ meta: s.run(...a) }),
        }),
      };
    },
  },
};
function post(path, body, headers = {}) {
  return commerce(
    new Request(origin + "/api/" + path, {
      method: "POST",
      headers: { "content-type": "application/json", origin, ...headers },
      body: JSON.stringify(body),
    }),
    env,
  );
}
function owner(b) {
  const t = String(Date.now());
  return post("desk", b, {
    "x-brim-time": t,
    "x-brim-signature": sign(
      null,
      Buffer.from("Brim/desk/" + t + "/" + JSON.stringify(b)),
      privateKey,
    ).toString("base64"),
  });
}
test("Signed offers, one decision, private access and revocation", async () => {
  const token = "a".repeat(64),
    id = createHash("sha256").update(token).digest("hex");
  assert.equal((await post("desk", { action: "sync" })).status, 403);
  assert.equal(
    (
      await owner({
        action: "publish",
        data: { kind: "offer" },
        id,
        expires: Date.now() - 1,
      })
    ).status,
    400,
  );
  assert.equal(
    (
      await owner({
        action: "publish",
        data: { kind: "offer" },
        id,
        expires: Date.now() + 60000,
      })
    ).status,
    200,
  );
  assert.equal(
    (await post("share", { token }, { origin: "https://a.example" })).status,
    403,
  );
  assert.equal((await post("share", { token, reply: "changes" })).status, 200);
  assert.equal(
    (await post("share", { token, reply: "interested" })).status,
    409,
  );
  assert.equal(
    (await (await owner({ action: "sync" })).json()).answers[0].response,
    "changes",
  );
  await owner({ action: "revoke", id });
  assert.equal((await post("share", { token })).status, 404);
});
test("Return page needs a verified paid event. Reject expired, forged and cross-mode signatures.", async () => {
  const session = "cs_test_1234567890abcdef",
    event = {
      id: "evt_a",
      livemode: false,
      type: "checkout.session.completed",
      data: {
        object: {
          id: session,
          payment_status: "paid",
          currency: "usd",
          amount_total: 4999,
          customer_email: "private",
        },
      },
    };
  const send = (e, k = secret, t = Math.floor(Date.now() / 1000)) =>
    post("stripe/webhook", e, {
      "stripe-signature":
        "t=" +
        t +
        ",v1=" +
        createHmac("sha256", k)
          .update(t + "." + JSON.stringify(e))
          .digest("hex"),
    });
  assert.equal((await send(event, "bad")).status, 400);
  assert.equal((await send(event, secret, 100)).status, 400);
  assert.equal((await send({ ...event, livemode: true })).status, 400);
  assert.equal((await (await post("receipt", { session })).json()).paid, false);
  for (let i = 0; i < 2; i++) assert.equal((await send(event)).status, 200);
  assert.equal(
    (await (await post("receipt", { session })).json()).amount,
    4999,
  );
  const { events } = await (await owner({ action: "sync" })).json();
  assert.equal(events.length, 1);
  assert.ok(!JSON.stringify(events).includes("private"));
});
test("Only selected homepage signals become draft inputs", () => {
  assert.deepEqual(
    signals(
      '<script>{"addressLocality":"Canton"}</script><a href="/book">Get a quote</a><a href="tel:123">phone</a><form>',
      "Tree removal and pruning",
      "garden",
    ),
    {
      action: "Get a quote",
      city: "Canton",
      form: true,
      phone: true,
      accent: "",
      services: ["Tree removal", "Pruning"],
    },
  );
});

test("Prefer customer actions over secondary links", () => {
  const input = "<a>View Career</a><a>Contact us</a><a>Request a quote</a>";
  assert.equal(signals(input, "Tree care", "garden").action, "Request a quote");
  assert.equal(signals("<a>View Career</a>", "Lawn care", "garden").action, "");
});

test("One link gates preview, Checkout and handoff on signed approval and exact payment", async () => {
  const token = "d".repeat(64),
    id = createHash("sha256").update(token).digest("hex"),
    session = "cs_test_exampleapproved001";
  const release = {
    preview: "https://preview.example.org/",
    links: [{ label: "Project", url: "https://example.com/hidden" }],
    customer: "cus_review",
    session,
    until: Date.now() + 300000,
  };
  const data = {
    kind: "billing",
    client: "Demo",
    release,
    payUrl: "https://checkout.stripe.com/test",
    live: false,
    reference: "BR-3399",
    amount: 4999,
    monthly: true,
  };
  assert.equal(
    (await owner({ action: "publish", id, expires: Date.now() + 600000, data }))
      .status,
    200,
  );
  const get = async (reply) => (await post("share", { token, reply })).json();
  assert.doesNotMatch(
    JSON.stringify(await get()),
    /checkout.stripe|hidden|cus_review|cs_test/,
  );
  const approval = await get("approved");
  assert.ok(approval.payUrl);
  assert.ok(!approval.links);
  const send = async (patch) => {
    const event = {
      id: crypto.randomUUID(),
      livemode: false,
      type: "checkout.session.completed",
      data: {
        object: {
          id: session,
          customer: "cus_review",
          metadata: { agreement: "BR-3399" },
          mode: "subscription",
          currency: "usd",
          amount_total: 4999,
          payment_status: "paid",
          ...patch,
        },
      },
    };
    const t = Math.floor(Date.now() / 1000),
      sig = createHmac("sha256", secret)
        .update(t + "." + JSON.stringify(event))
        .digest("hex");
    assert.equal(
      (
        await post("stripe/webhook", event, {
          "stripe-signature": "t=" + t + ",v1=" + sig,
        })
      ).status,
      200,
    );
  };
  for (const bad of [
    { payment_status: "unpaid", status: "expired" },
    { id: "cs_test_other" },
    { customer: "cus_other" },
    { metadata: { agreement: "other" } },
    { payment_status: "unpaid" },
    { amount_total: 4000 },
    { currency: "eur" },
    { mode: "payment" },
  ]) {
    await send(bad);
    assert.ok(!(await get()).links);
  }
  await send({});
  assert.deepEqual((await get()).links, release.links);
  await owner({ action: "revoke", id });
  assert.equal((await post("share", { token })).status, 404);
});
test("Only owner can bind encrypted signing secret. Cannot replace or echo it", async () => {
  db.exec(readFileSync("drizzle/0002_project_review.sql", "utf8"));
  env.BRIM_HOOK_KEK = Buffer.alloc(32, 10).toString("base64");
  const input = {
    action: "installHook",
    mode: "live",
    value: "whsec_" + "fixtureonly".repeat(3),
  };
  assert.equal((await post("desk", input)).status, 403);
  assert.equal((await owner(input)).status, 200);
  assert.equal(
    (await owner({ ...input, value: input.value + "x" })).status,
    409,
  );
  assert.ok(
    !db.prepare("select box from stripe_hooks").get().box.includes(input.value),
  );
  const result = await (await owner({ action: "sync" })).json();
  assert.ok(result.ready.live && !JSON.stringify(result).includes(input.value));
});

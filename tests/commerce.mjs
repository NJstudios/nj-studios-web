import { commerce } from "../worker/commerce.js";
import { signals } from "../worker/preview.js";
import test from "node:test";
import assert from "node:assert/strict";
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

test("Prefer customer actions over secondary links",()=>{
 const input='<a>View Career</a><a>Contact us</a><a>Request a quote</a>'
 assert.equal(signals(input,'Tree care','garden').action,'Request a quote')
 assert.equal(signals('<a>View Career</a>','Lawn care','garden').action,'')
})

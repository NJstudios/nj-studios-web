import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { generateKeyPairSync, sign } from "node:crypto";
import worker from "../worker/index.js";
import { saveTraffic, trafficReport } from "../worker/traffic.js";

const origin = "https://madebybrim.com";
const request = (path, body, headers = {}) =>
  new Request(origin + "/api/" + path, {
    method: "POST",
    headers: {
      origin,
      "content-type": "application/json",
      "x-brim-visit": "1",
      ...headers,
    },
    body: JSON.stringify(body),
  });
function database() {
  const db = new DatabaseSync(":memory:");
  for (const file of [
    "0000_lonely_daimon_hellstrom",
    "0003_traffic",
    "0004_visitor_activity",
  ])
    db.exec(readFileSync("drizzle/" + file + ".sql", "utf8"));
  return {
    db,
    DB: {
      prepare: (q) => ({
        bind: (...args) => ({
          run: () => ({ meta: db.prepare(q).run(...args) }),
          all: () => ({ results: db.prepare(q).all(...args) }),
        }),
      }),
    },
  };
}
const v = {
  sid: crypto.randomUUID(),
  source: "email",
  entry: "garden",
  campaign: "fix",
};
test("Traffic is deduplicated, isolated from briefs and only reported to a signed owner", async () => {
  const { db, DB } = database();
  const keys = generateKeyPairSync("ed25519");
  const env = {
    DB,
    INBOX_VERIFY_KEY: keys.publicKey
      .export({ type: "spki", format: "der" })
      .toString("base64"),
  };
  const send = (payload, h) =>
    worker.fetch(request("traffic", payload, h), env);
  for (const event of [
    "visit",
    "visit",
    "open",
    "goal",
    "design",
    "edit",
    "open",
    "expand",
    "compare",
    "review",
  ])
    assert.equal((await send({ ...v, event })).status, 204);
  for (const bad of [
    { source: "a@b.com" },
    { event: "full" },
    { entry: "secret-url" },
    { sid: "abc" },
  ])
    assert.equal((await send({ ...v, event: "visit", ...bad })).status, 400);
  assert.equal(
    (await send({ ...v, event: "visit" }, { origin: "https://other.example" }))
      .status,
    403,
  );
  const brief = {
    name: "Test",
    company: "Test",
    email: "demo@example.com",
    project: "Launch",
    notes: "Notes",
    budget: "Test",
    timeline: "Now",
    style: "Test",
    visit: v,
  };
  assert.equal(
    (await worker.fetch(request("inquiry", { ...brief, email: "" }), env))
      .status,
    400,
  );
  assert.equal(db.prepare("SELECT full FROM traffic").get().full, 0);
  assert.equal(
    (await worker.fetch(request("inquiry", brief), env)).status,
    201,
  );
  assert.ok(
    !db.prepare("SELECT brief FROM inquiries").get().brief.includes(v.sid),
  );
  assert.equal((await worker.fetch(request("analytics", {}), env)).status, 403);
  const time = String(Date.now());
  const report = (prefix) =>
    worker.fetch(
      request(
        "analytics",
        {},
        {
          "x-nj-time": time,
          "x-nj-signature": sign(
            null,
            Buffer.from(prefix + time),
            keys.privateKey,
          ).toString("base64"),
        },
      ),
      env,
    );
  assert.equal((await report("NJ-inbox/")).status, 403);
  const { rows } = await (await report("Brim-analytics/")).json();
  assert.equal(rows.length, 1);
  assert.deepEqual(rows[0], {
    age: 0,
    source: "email",
    entry: "garden",
    campaign: "fix",
    visits: 1,
    opened: 1,
    goal: 1,
    design: 1,
    review: 1,
    full: 1,
    quick: 0,
    audit: 0,
    leads: 1,
    edited: 1,
    compared: 1,
    expanded: 1,
    errors: 0,
  });
});
test("Shortcuts count as leads without filling in the design funnel, old visits expire", async () => {
  const { DB } = database();
  await saveTraffic(DB, v, "quick");
  await saveTraffic(DB, { ...v, sid: crypto.randomUUID() }, "audit");
  await saveTraffic(
    DB,
    { ...v, sid: crypto.randomUUID() },
    "full",
    Date.now() - 31 * 86400000,
  );
  const { rows } = await (await trafficReport(DB)).json();
  assert.equal(rows[0].leads, 2);
  assert.equal(rows[0].design, 0);
  assert.equal(rows[0].full, 0);
});

test("Anonymous network comparisons, idempotent snapshots and confirmed outcomes", async () => {
  const { db, DB } = database();
  const key = "test-only-key";
  const env = { DB, BRIM_TRAFFIC_KEY: key };
  const browser = crypto.randomUUID();
  const sample = {
    ...v,
    browser,
    signal: true,
    page: "preview",
    clicks: { book: 1, time: 1 },
    trail: ["book", "time"],
    seconds: 14,
    seq: 2,
  };
  const ip = "192.0.2.27";
  const send = (extra = {}, headers = {}) =>
    worker.fetch(
      request(
        "engagement",
        { ...sample, ...extra },
        { "cf-connecting-ip": ip, ...headers },
      ),
      env,
    );
  assert.equal((await send()).status, 204);
  await send({ seconds: 3, seq: 1 });
  await send({ sid: crypto.randomUUID() });
  await send(
    { sid: crypto.randomUUID(), browser: crypto.randomUUID() },
    { "cf-connecting-ip": "198.51.100.11" },
  );
  await send({ sid: crypto.randomUUID() }, { "user-agent": "SomeBot" });
  await send({ sid: crypto.randomUUID() }, { "sec-gpc": "1" });
  assert.equal((await send({ clicks: { booked: 1 } })).status, 400);
  assert.equal((await send({ trail: ["contact@example.com"] })).status, 400);
  await saveTraffic(DB, v, "booked");
  const signed = await trafficReport(
    DB,
    Date.now(),
    request("analytics", {}, { "cf-connecting-ip": ip }),
    key,
  );
  const { visits, networkCheck } = await signed.json();
  assert.equal(networkCheck, true);
  assert.equal(visits.length, 3);
  assert.equal(visits.filter((x) => x.same).length, 2);
  assert.equal(new Set(visits.map((x) => x.browser)).size, 2);
  assert.equal(new Set(visits.map((x) => x.network)).size, 2);
  assert(visits.every((x) => x.seconds === 14));
  assert.equal(visits.filter((x) => x.booked && x.lead).length, 1);
  for (const raw of [browser, ip])
    assert(
      !JSON.stringify(db.prepare("SELECT * FROM traffic").all()).includes(raw),
    );
  assert(!JSON.stringify(visits).includes(v.sid));
  const missing = await (await trafficReport(DB)).json();
  assert(!missing.networkCheck && !missing.visits.some((x) => x.same));
});

test("Business codes are optional, strictly validated and bound to the original session", async () => {
  const { DB } = database();
  const a = "a".repeat(32),
    b = "b".repeat(32);
  const send = (business, seq = 1) =>
    worker.fetch(
      request("engagement", {
        ...v,
        business,
        seq,
        page: "home",
        trail: [],
        clicks: {},
        seconds: seq,
        signal: false,
        browser: null,
      }),
      { DB },
    );
  for (const bad of ["someone@example.com", "bad", [a], { id: a }])
    assert.equal((await send(bad)).status, 400);
  assert.equal((await send(a)).status, 204);
  await send(b, 2);
  await send(a, 3);
  await send(b, 4);
  const data = await (await trafficReport(DB)).json();
  assert.equal(data.visits[0].business, a);
  assert.equal(data.visits[0].seconds, 3);
});

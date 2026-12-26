import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../worker/index.js";
import { generateKeyPairSync, sign } from "node:crypto";
const request = (path, data, origin = "https://nj.example", headers = {}) =>
  new Request("https://nj.example/api/" + path, {
    method: "POST",
    headers: { origin, "content-type": "application/json", ...headers },
    body: JSON.stringify(data),
  });
const info = {
  name: "QA",
  company: "QA",
  project: "web",
  style: "Minimal",
  timeline: "June",
  notes: "Page",
  budget: "ok",
  email: "demo@example.com",
};
test("Check origin, trap, validation and database limits", async () => {
  const env = {
    DB: {
      prepare: () => ({
        bind: () => ({ run: () => ({ meta: { changes: 0 } }) }),
      }),
    },
  };
  for (const [data, origin, status] of [
    [info, "https://other.example", 403],
    [{ ...info, fax: "bot" }, undefined, 400],
    [{ ...info, email: "" }, undefined, 400],
    [info, undefined, 429],
  ])
    assert.equal(
      (await worker.fetch(request("inquiry", data, origin), env)).status,
      status,
    );
});
test("Deny anonymous and stale requests and accept correctly signed inbox retrieval", async () => {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  const env = {
    INBOX_VERIFY_KEY: publicKey
      .export({ type: "spki", format: "der" })
      .toString("base64"),
    DB: { prepare: () => ({ all: () => ({ results: [] }) }) },
  };
  for (const [age, status] of [
    [90000, 403],
    [0, 200],
    [-90000, 403],
  ]) {
    const t = String(Date.now() - age);
    const headers = {
      "x-nj-time": t,
      "x-nj-signature": sign(
        null,
        Buffer.from("NJ-inbox/" + t),
        privateKey,
      ).toString("base64"),
    };
    assert.equal(
      (await worker.fetch(request("inbox", {}, undefined, headers), env))
        .status,
      status,
    );
  }
  assert.equal((await worker.fetch(request("inbox", {}), env)).status, 403);
});

import { design } from "../worker/design.js";
import test from "node:test";
import assert from "node:assert/strict";
const base = "https://madebybrim.com";
const call = async (note, extra = {}, origin = base) =>
  design(
    new Request(base + "/api/design", {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({
        note,
        kind: "build",
        city: "Gaffney",
        topics: "Paving|Grading|Asphalt milling",
        goal: "0",
        ...extra,
      }),
    }),
  );
const suggest = async (t) => (await (await call(t)).json()).patch;
test("matching, negation, local copy and abstention", async () => {
  for (const [note, label] of [
    ["an expensive magazine", "luxury magazine"],
    ["make it feel like a tech startup", "modern technology"],
    ["not industrial, more warm and welcoming", "warm artisan"],
    ["industrial and rugged", "industrial utility"],
    ["something warmer and friendlier", "warm artisan"],
    ["sleek design with simple lines", "clean minimal"],
    ["cinematic photography", "dramatic photography"],
    ["happier, fun, vibrant", "vivid playful"],
    ["nature and greenery", "natural organic"],
  ])
    assert.equal((await suggest(note)).direction, label, note);
  assert.deepEqual(await suggest("I want these buttons here"), {});
  assert.deepEqual(await suggest("no industrial style"), {});
  const p = await suggest(
    "give me a new headline about grading and a subtitle",
  );
  assert.match(p.headline, /Grading/);
  assert.match(p.headline, /Gaffney/);
  assert.match(p.subtitle, /paving/);
  assert.equal((await suggest("hide the subtitle")).subtitle, "");
});
test("same origin and limited design context only", async () => {
  assert.equal(
    (await call("modern", {}, "https://another.example")).status,
    403,
  );
  assert.equal(
    (await call("modern", { email: "test@example.com" })).status,
    400,
  );
  assert.equal((await call("modern", { kind: "constructor" })).status, 400);
  assert.equal((await call("a".repeat(5000))).status, 413);
  const r = await call("magazine");
  assert.match(r.headers.get("cache-control"), /no-store/);
  assert.deepEqual(await r.json(), { patch: { direction: "luxury magazine" } });
});

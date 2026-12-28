import test from "node:test";
import assert from "node:assert/strict";
import {
  industry,
  classify,
  inspectSite,
  homepage,
} from "../worker/preview.js";
const request = (website) =>
  new Request("https://madebybrim.com/api/preview", {
    method: "POST",
    headers: {
      origin: "https://madebybrim.com",
      "content-type": "application/json",
    },
    body: JSON.stringify({ website }),
  });
test("Read only a public homepage and respect framing policy", async () => {
  assert.equal(
    homepage("https://example.com/services"),
    "https://example.com/",
  );
  for (const host of [
    "localhost",
    "127.0.0.1",
    "www.example.com:853",
    "https://user@example.com",
    "example.org?x=1",
  ])
    assert.equal(homepage(host), null);
  const page = await inspectSite(
    request("www.example.com"),
    async (url, options) => {
      if (url.startsWith("https://cloudflare-dns.com/"))
        return Response.json({
          Status: 0,
          Answer: [{ type: 1, data: "93.184.216.34" }],
        });
      assert.equal(url, "https://www.example.com/");
      assert.equal(options.redirect, "manual");
      return new Response(
        "<title>Willow Cafe Bakery</title><script>ignore me</script><p>Order lunch</p>",
        {
          headers: {
            "content-type": "text/html",
            "x-frame-options": "SAMEORIGIN",
          },
        },
      );
    },
  );
  assert.deepEqual(await page.json(), {
    url: "https://www.example.com/",
    title: "Willow Cafe Bakery",
    category: "cafe",
    insights: {
      city: "",
      services: ["Lunch"],
      brand: "Willow Cafe Bakery",
      action: "",
      form: false,
      phone: false,
      accent: "",
    },
    embeddable: false,
  });
});
test("Do not visit private addresses", async () => {
  const res = await inspectSite(request("www.example.com"), async (url) => {
    assert.match(url, /cloudflare-dns/);
    return Response.json({
      Status: 0,
      Answer: [{ type: 1, data: "192.168.1.1" }],
    });
  });
  assert.equal(res.status, 422);
});
test("Classifier suggests categories and stays undecided with no evidence", () => {
  for (const [terms, key] of [
    ["add to cart products", "shop"],
    ["blog latest news", "journal"],
    ["schedule appointments", "barber"],
    ["detailing auto ceramic", "detail"],
    ["garden lawn designs", "garden"],
    ["contractor quote", "build"],
    ["bakery cafe", "cafe"],
    ["wedding photography", "photo"],
    ["Welcome home", ""],
  ])
    assert.equal(classify(terms), key);
});

test("Homepage trade outranks navigation and gift shop words", () => {
  assert.equal(
    industry(
      "Professional Tree Services by Certified Arborists",
      "shop gift cards shopping cart",
    ),
    "garden",
  );
  assert.equal(
    industry("Willow Coffee Company", "order shop online cart"),
    "cafe",
  );
  assert.equal(industry("House Plumbing", "buy products"), "build");
});

// Public HTTPS homepages only. Never proxy a response body to a visitor.
const validHost =
  /^(?=.{4,180}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/;
export function homepage(raw) {
  if (typeof raw !== "string" || raw.length > 420 || /[\\\s@?#]/.test(raw))
    return null;
  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : "https://" + raw);
    if (
      url.port ||
      url.password ||
      url.username ||
      !validHost.test(url.hostname) ||
      /\.(internal|localhost|onion|test|local|invalid|example|arpa|home|lan)$/.test(
        url.hostname,
      )
    )
      return null;
    return "https://" + url.hostname + "/";
  } catch {
    return null;
  }
}
function routable(ip) {
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(ip)) return false;
  const [a, b, c, d] = ip.split(".").map(Number);
  return (
    a > 0 &&
    a < 224 &&
    a !== 10 &&
    a !== 127 &&
    a !== 0 &&
    Math.max(b, c, d) <= 255 &&
    !(
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 192 && (b === 168 || b === 0 || b === 88)) ||
      (a === 198 && (b === 18 || b === 19 || b === 51)) ||
      (a === 203 && b === 0 && c === 113)
    )
  );
}
async function verify(host, send, signal) {
  const checks = await Promise.all(
    ["A", "AAAA"].map(async (type) => {
      const r = await send(
        "https://cloudflare-dns.com/dns-query?name=" + host + "&type=" + type,
        {
          signal,
          redirect: "error",
          headers: { accept: "application/dns-json" },
        },
      );
      if (!r.ok) throw Error();
      const a = await r.json();
      if (a.Status !== 0) throw Error();
      return (a.Answer || [])
        .filter((o) => o.type === 1 || o.type === 28)
        .map((o) => o.data);
    }),
  );
  if (
    !checks[0].length ||
    !checks
      .flat()
      .every((x) =>
        x.includes(":")
          ? /^[23][\da-f]{3}:/i.test(x) &&
            !/^2001:(?:db8:|0:|:)|^2002:/i.test(x)
          : routable(x),
      )
  )
    throw Error();
}
async function excerpt(r) {
  const stream = r.body.getReader(),
    dec = new TextDecoder();
  let s = "",
    limit = 393216;
  try {
    while (limit > 0) {
      const { done, value } = await stream.read();
      if (done) break;
      s += dec.decode(value.subarray(0, limit), { stream: true });
      limit -= value.length;
      if (/<\/body>/i.test(s)) break;
    }
  } finally {
    stream.cancel().catch(() => {});
  }
  return s;
}
let windowStart = 0,
  used = 0;
export async function inspectSite(req, send = fetch) {
  const res = (data, status = 200) =>
    Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return res({}, 403);
  if (Number(req.headers.get("content-length") || 0) > 600) return res({}, 413);
  const url = homepage((await req.json().catch(() => null))?.website);
  if (!url) return res({}, 400);
  if (Date.now() - windowStart > 60000) {
    windowStart = Date.now();
    used = 0;
  }
  if (++used > 60) return res({}, 429);
  const abort = new AbortController(),
    timer = setTimeout(() => abort.abort(), 4200);
  try {
    let current = url;
    for (let i = 0; i < 3; i++) {
      const host = new URL(current).hostname;
      await verify(host, send, abort.signal);
      const r = await send(current, {
        signal: abort.signal,
        redirect: "manual",
        headers: {
          accept: "text/html",
          "user-agent": "BrimPreview/1.0 (+https://madebybrim.com/)",
        },
      });
      if ([301, 302, 303, 307, 308].includes(r.status)) {
        const next = new URL(r.headers.get("location") || "", current);
        if (
          next.protocol !== "https:" ||
          next.pathname !== "/" ||
          next.hostname.replace(/^www\./, "") !== host.replace(/^www\./, "") ||
          !homepage(next.href)
        )
          break;
        current = homepage(next.href);
        continue;
      }
      if (!r.ok || !/^text\/html/i.test(r.headers.get("content-type") || ""))
        break;
      const html = await excerpt(r);
      const plain = (s) =>
        s
          .replace(/<[^>]{0,1000}>/g, " ")
          .replace(/&[\w#]{1,12};/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      const title = plain(
        html.match(/<title[^>]*>([^<]{1,500})/i)?.[1] || "",
      ).slice(0, 120);
      const copy = plain(
        html
          .split(/<(?:script|style|svg|noscript)\b/i)
          .map((part, j) =>
            j
              ? part
                  .split(/<\/(?:script|style|svg|noscript)>/i)
                  .slice(1)
                  .join(" ")
              : part,
          )
          .join(" "),
      ).slice(0, 6000);
      if (
        !copy ||
        /just a moment|attention required|please verify|access denied|captcha/i.test(
          title,
        )
      )
        break;
      const embeddable =
        !r.headers.has("x-frame-options") &&
        !/frame-ancestors/i.test(
          r.headers.get("content-security-policy") || "",
        );
      const identity = brandSignals(html, current);
      const category = industry(
        title,
        copy,
        identity.heading + " " + identity.description,
      );
      const insights = signals(html, copy, category);
      if (identity.brand) insights.brand = identity.brand;
      if (identity.heading) insights.heading = identity.heading;
      if (identity.image) insights.image = identity.image;
      if (identity.phone) insights.number = identity.phone;
      if (!insights.accent && identity.color) insights.accent = identity.color;
      if (!insights.services.length && category)
        insights.services = signals(
          html,
          identity.description,
          category,
        ).services;
      if (!insights.city) insights.city = identity.city;
      return res({
        url: current,
        title,
        category,
        insights,
        embeddable,
      });
    }
  } catch {
  } finally {
    clearTimeout(timer);
  }
  return res({ unavailable: true }, 422);
}

// Multinomial naive Bayes, deliberately small English vocabulary. No visitor training data.
const samples = {
  shop: [
    "add to cart buy products shipping size checkout free returns collection cart bag item",
    "shop online store sale price order products shop collection accessories shop store checkout",
  ],
  journal: [
    "journal articles read news stories latest posts blog newsletter authors subscribe publication",
    "blog article read minutes published categories research author blog insights subscribe editorial",
  ],
  cafe: [
    "cafe restaurant catering lunch dinner menu drinks bakery order pickup breakfast reservations",
    "coffee pastry catering cake kitchen chef food delicious menu dining sandwiches lunch delivery",
  ],
  detail: [
    "detailing auto cars car paint vehicles packages wash coating ceramic interior exterior",
    "car mobile detailing protection auto detailing automotive polish vehicle wash wheels tint",
  ],
  barber: [
    "salon barber haircut book appointment schedule appointments stylist hair grooming barbershop",
    "book schedule visit appointment consultation available calendar reservation booking beauty spa treatments",
  ],
  photo: [
    "photographer gallery photography portfolio studio sessions portraits work weddings film",
    "photography wedding portraits gallery photos photographer creative portfolio projects architecture",
  ],
  garden: [
    "landscaping trees garden lawns lawn landscaping outdoor design plants landscape maintenance",
    "garden project yard grass mowing trimming irrigation sod landscape design planting lawn",
  ],
  build: [
    "construction estimate builders commercial painting contractors residential quote business project",
    "roofing plumbing hvac service repair contractor remodeling construction renovation project quote",
  ],
};
const tokenize = (s) => s.toLowerCase().match(/[a-z]{3,30}/g) || [];
const vocab = new Set(Object.values(samples).flat().flatMap(tokenize));
const models = Object.entries(samples).map(([key, lines]) => {
  const tokens = lines.flatMap(tokenize),
    counts = new Map();
  tokens.forEach((t) => counts.set(t, 1 + (counts.get(t) || 0)));
  return { key, counts, total: tokens.length + vocab.size };
});
export function classify(text) {
  const words = tokenize(text).filter((t) => vocab.has(t));
  const features = [...new Set(words)];
  if (features.length < 2) return "";
  const scores = models
    .map((m) => ({
      key: m.key,
      score: features.reduce(
        (sum, t) =>
          sum +
          Math.log((1 + (m.counts.get(t) || 0)) / m.total) *
            Math.min(3, words.filter((w) => w === t).length),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score);
  return scores[0].score - scores[1].score > 0.6 ? scores[0].key : "";
}

const topics = {
  garden:
    "Tree services|Tree service|Tree care|Tree removal|Hardscaping|Lawn care|Irrigation|Landscape design|Maintenance|Planting|Mowing|Pruning|Drainage|Sod|Landscaping",
  build:
    "Paving|Grading|Asphalt milling|Trucking|Sealcoating|Excavation|Concrete|Roofing|Painting|Kitchen remodeling|Remodeling|HVAC|Construction|Plumbing|Flooring|Electrical|Renovations|Repairs|Installation",
  cafe: "Coffee|Catering|Espresso|Breakfast|Lunch|Dinner|Pastries|Custom cakes|Sandwiches|Brunch|Pickup|Delivery",
  detail:
    "Ceramic coating|Paint correction|Interior detailing|Exterior detailing|Window tint|Mobile detailing|Hand wash",
  barber:
    "Haircuts|Beard trim|Color|Styling|Massage|Facials|Grooming|Consultation",
  photo:
    "Weddings|Portraits|Events|Elopements|Families|Photography|Architecture|Engagements",
  shop: "Accessories|Footwear|Clothing|Furniture|Home goods|Skincare|Jewelry|New arrivals|Best sellers|Gift cards",
  journal:
    "News|Interviews|Recipes|Travel|Guides|Research|Stories|Essays|Tutorials|Reviews",
};
export function signals(html, copy, category) {
  const city =
    html
      .match(/"addressLocality"\s*:\s*"([A-Za-z .'-]{2,36})"/i)?.[1]
      ?.trim() || "";
  const services = (topics[category] || "")
    .split("|")
    .filter((t) => t && new RegExp("\\b" + t + "\\b", "i").test(copy))
    .slice(0, 4);
  const actions = [
    ...html.matchAll(/<(?:a|button)\b[^>]{0,700}>([^<]{2,60})</gi),
  ]
    .slice(0, 120)
    .map((m) => m[1].trim());
  const target =
    category === "cafe"
      ? /\b(order|menu|pickup|reserve|reservation|delivery|catering)\b/i
      : category === "shop"
        ? /\b(shop|collection|browse|buy|products)\b/i
        : ["photo", "journal"].includes(category)
          ? /\b(portfolio|work|gallery|stories|read|articles|journal|collection)\b/i
          : /\b(estimate|quote|consultation|contact|book|schedule|visit|appointment|request service)\b/i;
  const action =
    actions
      .filter(
        (t) =>
          target.test(t) &&
          !/\b(careers?|jobs?|policy|legal|login|account|newsletter|employee|orders|cart|franchise|rewards|terms)\b/i.test(
            t,
          ),
      )
      .sort(
        (a, b) =>
          Number(/quote|estimate|consultation|order|book/i.test(b)) -
          Number(/quote|estimate|consultation|order|book/i.test(a)),
      )
      .find(
        (t) =>
          !/\b(in|a|an|the|to|for|your|our|my|by|on|at|with)$/i.test(t) &&
          /^(?:get|request|book|schedule|shop|order|reserve|read|view|contact|call|browse|see|start|buy)\b/i.test(
            t,
          ) &&
          /^[\w ’'&-]{3,32}$/.test(t),
      ) || "";
  const form = /<form\b/i.test(html),
    phone = /href\s*=\s*["']tel:/i.test(html);
  const accent =
    html.match(
      /<meta\b[^>]{0,150}name=["']theme-color["'][^>]{0,100}content=["'](#[a-f\d]{6})["']/i,
    )?.[1] || "";
  return { city, services, action, form, phone, accent };
}

// Trust explicit trade names before generic navigation like "shop" or "account".
export function industry(title, copy, lead = "") {
  // A trading name may describe an earlier line of business. Prefer a cluster of
  // specific services in prominent copy over a single word in the company name.
  const prominent = lead + " " + title + " " + copy.slice(0, 900);
  const road = /\b(?:paving|asphalt|sealcoating|roadwork)\b/i;
  if (
    road.test(prominent) &&
    /\b(?:milling|grading|resurfacing|trucking|driveways?|pavers?|parking lots?|asphalt paving)\b/i.test(
      prominent,
    )
  )
    return "build";
  const evidence = Object.entries(topics)
    .map(([key, words]) => {
      const score = words.split("|").reduce((n, t) => {
        const token = new RegExp("\\b" + t + "\\b", "i");
        return (
          n +
          (token.test(lead)
            ? 4
            : token.test(title)
              ? 2
              : token.test(copy.slice(0, 1800))
                ? 1
                : 0)
        );
      }, 0);
      return { key, score };
    })
    .sort((a, b) => b.score - a.score);
  if (
    lead.trim() &&
    evidence[0].score >= 6 &&
    evidence[0].score - evidence[1].score >= 3
  )
    return evidence[0].key;
  const direct = [
    [
      "garden",
      /\b(arborists?|tree (?:services?|care|removal)|lawn care|landscap(?:ing|ers?)|horticulture|garden design)\b/i,
    ],
    ["detail", /\b((?:car|auto|mobile) detailing|ceramic coating|car wash)\b/i],
    ["barber", /\b(barber(?:shop)?|hair salon|haircuts?|day spa)\b/i],
    [
      "cafe",
      /\b(coffee|bakery|caf[eé]|pizzeria|pastries|restaurant|bistro|catering)\b/i,
    ],
    [
      "build",
      /\b(construction|contractors?|roofing|plumb(?:ers?|ing)|hvac|remodeling|renovations?)\b/i,
    ],
    ["photo", /\b(photography|photographers?|wedding films?)\b/i],
    ["journal", /\b(journal|magazine|blog)\b/i],
  ];
  const from = (s) => direct.find(([, pattern]) => pattern.test(s))?.[0];
  return (
    from(title) ||
    classify(title) ||
    from(copy.slice(0, 420)) ||
    classify(title + " " + copy)
  );
}

function cleanSignal(value, limit = 90) {
  return (value || "")
    .replace(/<[^>]{0,1200}>/g, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&#(?:39|x27);|&apos;|&rsquo;/gi, "’")
    .replace(/&[\w#]{1,12};/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, limit);
}
export function brandSignals(html, current) {
  const read = (tag, attr) =>
    tag.match(
      new RegExp("\\s" + attr + "\\s*=\\s*([\"'])(.{1,512}?)\\1", "i"),
    )?.[2] || "";
  const head = html.slice(0, 130000);
  const meta = new Map();
  for (const tag of head.match(/<meta\b[^>]{1,1100}>/gi) || [])
    meta.set(
      (read(tag, "property") || read(tag, "name")).toLowerCase(),
      read(tag, "content"),
    );
  const visible = html.replace(
    /<(script|style|noscript|svg)\b[^>]*>[\s\S]*?<\/\1>/gi,
    " ",
  );
  const heading = cleanSignal(
    visible.match(/<h1\b[^>]*>([\s\S]{1,1500}?)<\/h1>/i)?.[1],
    92,
  );
  const description = cleanSignal(
    meta.get("description") || meta.get("og:description"),
    320,
  );
  const domain = new URL(current).hostname.replace(/^www\./, "").split(".")[0];
  const pieces = cleanSignal(head.match(/<title[^>]*>([^<]{1,500})/i)?.[1], 180)
    .split(/\s*(?:\||–|—|\s-\s|»)\s*/)
    .filter(
      (x) =>
        x.length > 1 &&
        x.length <= 60 &&
        !/^(home|welcome|contact us)$/i.test(x),
    );
  const brand = cleanSignal(
    meta.get("og:site_name") ||
      html.match(
        /"@type"\s*:\s*"(?:Organization|LocalBusiness)"[^{}]{0,400}?"name"\s*:\s*"([^"]{2,60})"/i,
      )?.[1] ||
      pieces.find(
        (x) => x.toLowerCase().replace(/[^a-z0-9]/g, "") === domain,
      ) ||
      pieces.find(
        (x) =>
          x.length <= 40 &&
          !/^(?:best|top|affordable|welcome|professional)\b/i.test(x),
      ) ||
      "",
    60,
  );
  const city = cleanSignal(
    description.match(
      /\b(?:in|based in|serving)\s+([A-Z][A-Za-z.'-]+(?: [A-Z][a-z]+){0,2}),\s*[A-Z]{2}\b/,
    )?.[1],
    36,
  );
  const tel =
    visible.match(/href\s*=\s*["']tel:([+0-9 ().-]{7,24})["']/i)?.[1] || "";
  const phone = tel.replace(/\D/g, "").length >= 7 ? tel : "";
  // Never proxy third-party assets or forward query strings or tracking data.
  const candidates = [
    meta.get("og:image"),
    meta.get("twitter:image"),
    ...(visible.match(/<img\b[^>]{1,950}>/gi) || [])
      .slice(0, 8)
      .map((tag) => read(tag, "src")),
  ];
  let image = "";
  for (const candidate of candidates) {
    if (
      !candidate ||
      /logo|icon|pixel|tracker|spacer|avatar|favicon/i.test(candidate)
    )
      continue;
    try {
      const u = new URL(candidate, current);
      if (
        u.origin === new URL(current).origin &&
        !u.username &&
        !u.password &&
        !u.search &&
        !u.hash &&
        /^\/[\w./%~-]{1,230}\.(?:webp|jpe?g|png|avif)$/i.test(u.pathname)
      ) {
        image = u.href;
        break;
      }
    } catch {}
  }
  const color =
    [
      meta.get("theme-color"),
      ...Array.from(
        head.matchAll(
          /--(?:brand|primary|accent|yellow|gold|color-primary)[\w-]*\s*:\s*(#[\da-f]{6})\b/gi,
        ),
        (m) => m[1],
      ),
    ].find(
      (x) => /^#[\da-f]{6}$/i.test(x || "") && !/^#(?:ffffff|000000)$/i.test(x),
    ) || "";
  return { heading, description, brand, image, color, phone, city };
}

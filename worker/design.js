// Compact nearest-neighbour language model. Fit once per isolate, never train on visitors.
const designModel = (() => {
  const examples = {
    "luxury magazine": [
      "luxury luxurious expensive premium high end upscale sophisticated elegant",
      "fashion magazine editorial designer boutique art gallery fine dining",
      "refined understated timeless polished classy chic quiet luxury hotel",
    ],
    "modern technology": [
      "tech startup modern futuristic digital sleek software company",
      "innovative technology futuristic modern cutting edge fintech neon",
      "sharp professional corporate polished business crisp trustworthy",
    ],
    "warm artisan": [
      "warm warmer welcoming friendly friendlier cozy cozier soft approachable inviting personal family",
      "hand crafted handmade local small batch artisan bakery cafe coffee",
      "rustic vintage nostalgic earthy homey farmhouse traditional heritage",
    ],
    "vivid playful": [
      "fun bright colorful vibrant playful whimsical colourful cheerful pop",
      "youthful friendly energetic quirky creative bubbly lively joyful punchy",
      "kids happy summer personality cheerful retro loud energy saturated colors",
    ],
    "natural organic": [
      "greenery organic garden nature earthy natural forest botanical outdoors",
      "sustainable wellness spa peaceful relaxing greenery plants eco calm",
      "trees outdoor landscape mountain lush leaves countryside natural light",
    ],
    "dramatic photography": [
      "immersive dramatic cinematic photography moody atmospheric movie film",
      "big photos showcase photography large images full bleed image first portfolio",
      "dark striking visual photo driven dramatic edge to edge pictures",
    ],
    "industrial utility": [
      "industrial rugged strong sturdy heavy duty tough masculine durable powerful",
      "construction contractor workwear workshop tools concrete steel asphalt road crew",
      "utilitarian technical blueprint mechanical engineering factory no nonsense",
    ],
    "clean minimal": [
      "minimal minimalist plain simple simpler clean cleaner uncluttered minimalism understated",
      "sleek simple minimal clean lines calm uncluttered streamlined",
      "apple brim spacious whitespace airy sparse tidy refined streamlined",
      "less clutter less busy less going on stripped back straightforward lighter",
    ],
  };
  const stop = new Set(
    "i it this make feel look our like the a my is an want give to be and for a at on from more of style please site change with design should website me need that very as can we could would you".split(
      " ",
    ),
  );
  function features(text) {
    const words = (text.toLowerCase().match(/[a-z]{2,}/g) || []).filter(
      (w) => !stop.has(w),
    );
    const terms = new Map();
    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      terms.set(word, 1);
      if (i) terms.set(words[i - 1] + " " + word, 1.5);
      if (word.length >= 5)
        for (let j = 0; j <= word.length - 4; j++)
          terms.set("~" + word.slice(j, j + 4), 0.27);
    }
    return terms;
  }
  const docs = Object.entries(examples).flatMap(([label, rows]) =>
    rows.map((t) => ({ label, f: features(t) })),
  );
  const df = new Map();
  for (const { f } of docs)
    for (const k of f.keys()) df.set(k, 1 + (df.get(k) || 0));
  function vector(f) {
    let norm = 0;
    for (const [k, val] of f) {
      if (!df.has(k)) {
        f.delete(k);
        continue;
      }
      const w = val * (1 + Math.log((docs.length + 1) / (df.get(k) + 1)));
      norm += w * w;
      f.set(k, w);
    }
    for (const [k, v] of f) f.set(k, v / Math.sqrt(norm));
    return f;
  }
  for (const d of docs) d.f = vector(d.f);
  return (text) => {
    const query = vector(features(text));
    const scores = new Map();
    for (const { label, f } of docs) {
      let similarity = 0,
        hits = 0;
      for (const [k, v] of f)
        if (query.has(k)) {
          similarity += v * query.get(k);
          if (!k.startsWith("~")) hits++;
        }
      if (hits || similarity > 0.26)
        scores.set(label, (scores.get(label) || 0) + similarity ** 2);
    }
    const best = [...scores].sort((a, b) => b[1] - a[1])[0];
    return best && best[1] > 0.016 ? best[0] : undefined;
  };
})();

// Copy is assembled from the selected service and a bounded library. No generated markup.
const designCopy = {
  build: [
    "What are you building next?",
    "Tell us about your project and where the work is needed.",
    "Discuss your project",
  ],
  garden: [
    "Start with your outdoor space.",
    "Show us your yard and tell us what you want to change.",
    "Plan my project",
  ],
  photo: [
    "What will you remember?",
    "Explore the portfolio, then share the date you have in mind.",
    "Check my date",
  ],
  detail: [
    "Give your car a fresh start.",
    "Choose a service and tell us what you drive.",
    "Choose a detail",
  ],
  shop: [
    "Find your next favorite.",
    "Browse the collection and choose what suits you.",
    "Browse the collection",
  ],
  cafe: [
    "What sounds good today?",
    "Explore the menu and pick out something for your next visit.",
    "Explore the menu",
  ],
  barber: [
    "Time for a fresh cut?",
    "Choose your service and find a time for your next visit.",
    "Choose a time",
  ],
  journal: [
    "A new perspective.",
    "Start with a story that catches your eye.",
    "Read the latest",
  ],
};
function designSuggestion({ note, kind, city, topics, goal }) {
  const t = note
    .toLowerCase()
    .replace(/["“][^"”]*["”]/g, "")
    .replace(/[’]/g, "'");
  const positive = t
    .replace(/\b(less busy|less clutter|less going on)\b/g, "minimal")
    .replace(
      /\b(?:avoid|without|not|don't want|nothing|less|never|no)\b[^,;.!?\n]{0,55}?(?=\b(?:but|instead|more|and|rather)\b|[,;.!?\n]|$)/g,
      " ",
    );
  const patch = {};
  const match = designModel(
    positive.replace(
      /\b(?:lead with|focus on|highlight|feature|emphasize|promote) [^,;.]+/g,
      "",
    ),
  );
  if (
    match &&
    !/\b(?:just|only)\s+(?:the\s+)?(?:headline|text|wording|button|copy)\b/.test(
      t,
    ) &&
    !(
      /\b(headline|subtitle|subheading|title|button|copy)\b/.test(t) &&
      !/\b(style|vibe|aesthetic|design|look|feel|theme|magazine|palette|layout)\b/.test(
        positive,
      )
    )
  )
    patch.direction = match;
  if (
    /\b(?:light|pale|off white|cream|ivory|white)\s+(?:background|backdrop|theme)\b/.test(
      positive,
    )
  )
    patch.background = "ivory";
  if (
    /\b(?:dark|black|charcoal)\s+(?:background|backdrop|theme|mode)\b/.test(
      positive,
    )
  )
    patch.background = "ink";
  if (/\b(?:monospaced?|typewriter)\b/.test(positive)) patch.font = "mono";
  else if (/\bsans[ -]?serif\b/.test(positive)) patch.font = "sans";
  else if (/\bserif\b/.test(positive)) patch.font = "serif";
  const align = positive.match(
    /\b(left|right|center|centre)(?:ed)?[ -]*(?:align|text|headline|heading|title|the text|the headline)|\balign (?:the )?(?:text |headline )?(?:to the )?(left|right|center|centre)\b/,
  );
  if (align)
    patch.alignment = (align[1] || align[2]).replace("centre", "center");
  if (
    /\b(?:more prominent|stand out|jump out|impossible to miss|pop out)\b/.test(
      positive,
    ) &&
    /button|cta/.test(t)
  )
    patch.size = "large";
  if (
    /\b(?:softer|softer edges|softer corners|curved|softer looking)\b/.test(
      positive,
    ) &&
    /button|cta/.test(t)
  )
    patch.shape = "pill";
  const copy = designCopy[kind];
  const services = topics
    .split("|")
    .filter(Boolean)
    .filter((x) => /^[\p{L}][\p{L} &.'’-]{1,31}$/u.test(x))
    .slice(0, 4);
  const place = /^[\p{L}][\p{L} .,'’-]{1,37}$/u.test(city) ? city : "";
  const focus =
    services.find((x) => positive.includes(x.toLowerCase())) || services[0];
  const local = place ? " in " + place : "";
  const rewrite =
    /\b(hero copy|new copy|rewrite (?:it|everything|the copy)|refresh (?:the )?(?:words|copy))\b/.test(
      positive,
    );
  const short = /\b(short|shorten|shorter|brief|concise|punchy)\b/.test(
    positive,
  );
  if (
    rewrite ||
    (/\b(headline|heading|title|tagline|hook|catchy|slogan|wording)\b/.test(
      positive,
    ) &&
      !align)
  ) {
    patch.headline = focus
      ? short
        ? focus + "."
        : goal === "0"
          ? "Planning " + focus.toLowerCase() + local + "?"
          : focus + local + "."
      : copy[0];
    if (focus && /\b(paving|grading|milling|asphalt)\b/i.test(focus) && !short)
      patch.headline = focus + " for your next project" + local + ".";
    if (!focus && short)
      patch.headline =
        [
          "Plan your project.",
          "Pick a time.",
          "Explore the collection.",
          "Let’s get started.",
          "Explore the work.",
          "Build your idea.",
        ][Number(goal)] || copy[0];
  }
  if (
    /\b(?:hide|remove|delete|drop|clear|no|without)\s+(?:the )?(?:subtitle|subheading|supporting line)/.test(
      t,
    )
  )
    patch.subtitle = "";
  else if (
    rewrite ||
    /\b(subtitle|subheading|blurb|description|supporting line|subhead|subtext|subline)\b/.test(
      positive,
    )
  ) {
    const names = services.slice(0, 3).map((x) => x.toLowerCase());
    const list =
      names.length < 2
        ? names[0]
        : names.slice(0, -1).join(", ") + " and " + names.at(-1);
    const phrase = list
      ? "Ask about " + list + (patch.headline ? "" : local) + "."
      : copy[1];
    patch.subtitle = short || phrase.length > 115 ? copy[1] : phrase;
  }
  if (
    /\b(?:button|cta|call to action)\b/.test(positive) &&
    /\b(?:rename|reword|rewrite|label|better wording|more inviting|more inviting text|friendlier)\b/.test(
      positive,
    )
  )
    patch.action = copy[2];
  return patch;
}
export async function design(req) {
  const start = performance.now();
  const reply = (status, body = {}) =>
    Response.json(body, {
      status,
      headers: {
        "Cache-Control": "private, no-store",
        "Server-Timing": "design;dur=" + (performance.now() - start).toFixed(2),
      },
    });
  if (
    req.method !== "POST" ||
    req.headers.get("origin") !== new URL(req.url).origin ||
    req.headers.get("content-type") !== "application/json"
  )
    return reply(403);
  if (!req.body || Number(req.headers.get("content-length")) > 4096)
    return reply(413);
  try {
    const reader = req.body.getReader(),
      decoder = new TextDecoder();
    let length = 0,
      raw = "";
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.length;
      if (length > 4096) {
        void reader.cancel();
        return reply(413);
      }
      raw += decoder.decode(value, { stream: true });
    }
    const data = JSON.parse(raw + decoder.decode());
    const limits = { note: 1000, topics: 160, city: 40, kind: 16, goal: 2 };
    if (
      !data ||
      Object.keys(data).length !== 5 ||
      Object.entries(limits).some(
        ([k, n]) => typeof data[k] !== "string" || data[k].length > n,
      ) ||
      !Object.hasOwn(designCopy, data.kind) ||
      !data.note.trim() ||
      !/^[0-5]$/.test(data.goal)
    )
      return reply(400);
    return reply(200, { patch: designSuggestion(data) });
  } catch {
    return reply(400);
  }
}

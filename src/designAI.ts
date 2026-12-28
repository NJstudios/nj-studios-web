import type { compose, Edits } from "./tune";
import { feedback } from "./feedback";
export type Draft = ReturnType<typeof compose>["data"];
const directions: Record<string, Edits> = {
  "luxury magazine": {
    layout: "Editorial",
    font: "serif",
    background: "ivory",
    accent: "#44322d",
  },
  "modern technology": {
    layout: "Bold",
    font: "sans",
    background: "midnight",
    accent: "#a8b6ff",
  },
  "warm artisan": {
    layout: "Editorial",
    font: "serif",
    background: "sand",
    accent: "#80432b",
  },
  "vivid playful": {
    layout: "Bold",
    font: "sans",
    background: "blush",
    accent: "#81237e",
  },
  "natural organic": {
    layout: "Full photo",
    font: "serif",
    background: "forest",
    accent: "#c7dfa7",
  },
  "dramatic photography": {
    layout: "Full photo",
    font: "sans",
    background: "ink",
    accent: "#f4e9dc",
  },
  "industrial utility": {
    layout: "Bold",
    font: "mono",
    background: "ink",
    accent: "#ffc444",
  },
  "clean minimal": {
    layout: "Editorial",
    font: "sans",
    background: "sky",
    accent: "#253c62",
  },
};
const choices = {
  layout: ["Bold", "Editorial", "Full photo"],
  font: ["serif", "sans", "mono"],
  alignment: ["left", "center", "right"],
  background: [
    "midnight",
    "forest",
    "wine",
    "ink",
    "ivory",
    "sand",
    "sky",
    "blush",
  ],
  position: [
    "top left",
    "top center",
    "top right",
    "middle left",
    "middle center",
    "middle right",
    "bottom left",
    "bottom center",
    "bottom right",
  ],
  shape: ["pill", "square", "default"],
  size: ["large", "regular", "small"],
  media: ["site", "sample", "none"],
  buttons: ["show", "hidden"],
};
const copy = { headline: 78, subtitle: 115, action: 32, secondary: 32 };
export function validatePatch(raw: string, data: Draft): Edits {
  const patch: Edits = {};
  const parsed = JSON.parse(raw.replace(/^```(?:json)?\s*|\s*```$/g, ""));
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
    return patch;
  for (const [k, val] of Object.entries(parsed)) {
    if (typeof val !== "string") continue;
    const v = val.trim().replace(/\s+/g, " ");
    if (v === Reflect.get(data, k)) continue;
    if (Object.hasOwn(choices, k) && Reflect.get(choices, k).includes(v))
      Reflect.set(patch, k, v);
    if (k === "accent" && /^#[0-9a-f]{6}$/i.test(v)) patch.accent = v;
    if (
      !/main button label|secondary button label|^https?|\bplaceholder\b/i.test(
        v,
      ) &&
      Object.hasOwn(copy, k) &&
      v.length <= Reflect.get(copy, k) &&
      (v || k === "subtitle" || k === "secondary") &&
      !/[|<>{}\x00-\x1f]|https?:|www\.|@|\d{5}|\d\s*%|\$|guarantee|javascript:/i.test(
        v,
      )
    )
      Reflect.set(patch, k, v);
  }
  return patch;
}

export function selectEdits(text: string, data: Draft, raw: string): Edits {
  const patch = validatePatch(raw, data);
  const exact = feedback(text, !!data.number).patch;
  for (const key of Object.keys(patch) as (keyof Edits)[]) {
    if (exact[key] !== undefined) delete patch[key];
  }
  {
    const direction = JSON.parse(
      raw.replace(/^```(?:json)?\s*|\s*```$/g, ""),
    )?.direction;
    const style = direction;
    if (typeof style === "string" && Object.hasOwn(directions, style)) {
      for (const [k, v] of Object.entries(directions[style]))
        if (
          !Object.hasOwn(patch, k) &&
          !Object.hasOwn(exact, k) &&
          Reflect.get(data, k) !== v
        )
          Reflect.set(patch, k, v);
    }
  }
  // A specific color/label/placement already rendered by the instant editor wins.
  if (
    /#[\da-f]{6}\b|\b(blue|green|red|gold|yellow|orange|purple|pink|navy|black|white|teal|lime|emerald|cyan|burgundy|coral|lavender|mint|turquoise)\b/i.test(
      text,
    )
  )
    delete patch.accent;
  if (/\b(bold|editorial|full photo)\b/i.test(text)) delete patch.layout;
  if (
    /\b(clear|hide|remove|delete|without|no)\b[^.]{0,18}\b(subtitle|subheading|supporting line)\b/i.test(
      text,
    )
  )
    patch.subtitle = "";
  if (
    patch.headline &&
    !/\b(?:headline|heading|title|copy|tagline|rewrite|refresh|hook|slogan|wording|catchy)\b/i.test(
      text,
    )
  )
    delete patch.headline;
  return patch;
}

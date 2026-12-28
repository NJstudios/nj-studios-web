import { feedback } from "./feedback";
import { useEffect, useRef } from "react";
import type { Site } from "./catalog";
export type Edits = Partial<
  Record<
    | "simplicity"
    | "subtitle"
    | "alignment"
    | "font"
    | "background"
    | "layout"
    | "accent"
    | "headline"
    | "action"
    | "service"
    | "topics"
    | "city"
    | "brand"
    | "media"
    | "buttons"
    | "secondary"
    | "position"
    | "shape"
    | "size",
    string
  >
>;
export type Findings = {
  services: string[];
  city: string;
  action: string;
  accent: string;
  form: boolean;
  phone: boolean;
  brand?: string;
  heading?: string;
  image?: string;
  number?: string;
};
const colors: Record<string, string> = {
  lime: "#c2fa38",
  emerald: "#088762",
  cyan: "#00cddd",
  burgundy: "#8a2443",
  coral: "#ff795e",
  lavender: "#bda7ff",
  mint: "#86e6bd",
  turquoise: "#29cbb1",
  blue: "#408aff",
  green: "#68cd90",
  red: "#ee4545",
  gold: "#ffc724",
  yellow: "#ffdb38",
  orange: "#ff793a",
  purple: "#ae93ff",
  pink: "#ffadc4",
  navy: "#203458",
  black: "#131417",
  white: "#ffffff",
  teal: "#1cbbaa",
};
export function compose(
  site: Site,
  brand: string,
  goal: number,
  info: Findings | undefined,
  notes: string,
  edits: Edits,
) {
  const { patch, point } = feedback(notes, !!info?.number);
  const settings = { ...patch, ...edits };
  const words = notes
    .replace(/["“][^"”]*["”]/g, "")
    .toLowerCase()
    .split(/[,;.!?\n]/)
    .filter(
      (x) =>
        !/\b(no|never|avoid|without|don’t|don't|not|remove|less)\b/.test(x),
    )
    .join(" ");
  const changes: string[] = [];
  const services =
    edits.topics === undefined
      ? info?.services || []
      : [
          ...new Set(
            edits.topics
              .split(/[,|]/)
              .map((t) => t.trim().slice(0, 32))
              .filter(Boolean),
          ),
        ].slice(0, 4);
  const lead = services.find(
    (x) =>
      words.includes(x.toLowerCase()) &&
      /\b(lead|focus|first|feature|highlight|promote|emphasize)\b/.test(words),
  );
  const service = edits.service ?? lead;
  if (lead && edits.service === undefined) changes.push(lead + " first");
  const topics = service
    ? [service, ...services.filter((x) => x !== service)]
    : services;
  const inferred = /\b(bold|dark|industrial|modern|punchy)\b/.test(words)
    ? "Bold"
    : /\b(editorial|light|softer|elegant|minimal|warm)\b/.test(words)
      ? "Editorial"
      : /\b(full photo|full bleed|immersive|larger photo)\b/.test(words)
        ? "Full photo"
        : "";
  const layout =
    edits.layout ||
    inferred ||
    (["build", "detail"].includes(site.key)
      ? "Bold"
      : ["journal", "shop"].includes(site.key)
        ? "Editorial"
        : "Full photo");
  if (inferred && !edits.layout) changes.push(layout);
  const color = words.match(
    /#[a-f0-9]{6}\b|\b(?:lime|emerald|cyan|burgundy|coral|lavender|mint|turquoise|blue|green|red|gold|yellow|orange|purple|pink|navy|black|white|teal)\b/i,
  )?.[0];
  const accent =
    edits.accent ||
    (color && (colors[color] || color)) ||
    info?.accent ||
    site.accent;
  if (color && !edits.accent) changes.push(color);
  const target =
    /\b(miss|missed|missing) (?:phone )?calls|after hours|call ?backs/.test(
      words,
    )
      ? "Request a callback"
      : /\b(call|calls|phone)\b/.test(words)
        ? "Call us"
        : /\b(bookings?|appointments?|schedule)\b/.test(words)
          ? "Book a visit"
          : /\b(quotes?|estimates?)\b/.test(words)
            ? "Request a quote"
            : /\b(shop|sales|orders?)\b/.test(words)
              ? site.key === "cafe"
                ? "Order online"
                : "Shop now"
              : "";
  if (target && !settings.action && !patch.secondary) changes.push(target);
  const action =
    settings.action?.trim() ||
    (!patch.secondary && target) ||
    (goal === 1
      ? "Book a visit"
      : goal === 2 && !["shop", "cafe"].includes(site.key)
        ? "Shop now"
        : goal === 0 && !/quote|estimate|consult/i.test(info?.action || "")
          ? "Request a quote"
          : info?.action || site.cta);
  const city = edits.city ?? info?.city ?? "";
  const original = info?.heading?.replace(/^welcome (to|back).*$/i, "").trim();
  const headline =
    settings.headline?.trim() ||
    (edits.topics === undefined && !service && original && original.length >= 5
      ? original
      : "") ||
    (topics[0] ? topics[0] + (city ? " in " + city : "") + "." : site.title);
  const image = ["sample", "none"].includes(settings.media || "")
    ? ""
    : info?.image || "";
  const position = settings.position || "middle left",
    buttons = settings.buttons || "show";
  const secondary =
    settings.secondary?.trim() === action
      ? action === "Call us"
        ? "Request a quote"
        : "Contact us"
      : settings.secondary?.trim() || "";
  const size = settings.size || "regular",
    shape = settings.shape || "default",
    media = settings.media || (info?.image ? "site" : "sample");
  if (patch.headline && !edits.headline) changes.push("Headline");
  if (patch.media && !edits.media)
    changes.push(patch.media === "none" ? "Photo hidden" : "Photo restored");
  if (patch.action && !edits.action) changes.push(action);
  if (buttons === "hidden") changes.push("Buttons hidden");
  else if (
    patch.buttons ||
    patch.position ||
    patch.size ||
    patch.shape ||
    point
  )
    changes.push(
      [
        secondary ? "Two buttons" : "Button",
        position,
        size === "regular" ? "" : size,
        shape === "default" ? "" : shape,
      ]
        .filter(Boolean)
        .join(" · "),
    );

  const {
    subtitle = "",
    alignment = "left",
    font = "auto",
    background = "auto",
  } = edits;
  const simplicity =
    edits.simplicity ??
    (/\b(simple|simplicity|minimalist|clean and minimal|plain|uncluttered|less busy|like brim)\b/i.test(
      notes,
    )
      ? "simple"
      : "full");
  const data = {
    simplicity,
    subtitle,
    alignment,
    font,
    background,
    preview: edits.brand?.trim() || brand,
    layout,
    accent,
    action,
    topics: topics.join("|"),
    headline,
    city,
    image,
    secondary,
    position:
      simplicity === "simple" && !settings.position
        ? "middle center"
        : position,
    size,
    shape,
    media,
    buttons,
    number: info?.number || "",
    goal: String(goal),
  };
  const brief = [
    simplicity === "simple" ? "Simple design" : "Full design",
    layout,
    accent,
    headline,
    action,
    topics.join(", "),
    media === "none" ? "No photo" : image ? "Homepage photo" : "Sample photo",
    buttons === "hidden"
      ? "Hide buttons"
      : [secondary, data.position, size, shape].filter(Boolean).join(" / "),
    city,
    subtitle,
    alignment,
    font,
    background,
  ]
    .filter(Boolean)
    .join(" · ");
  return { data, brief, changes, point: point && buttons !== "hidden" };
}
export function DraftFrame({
  site,
  data,
  expanded = false,
}: {
  site: Site;
  data: ReturnType<typeof compose>["data"];
  expanded?: boolean;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const encoded = new URLSearchParams(data).toString();
  useEffect(() => {
    const update = () =>
      frame.current?.contentWindow?.postMessage(
        { type: "brim-design", encoded },
        location.origin,
      );
    const ready = (e: MessageEvent) => {
      if (
        e.origin === location.origin &&
        e.source === frame.current?.contentWindow &&
        e.data === "brim-ready"
      )
        update();
    };
    window.addEventListener("message", ready);
    update();
    return () => window.removeEventListener("message", ready);
  }, [encoded, site.key]);
  return (
    <iframe
      ref={frame}
      title={
        expanded ? "Explore sample website" : "Personalized design concept"
      }
      tabIndex={expanded ? 0 : -1}
      scrolling={expanded ? "auto" : "no"}
      onLoad={(e) =>
        e.currentTarget.contentWindow?.postMessage(
          { type: "brim-design", encoded },
          location.origin,
        )
      }
      src={"/concept/" + site.key + "/#preview=Brim"}
    />
  );
}
export function Tuner({
  data,
  info,
  edits,
  update,
  reset,
}: {
  data: ReturnType<typeof compose>["data"];
  info?: Findings;
  edits: Edits;
  update: (e: Edits) => void;
  reset: () => void;
}) {
  return (
    <div className="tuneB">
      <button
        className="simpleSwitch"
        type="button"
        role="switch"
        aria-label="Simple"
        aria-checked={data.simplicity === "simple"}
        onClick={() =>
          update({
            simplicity: data.simplicity === "simple" ? "full" : "simple",
          })
        }
      >
        <span>Simple</span>
        <i aria-hidden="true" />
      </button>
      <div className="modesB" aria-label="Choose layout" role="group">
        {["Bold", "Editorial", "Full photo"].map((v) => (
          <button
            type="button"
            key={v}
            aria-pressed={v === data.layout}
            onClick={() => update({ layout: v })}
          >
            {v}
          </button>
        ))}
        <label title="Accent color" style={{ background: data.accent }}>
          <input
            aria-label="Accent color"
            type="color"
            value={data.accent}
            onChange={(e) => update({ accent: e.target.value })}
          />
        </label>
      </div>
      <details>
        <summary>Edit text &amp; details</summary>
        <div className="editB">
          <label>
            Business name
            <input
              maxLength={60}
              value={edits.brand ?? data.preview}
              onChange={(e) => update({ brand: e.target.value })}
            />
          </label>
          <label>
            Button text
            <input
              maxLength={32}
              value={edits.action ?? data.action}
              onChange={(e) =>
                update({ action: e.target.value, buttons: "show" })
              }
            />
          </label>
          <label>
            Second button
            <input
              maxLength={32}
              value={edits.secondary ?? data.secondary}
              placeholder="Optional"
              onChange={(e) =>
                update({ secondary: e.target.value, buttons: "show" })
              }
            />
          </label>
          <label>
            Button size
            <select
              value={data.size}
              onChange={(e) => update({ size: e.target.value })}
            >
              <option value="small">Small</option>
              <option value="regular">Regular</option>
              <option value="large">Large</option>
            </select>
          </label>
          <label className="wideB">
            Headline
            <input
              maxLength={92}
              value={edits.headline ?? data.headline}
              onChange={(e) => update({ headline: e.target.value })}
            />
          </label>
          <label className="wideB">
            Supporting line
            <input
              maxLength={115}
              value={data.subtitle}
              placeholder="Optional"
              onChange={(e) => update({ subtitle: e.target.value })}
            />
          </label>
          <label>
            Typeface
            <select
              value={data.font}
              onChange={(e) => update({ font: e.target.value })}
            >
              {["auto", "sans", "serif", "mono"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label>
            Background
            <select
              value={data.background}
              onChange={(e) => update({ background: e.target.value })}
            >
              {[
                "auto",
                "midnight",
                "ink",
                "wine",
                "forest",
                "ivory",
                "sand",
                "sky",
                "blush",
              ].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <label className="wideB">
            Services or products · up to four
            <input
              maxLength={134}
              placeholder="Separate with commas"
              value={edits.topics ?? info?.services.join(", ") ?? ""}
              onChange={(e) =>
                update({ topics: e.target.value, service: undefined })
              }
            />
          </label>
          <label>
            Location
            <input
              maxLength={36}
              value={data.city}
              onChange={(e) => update({ city: e.target.value })}
            />
          </label>
          {!!data.topics && (
            <label>
              Lead service
              <select
                value={edits.service ?? ""}
                onChange={(e) => update({ service: e.target.value })}
              >
                <option value="">Automatic</option>
                {data.topics.split("|").map((v) => (
                  <option key={v}>{v}</option>
                ))}
              </select>
            </label>
          )}
          {
            <label>
              Photography
              <select
                value={data.media}
                onChange={(e) => update({ media: e.target.value })}
              >
                {info?.image && <option value="site">From my site</option>}
                <option value="none">No photo</option>
                <option value="sample">Sample photo</option>
              </select>
            </label>
          }
        </div>
      </details>
      <button type="button" className="resetB" onClick={reset}>
        Reset design
      </button>
    </div>
  );
}

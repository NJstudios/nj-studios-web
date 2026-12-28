import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpRight, ArrowRight, Check, Menu } from "lucide-react";
import { type Site, photo } from "./catalog";
import { Concept, Dialog } from "./concept";
import "./draft.css";
const heads: Record<string, string> = {
  garden: "Room to grow.",
  build: "From plans to place.",
  cafe: "Fresh from the kitchen.",
  barber: "Time for you.",
  detail: "Every inch, considered.",
  shop: "Find your next favorite.",
  photo: "A closer look.",
  journal: "Worth the read.",
};
export default function Draft({
  site: base,
  params: initial,
}: {
  site: Site;
  params: URLSearchParams;
}) {
  const [live, setLive] = useState<URLSearchParams>();
  useEffect(() => {
    if (window.parent === window) return;
    const receive = (e: MessageEvent) => {
      if (
        e.origin !== location.origin ||
        e.source !== window.parent ||
        e.data?.type !== "brim-design" ||
        typeof e.data.encoded !== "string" ||
        e.data.encoded.length > 6000
      )
        return;
      setLive(new URLSearchParams(e.data.encoded));
      pick(0);
      toggle(false);
      view(false);
    };
    window.addEventListener("message", receive);
    window.parent.postMessage("brim-ready", location.origin);
    return () => window.removeEventListener("message", receive);
  }, []);
  const p = live || initial,
    s = { ...base, name: live?.get("preview")?.slice(0, 60) || base.name };
  const [broken, fail] = useState("");
  const image = live?.get("image") || "";
  const useImage = image.startsWith("https://") && image !== broken;
  const phone = live
    ?.get("number")
    ?.replace(/^\+?1?(\d{3})(\d{3})(\d{4})$/, "($1) $2-$3");
  const layout = live?.get("layout") || "Full photo";
  const [index, pick] = useState(0),
    [open, toggle] = useState(false),
    [tour, view] = useState(false),
    [done, send] = useState(false);
  const city = p.get("city")?.slice(0, 36),
    accent = p.get("accent") || "",
    parts =
      p
        .get("topics")
        ?.split("|")
        .filter(Boolean)
        .slice(0, 4)
        .map((v) => v.slice(0, 32)) || [];
  const choices = parts.length ? parts : s.items.slice(0, 3);
  const action =
    p.get("action")?.slice(0, 32) ||
    (
      {
        "0": "Request a quote",
        "1": "Book a visit",
        "2": s.key === "cafe" ? "Order online" : "Shop now",
        "4": "Browse work",
      } as Record<string, string>
    )[p.get("goal") || ""] ||
    s.cta;
  const [row, column] = (live?.get("position") || "middle left").split(" ");
  const [sampleLabel, label] = useState("");
  const links =
    live?.get("buttons") === "hidden"
      ? []
      : [action, live?.get("secondary")].filter((a): a is string => !!a);
  const heading =
    !index && live?.get("headline")
      ? live.get("headline")!.slice(0, 92)
      : parts.length
        ? parts[index] + (city ? " in " + city : "") + "."
        : heads[s.key] || s.title;
  const tone = /^#[a-f0-9]{6}$/i.test(accent) ? accent : s.accent;
  const bright =
    [0.299, 0.587, 0.114].reduce(
      (v, n, i) => v + n * parseInt(tone.slice(1 + 2 * i, 3 + 2 * i), 16),
      0,
    ) > 148;
  const palettes: Record<string, string> = {
    midnight: "#101931",
    forest: "#0b352b",
    wine: "#421726",
    ink: "#131419",
    ivory: "#faf6eb",
    sand: "#e6d7c1",
    sky: "#dcecff",
    blush: "#f6e4e3",
  };
  const bg = live?.get("background") || "auto";
  const light = ["ivory", "sand", "sky", "blush"].includes(bg);
  if (tour)
    return (
      <>
        <button
          className="draftBack"
          onClick={() => {
            view(false);
            window.scrollTo(0, 0);
          }}
        >
          ← Your draft · Explore sample interactions
        </button>
        <Concept s={s} embedded />
      </>
    );
  return (
    <div
      className={"draftB " + s.key}
      data-layout={layout}
      data-simple={live?.get("simplicity") === "simple" ? "yes" : "no"}
      data-paper={
        Object.hasOwn(palettes, bg) ? (light ? "light" : "dark") : undefined
      }
      data-font={live?.get("font")}
      data-copy={live?.get("alignment")}
      data-photo={live?.get("media")}
      style={
        {
          "--paper": palettes[bg],
          "--accent": tone,
          "--ink": bright ? "#121211" : "#fff",
        } as CSSProperties
      }
    >
      {live?.get("media") !== "none" && (
        <img
          referrerPolicy="no-referrer"
          onError={() => {
            if (useImage) fail(image);
          }}
          src={
            useImage
              ? image
              : photo(
                  index && !parts.length
                    ? s.gallery[(index - 1) % s.gallery.length]
                    : s.photo,
                )
          }
          alt=""
        />
      )}
      <header>
        <b>{s.name}</b>
        {phone && <span className="phoneB">{phone}</span>}
        <button onClick={() => view(true)}>
          <span>Explore sample site</span> <Menu size={19} />
        </button>
      </header>
      <section data-row={row}>
        <div className="draftCopyB">
          <small>
            {city || s.industry}　 /　0{index + 1}
          </small>
          <h1
            style={{
              fontSize:
                heading.length > 62
                  ? "clamp(30px,4.3vw,66px)"
                  : heading.length > 32
                    ? "clamp(36px,5.4vw,84px)"
                    : undefined,
            }}
          >
            {heading}
          </h1>
          {!index && live?.get("subtitle") && (
            <p className="sublineB">{live.get("subtitle")}</p>
          )}
        </div>
        {links.length > 0 && (
          <div
            className="draftActionsB"
            data-align={column}
            data-shape={live?.get("shape")}
            data-size={live?.get("size")}
          >
            {links.map((name, i) => (
              <button
                key={i}
                onClick={() => {
                  if (
                    !i &&
                    ["shop", "journal", "photo", "cafe"].includes(s.key) &&
                    !/call|quote|contact/i.test(name)
                  )
                    view(true);
                  else {
                    label(name);
                    send(false);
                    toggle(true);
                  }
                }}
              >
                {name}
                {phone && /^call\b/i.test(name) && !/[0-9]/.test(name)
                  ? " " + phone
                  : null}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        )}
      </section>
      <div className="draftList">
        {choices.map((v, i) => (
          <button key={i} aria-pressed={i === index} onClick={() => pick(i)}>
            <small>0{i + 1}</small>
            {v}
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
      {open && (
        <Dialog close={() => toggle(false)}>
          <form
            className="draftDialog"
            onSubmit={(e) => {
              e.preventDefault();
              send(true);
            }}
          >
            <small>Sample only · Nothing sent</small>
            <h2>{done ? "That’s it." : sampleLabel}</h2>
            {done ? (
              <button type="button" onClick={() => toggle(false)}>
                Close <Check />
              </button>
            ) : (
              <>
                <label>
                  Interested in
                  <select value={index} onChange={(e) => pick(+e.target.value)}>
                    {choices.map((v, i) => (
                      <option value={i} key={i}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Preferred timing
                  <select>
                    <option>This week</option>
                    <option>Next week</option>
                    <option>Flexible</option>
                  </select>
                </label>
                <button>
                  Try the request <ArrowRight />
                </button>
              </>
            )}
          </form>
        </Dialog>
      )}
    </div>
  );
}

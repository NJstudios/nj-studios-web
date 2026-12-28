import { useState, type CSSProperties } from "react";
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
  site: s,
  params: p,
}: {
  site: Site;
  params: URLSearchParams;
}) {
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
  const heading = parts.length
    ? parts[index] + (city ? " in " + city : "") + "."
    : heads[s.key] || s.title;
  const tone = /^#[a-f0-9]{6}$/i.test(accent) ? accent : s.accent;
  const bright =
    [0.299, 0.587, 0.114].reduce(
      (v, n, i) => v + n * parseInt(tone.slice(1 + 2 * i, 3 + 2 * i), 16),
      0,
    ) > 148;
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
      style={
        {
          "--accent": tone,
          "--ink": bright ? "#121211" : "#fff",
        } as CSSProperties
      }
    >
      <img
        key={index}
        src={photo(index ? s.gallery[(index - 1) % s.gallery.length] : s.photo)}
        alt=""
      />
      <header>
        <b>{s.name}</b>
        <button onClick={() => view(true)}>
          Explore sample site <Menu size={19} />
        </button>
      </header>
      <section>
        <small>
          {city || s.industry}　 /　0{index + 1}
        </small>
        <h1
          style={{
            fontSize: heading.length > 32 ? "clamp(42px,6vw,90px)" : undefined,
          }}
        >
          {heading}
        </h1>
        <button
          onClick={() => {
            if (["shop", "journal", "photo", "cafe"].includes(s.key))
              view(true);
            else {
              send(false);
              toggle(true);
            }
          }}
        >
          {action} <ArrowUpRight />
        </button>
      </section>
      <div className="draftList">
        {choices.map((v, i) => (
          <button key={v} aria-pressed={i === index} onClick={() => pick(i)}>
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
            <h2>{done ? "That’s it." : action}</h2>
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

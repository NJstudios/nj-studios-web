import { useState, useEffect } from "react";
import { ArrowUpRight, ArrowRight, Bookmark, Search } from "lucide-react";
import { Store } from "./store";
import { Cover, Dialog, Sample } from "./concept";
import { photo, type Site } from "./catalog";
import "./editorial.css";

const projects = [
  [
    "2,480 sq ft",
    "11 months",
    "New construction",
    "The angled roof keeps the terrace usable in summer. From the living room, the glazing frames the tree canopy instead of the neighboring drive.",
  ],
  [
    "380 sq ft",
    "9 weeks",
    "Interior renovation",
    "A recessed bank of cabinets hides the appliances. Keeping the work triangle tight leaves a clear path through the room on busy mornings.",
  ],
  [
    "640 sq ft",
    "5 months",
    "Structural addition",
    "Wide boards run in the same direction as the original floor. A strip of high windows keeps the older rooms bright.",
  ],
];
const fieldNotes = [
  "The afternoon wind died before the last of the sun reached the boathouse. I waited for the line of the roof to settle in the water, then made a single exposure.",
  "The trees were still in shade. Looking through the long end of the lens brought the bright seams in the rock forward, almost within reach.",
  "I knew where the first light would fall. What I missed on the scouting walk was the thin band of blue between one ridge and the next.",
];
const endings = [
  "The following Friday I packed before lunch and went back. This time I knew the sound that woke me at five belonged to a delivery truck on the other side of the hill. I could hear it shift gears. Oddly, I slept better.",
  "When I got home, I put the drawings side by side on the kitchen floor. My favorite was the one where the pencil had caught on the paper. A small, stubborn hook of graphite. It looked exactly like the river.",
  "That evening I unfolded the map to see where we had stopped. We were close enough to the summit to have made it in another fifteen minutes. Neither of us could remember who had first suggested turning around.",
];
export function Extra({ s }: { s: Site }) {
  if (s.key === "shop" || s.key === "cafe") return <Store s={s} />;
  return <Stories s={s} />;
}
function Stories({ s }: { s: Site }) {
  const journal = s.key === "journal",
    build = s.key === "build",
    art = s.key === "photo";
  const cats = journal
    ? ["Camping", "Water", "Trails"]
    : build
      ? ["New builds", "Remodels", "Additions"]
      : ["Lakes", "Mountains", "Mountains"];
  const [q, search] = useState(""),
    [cat, filter] = useState("All"),
    [mode, show] = useState(""),
    [item, pick] = useState(0),
    [saved, mark] = useState<number[]>([]);
  const items = s.items
    .map((_, i) => i)
    .filter(
      (i) =>
        (cat === "All" ||
          (cat === "Saved" ? saved.includes(i) : cat === cats[i])) &&
        [s.items[i], cats[i], s.desc[i], endings[i]]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase().trim()),
    );
  const label = journal
    ? "Subscribe"
    : build
      ? "Request a quote"
      : "Book a shoot";
  const list = () => document.getElementById("collection")?.scrollIntoView();
  function go(next: string) {
    if (location.hash.startsWith("#item-"))
      history.replaceState(null, "", location.pathname + location.search);
    show(next);
  }
  const action = () => go("form");
  useEffect(() => {
    const navigate = () => {
      const match = /^#item-([0-2])$/.exec(location.hash);
      if (match) {
        pick(Number(match[1]));
        show("item");
      } else show("");
    };
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  const kind = journal ? "story" : art ? "series" : "project";
  const isSaved = saved.includes(item);
  return (
    <>
      <Cover s={s} action={build ? action : list} />
      <nav className="conceptnav">
        <button onClick={list}>
          {journal ? "Articles" : art ? "Portfolio" : "Projects"}
        </button>
        <button onClick={action}>
          {label} <ArrowUpRight size={16} />
        </button>
      </nav>
      <section id="collection" className="editorial">
        <div className="editionhead">
          <h2>
            {build
              ? "Recent projects"
              : journal
                ? "From the field"
                : "Selected series"}
          </h2>
          {journal ? (
            <div className="storysearch">
              <Search size={17} />
              <input
                aria-label="Search articles"
                type="search"
                placeholder="Search the journal"
                value={q}
                onChange={(e) => search(e.target.value)}
              />
            </div>
          ) : (
            <small>
              {art
                ? "Landscapes / 01 – 03"
                : "Residential portfolio  /  Atlanta, GA"}
            </small>
          )}
        </div>
        <div className="filters">
          {["All", ...new Set(cats), ...(journal ? ["Saved"] : [])].map((c) => (
            <button key={c} aria-pressed={cat === c} onClick={() => filter(c)}>
              {c}
              {c === "Saved" ? " (" + saved.length + ")" : ""}
            </button>
          ))}
        </div>
        {!items.length && (
          <div className="emptylist">
            {cat === "Saved" && !saved.length
              ? "Open a story and save it for this visit."
              : "No matches in this collection."}{" "}
            <button
              onClick={() => {
                filter("All");
                search("");
              }}
            >
              Show all
            </button>
          </div>
        )}
        <div className="shelf">
          {items.map((i) => (
            <a key={i} href={"#item-" + i}>
              <div className="storyphoto">
                <img
                  loading="lazy"
                  src={photo(s.gallery[i])}
                  alt={s.items[i]}
                />
              </div>
              <div className="storylabel">
                <div>
                  <small>
                    {art ? "0" + (i + 1) + " / " : ""}
                    {cats[i]}
                    {journal
                      ? " · 1 min read"
                      : build
                        ? " · " + projects[i][0]
                        : ""}
                  </small>
                  <h3>{s.items[i]}</h3>
                </div>
                <ArrowUpRight />
              </div>
              {!art && <p>{s.desc[i].split("||")[0]}</p>}
            </a>
          ))}
        </div>
      </section>
      <section className="signoff">
        <div>
          <small>
            {journal
              ? "Monthly letter"
              : build
                ? "Start a project"
                : "Commission a series"}
          </small>
          <h2>
            {journal
              ? "A field note in your inbox"
              : art
                ? "A place you have in mind?"
                : "What are you planning?"}
          </h2>
        </div>
        <button onClick={action}>
          {label}
          <ArrowRight size={19} />
        </button>
      </section>
      {mode && (
        <Dialog key={mode + item} close={() => go("")}>
          {mode === "item" ? (
            <div className="reader">
              <img alt={s.items[item]} src={photo(s.gallery[item])} />
              <div className="storytext">
                <small>
                  {s.name} / {cats[item]}
                  {journal ? " · 1 min read" : ""}
                </small>
                <h2>{s.items[item]}</h2>
                {build && (
                  <div className="specs">
                    {projects[item].slice(0, 3).map((x) => (
                      <span key={x}>{x}</span>
                    ))}
                  </div>
                )}
                {s.desc[item].split("||").map((p) => (
                  <p key={p}>{p}</p>
                ))}
                <p>
                  {journal
                    ? endings[item]
                    : art
                      ? fieldNotes[item]
                      : projects[item][3]}
                </p>
                <div className="filters">
                  <a href={"#item-" + ((item + 1) % 3)}>
                    Next {kind} <ArrowRight size={16} />
                  </a>
                  <button onClick={action}>{label}</button>
                  {journal && (
                    <button
                      aria-pressed={isSaved}
                      onClick={() =>
                        mark(
                          isSaved
                            ? saved.filter((x) => x !== item)
                            : [...saved, item],
                        )
                      }
                    >
                      <Bookmark size={16} />
                      {isSaved ? "Saved" : "Save story"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <Sample label={label}>
              {journal ? (
                <label>
                  What would you like to read?
                  <select>
                    <option>All stories · monthly</option>
                    <option>Trail notes only</option>
                    <option>Water and camping</option>
                  </select>
                </label>
              ) : (
                <>
                  <label>
                    {art ? "Visual reference" : "Project reference"}
                    <select defaultValue={s.items[item]}>
                      {s.items.map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                      <option>Something different</option>
                    </select>
                  </label>
                  <label>
                    {art ? "Session type" : "Estimated budget"}
                    <select>
                      {(art
                        ? [
                            "Editorial commission",
                            "Personal session",
                            "Commercial licensing",
                          ]
                        : [
                            "Still exploring",
                            "Under $50,000",
                            "$50,000 – $150,000",
                            "Over $150,000",
                          ]
                      ).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {art
                      ? "Location, date and intended use"
                      : "Location, scope and timing"}
                    <textarea
                      required
                      placeholder={
                        art
                          ? "Lakefront at sunrise in early May"
                          : "Kitchen renovation in Atlanta next spring"
                      }
                    />
                  </label>
                </>
              )}
            </Sample>
          )}
        </Dialog>
      )}
    </>
  );
}

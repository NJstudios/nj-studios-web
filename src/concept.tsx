import {bookingLink} from "./bookingLinks";
import { Extra } from "./extra";
import {
  useState,
  type ReactNode,
  type CSSProperties,
  useEffect,
  useRef,
} from "react";
import {
  Scissors,
  Leaf,
  ChevronLeft,
  X,
  Plus,
  ShoppingBag,
} from "lucide-react";
import { type Site, identity, photo } from "./catalog";
import "./concept.css";
import "./local.css";
import { MapPin, ArrowUpRight, Clock3, ChevronRight } from "lucide-react";
export const theme = (s: Site) =>
  ({ "--tone": s.accent, "--font": identity.font }) as CSSProperties;
export function Cover({
  s,
  action,
  small = false,
}: {
  s: Site;
  action?: () => void;
  small?: boolean;
}) {
  const Element = small ? "span" : "button";
  return (
    <div className={"cover " + s.key} style={theme(s)}>
      <div className="scene">
        <img src={photo(s.photo)} alt="" />
        <div className="brandline">
          <strong>
            {identity.logo ? (
              <img src={identity.logo} alt="" />
            ) : s.key === "garden" ? (
              <Leaf />
            ) : s.key === "barber" ? (
              <Scissors />
            ) : s.key === "detail" ? (
              <i />
            ) : null}
            {s.name}
          </strong>
          <span>{s.tag}</span>
          <Element onClick={action}>{s.cta}</Element>
        </div>
        <div className="statement">
          <small>{s.tag}</small>
          <div>{s.title}</div>
          <Element className="call" onClick={action}>
            {s.cta}
          </Element>
        </div>
      </div>
    </div>
  );
}
export function Dialog({
  close,
  children,
}: {
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Interactive preview"
      onCancel={close}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const box = e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom
        )
          close();
      }}
    >
      <button className="close" aria-label="Close" onClick={close}>
        <X />
      </button>
      {children}
    </dialog>
  );
}
export function Sample({
  label,
  children,
  after,
}: {
  label: string;
  children?: ReactNode;
  after?: () => void;
}) {
  const [ok, done] = useState(false);
  return ok ? (
    <div role="status">
      <h2>Demo complete</h2>Nothing was sent, booked or charged.
    </div>
  ) : (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        done(true);
        after?.();
      }}
    >
      <small>Simulation only · use sample details</small>
      <h2>{label}</h2>
      {children}
      <label>
        Contact email
        <input required type="email" defaultValue="visitor@example.com" />
      </label>
      <button className="btn">Simulate {label.toLowerCase()}</button>
    </form>
  );
}
const staff = [
  {
    name: "Jules",
    focus: "Texture & scissor cuts",
    story: "A longer consultation for a softer shape that grows out naturally.",
    hours: "Tue – Fri",
    off: 6,
  },
  {
    name: "Ellis",
    focus: "Fades & lineups",
    story:
      "Clean edges, close blends and a little extra care around the temples.",
    hours: "Wed – Sat",
    off: 2,
  },
  {
    name: "Sam",
    focus: "Classic cuts & shaves",
    story: "Traditional taper cuts and an unhurried hot towel finish.",
    hours: "Tue, Thu – Sat",
    off: 3,
  },
];
const towns = ["Canton", "Woodstock", "Alpharetta"];
const cars = ["Coupe / sedan", "SUV / wagon", "Large truck"];
function Local({ s }: { s: Site }) {
  const garden = s.key === "garden",
    barber = s.key === "barber",
    auto = !garden && !barber;
  const [i, pick] = useState(0),
    [area, size] = useState(3000),
    [town, changeTown] = useState(0),
    [stylist, set] = useState(0),
    [ratio, slide] = useState(45),
    [picture, zoom] = useState(-1),
    [mode, show] = useState(""),
    [date, day] = useState(0),
    [slot, when] = useState(0),
    [vehicle, car] = useState(0),
    [hero, rotate] = useState(0),
    [surface, finish] = useState(1);
  const photos = [s.photo, ...s.gallery],
    steps = photos.length;
  const notes = garden
    ? [
        [
          "The open lawn",
          "A crisp edge and a regular cut keep the space open for weekend games.",
        ],
        [
          "The shade garden",
          "Curved borders and low ground cover bring out the green beneath mature trees.",
        ],
        [
          "The nursery bed",
          "New starts get space to take root before the first season of color.",
        ],
      ]
    : barber
      ? [
          [
            "Inside the shop",
            "Three chairs, warm light and time to settle in.",
          ],
          ["The workbench", "From the first pass to the finishing oil."],
          ["Finishing touches", "Texture shaped by hand, section by section."],
        ]
      : [
          ["Obsidian", "A mirror finish on a black sport sedan."],
          ["Graphite", "Deep reflections on a graphite coupe."],
          ["Alpine", "A clear gloss against the snow."],
        ];
  const cost = (j: number) =>
    garden
      ? Math.round(s.prices[j] * Math.max(1, area / 3000))
      : barber
        ? s.prices[j]
        : Math.round(s.prices[j] * [1, 1.2, 1.4][vehicle]);
  const duration = [90, 180, 360][i];
  const [month, today, year] = new Date()
    .toLocaleDateString("en-US", { timeZone: "America/New_York" })
    .split("/")
    .map(Number);
  const dates = Array.from({ length: 20 }, (_, j) => {
    const d = new Date(year, month - 1, today, 12);
    d.setDate(d.getDate() + 1 + j);
    return d;
  })
    .filter(
      (d) => d.getDay() > 1 && (!barber || d.getDay() !== staff[stylist].off),
    )
    .slice(0, 7);
  const times =
    (date + stylist + i) % 2
      ? ["10:30 AM", "1:30 PM", "3:30 PM"]
      : ["9:00 AM", "12:00 PM", "4:00 PM"];
  const slots =
    auto && duration === 360
      ? times.slice(0, 1)
      : auto && duration === 180
        ? times.slice(0, 2)
        : times;
  const choose = (j: number) => {
    pick(j);
    when(0);
  };
  const request = (j: number) => {
    choose(j);
    show(s.cta);
  };
  const artist = (j: number) => {
    set(j);
    day(0);
    when(0);
  };
  const previous = () =>
    zoom((picture + s.gallery.length - 1) % s.gallery.length);
  const next = () => zoom((picture + 1) % s.gallery.length);
  useEffect(() => {
    if (picture < 0) return;
    function key(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") previous();
      if (e.key === "ArrowRight") next();
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [picture]);
  const selector = (
    <div className="vehicle-choices" role="group" aria-label="Vehicle size">
      {cars.map((v, k) => (
        <button key={v} aria-pressed={vehicle === k} onClick={() => car(k)}>
          {v}
        </button>
      ))}
    </div>
  );
  const controls = (
    <>
      <label>
        Service area
        <select value={town} onChange={(e) => changeTown(+e.target.value)}>
          {towns.map((v, k) => (
            <option value={k} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Garden size · {area.toLocaleString("en-US")} ft²
        <input
          type="range"
          min="1000"
          max="18000"
          step="500"
          value={area}
          onChange={(e) => size(+e.target.value)}
        />
      </label>
    </>
  );
  const action = () =>
    show(garden ? "Call request" : barber ? s.cta : "Request a quote");
  const actionText = garden
    ? "Call the crew"
    : barber
      ? "Availability"
      : "Request a quote";
  const label =
    mode === s.cta
      ? garden
        ? "Garden estimate"
        : barber
          ? "Appointment"
          : "Detail booking"
      : mode === "Call request"
        ? "Call request"
        : "Quote request";
  return (
    <div className="local-site">
      <div className="local-hero">
        <Cover s={{ ...s, photo: photos[hero] }} action={() => request(i)} />
        <nav className="conceptnav" aria-label={s.name + " navigation"}>
          <a href="#services">
            {garden ? "Landscaping" : barber ? "Menu" : "Packages"}
          </a>
          <a href="#look">
            {garden ? "Gardens" : barber ? "Barbers" : "Finish"}
          </a>
          <button onClick={action}>{actionText}</button>
        </nav>
        {auto && (
          <div className="ride">
            <button
              onClick={() => rotate((hero + steps - 1) % steps)}
              aria-label="Previous vehicle"
            >
              <ChevronLeft />
            </button>
            <span>
              0{hero + 1} / 0{steps}
            </span>
            <button
              aria-label="Next vehicle"
              onClick={() => rotate((hero + 1) % steps)}
            >
              <ChevronRight />
            </button>
          </div>
        )}
      </div>
      <div className="local-ribbon">
        <span>
          <MapPin />
          {garden ? "North Georgia" : identity.location}
        </span>
        <span>
          <Clock3 />
          {identity.hours}
        </span>
        <button onClick={action}>
          {actionText}
          <ArrowUpRight />
        </button>
      </div>
      <section id="services">
        {garden ? (
          <div className="garden-services">
            <div className="garden-wrap">
              <small>01 / Services</small>
              <h2>
                Make room
                <br />
                for <i>green.</i>
              </h2>
              <p>
                From a single bed to the whole yard. Pick a service to preview
                the work and adjust your estimate.
              </p>
              <div className="grow-options">
                {s.items.map((x, k) => (
                  <button
                    className="row"
                    key={x}
                    aria-pressed={i === k}
                    onClick={() => choose(k)}
                  >
                    <b>{x}</b>
                    <span>{s.desc[k]}</span>
                    <strong>From ${s.prices[k]}</strong>
                    <ArrowUpRight />
                  </button>
                ))}
              </div>
            </div>
            <div className="grow-estimate">
              <img
                src={photo(s.gallery[i])}
                fetchPriority="low"
                alt={notes[i][0]}
              />
              <div>
                <h3>{s.items[i]}</h3>
                {controls}
                <div className="grow-total">
                  <b aria-live="polite">
                    ${cost(i)}
                    {i === 0 ? " / visit" : ""}
                  </b>
                  <button onClick={() => request(i)}>
                    Review estimate <ArrowUpRight />
                  </button>
                </div>
                <small>
                  Starting price for {towns[town]} · confirmed after a site
                  visit
                </small>
              </div>
            </div>
          </div>
        ) : barber ? (
          <div className="chair-services">
            <div>
              <small>The service menu</small>
              <h2>From the chair.</h2>
              <p>
                Every appointment starts with a conversation about your routine,
                your style and how you want it to grow out.
              </p>
            </div>
            <div>
              {s.items.map((x, k) => (
                <button key={x} className="row" onClick={() => request(k)}>
                  <b>{x}</b>
                  <span>{s.desc[k]}</span>
                  <strong>${s.prices[k]}</strong>
                  <ArrowUpRight />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            <div className="package-head">
              <div>
                <small>01 / Service packages</small>
                <h2>Choose your finish.</h2>
              </div>
              {selector}
            </div>
            <div className="package-grid">
              {s.items.map((x, k) => (
                <button key={x} className="row" onClick={() => request(k)}>
                  <span className="package-meta">
                    <strong>0{k + 1}</strong>{" "}
                    <span>{["90 MIN", "3 HRS", "6 HRS"][k]}</span>
                  </span>
                  <b>{x}</b>
                  <span>{s.desc[k]}</span>
                  <span className="package-base">
                    <strong>From ${cost(k)}</strong>
                    <Plus aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </section>
      <section id="look">
        {barber ? (
          <>
            <small>At your service</small>
            <h2>Meet the barbers</h2>
            <div className="roster">
              {staff.map((x, k) => (
                <button
                  key={x.name}
                  onClick={() => {
                    artist(k);
                    request(i);
                  }}
                >
                  <small>
                    Chair 0{k + 1} · {x.hours}
                  </small>
                  <b>{x.name}</b>
                  <strong>{x.focus}</strong>
                  <p>{x.story}</p>
                  <span>
                    Book with {x.name} <ArrowUpRight />
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : garden ? (
          <>
            <small>02 / Garden studies</small>
            <h2>Across North Georgia</h2>
            <p>Three ideas for gardens in Canton, Woodstock and Alpharetta.</p>
          </>
        ) : (
          <div className="finish-layout">
            <div>
              <small>02 / Surface study</small>
              <h2>See the difference</h2>
              <p>
                Slide across the paint to compare a simulated dull finish with a
                polished surface.
              </p>
              <div className="paint-options">
                {notes.map((x, k) => (
                  <button
                    key={x[0]}
                    onClick={() => finish(k)}
                    aria-pressed={surface === k}
                  >
                    {x[0]}
                  </button>
                ))}
              </div>
              <button className="local-book" onClick={action}>
                Request a quote <ArrowUpRight />
              </button>
            </div>
            <div className="compare">
              <img
                src={photo(s.gallery[surface])}
                alt={notes[surface][0] + " polished finish"}
              />
              <img
                style={{ clipPath: "inset(0 " + (100 - ratio) + "% 0 0)" }}
                src={photo(s.gallery[surface])}
                alt="Simulated matte finish"
              />
              <span style={{ left: ratio + "%" }}>
                <i>‹ ›</i>
              </span>
              <b className="before">Before</b>
              <b className="after">After</b>
              <input
                aria-label="Compare finish"
                type="range"
                min="2"
                max="98"
                value={ratio}
                onChange={(e) => slide(+e.target.value)}
              />
            </div>
          </div>
        )}
        <div className="photos">
          {s.gallery.map((n, j) => (
            <button key={n} onClick={() => zoom(j)}>
              <div>
                <img fetchPriority="low" src={photo(n)} alt={notes[j][0]} />
                <Plus />
              </div>
              <span>{notes[j][0]}</span>
            </button>
          ))}
        </div>
      </section>
      <div className="local-end">
        <h2>
          {garden
            ? "Tell us about your yard."
            : barber
              ? "Your chair awaits."
              : "Ready to roll?"}
        </h2>
        <button className="local-book" onClick={() => request(i)}>
          {s.cta} <ArrowUpRight />
        </button>
      </div>
      {picture >= 0 && (
        <Dialog close={() => zoom(-1)}>
          <div className="local-gallery">
            <small>
              0{picture + 1} / 03 · {s.name}
            </small>
            <img
              className="full"
              src={photo(s.gallery[picture])}
              alt={notes[picture][0]}
            />
            <h2>{notes[picture][0]}</h2>
            <p>{notes[picture][1]}</p>
            <div>
              <button onClick={previous}>
                <ChevronLeft /> Previous
              </button>
              <button className="btn" onClick={next}>
                Next image <ChevronRight />
              </button>
            </div>
          </div>
        </Dialog>
      )}
      {mode && (
        <Dialog close={() => show("")}>
          <Sample label={label}>
            {mode === "Call request" ? (
              <>
                <p>
                  Simulated phone line · {identity.phone}. Choose a time for a
                  garden consultation.
                </p>
                <label>
                  Callback number
                  <input type="tel" required defaultValue="404-555-0127" />
                </label>
                <label>
                  Best time
                  <select>
                    <option>Morning · 9–11 AM</option>
                    <option>Afternoon · 1–4 PM</option>
                  </select>
                </label>
              </>
            ) : (
              <>
                <label>
                  Service
                  <select value={i} onChange={(e) => choose(+e.target.value)}>
                    {s.items.map((x, j) => (
                      <option key={x} value={j}>
                        {x} · ${s.prices[j]}
                      </option>
                    ))}
                  </select>
                </label>
                {garden ? (
                  <>
                    {controls}
                    <b aria-live="polite">
                      Estimated from ${cost(i)}
                      {i === 0 ? " per visit" : ""} · subject to a site visit
                    </b>
                  </>
                ) : barber ? (
                  <label>
                    Barber
                    <select
                      value={stylist}
                      onChange={(e) => artist(+e.target.value)}
                    >
                      {staff.map((v, j) => (
                        <option value={j} key={v.name}>
                          {v.name} · {v.focus}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <>
                    <label>
                      Vehicle
                      <input
                        required
                        placeholder="Model and year"
                        autoComplete="off"
                        maxLength={90}
                      />
                    </label>
                    <label>
                      Vehicle size
                      <select
                        value={vehicle}
                        onChange={(e) => car(+e.target.value)}
                      >
                        {cars.map((x, j) => (
                          <option key={x} value={j}>
                            {x}
                          </option>
                        ))}
                      </select>
                    </label>
                    {mode !== s.cta && (
                      <label>
                        What needs attention?
                        <textarea placeholder="Paint swirls, pet hair or something else?" />
                      </label>
                    )}
                  </>
                )}
                {!garden && mode === s.cta && (
                  <>
                    <fieldset className="local-times">
                      <legend>Available days · Atlanta time</legend>
                      <div>
                        {dates.map((d, k) => (
                          <button
                            type="button"
                            key={k}
                            aria-pressed={date === k}
                            onClick={() => {
                              day(k);
                              when(0);
                            }}
                          >
                            <span>
                              {d.toLocaleDateString("en-US", {
                                weekday: "short",
                              })}
                            </span>
                            <b>{d.getDate()}</b>
                            <span>
                              {d.toLocaleDateString("en-US", {
                                month: "short",
                              })}
                            </span>
                          </button>
                        ))}
                      </div>
                      <div>
                        {slots.map((v, k) => (
                          <button
                            type="button"
                            key={v}
                            aria-pressed={slot === k}
                            onClick={() => when(k)}
                          >
                            {v}
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  </>
                )}
                {!garden && (
                  <div className="local-recap" aria-live="polite">
                    <span>
                      {s.items[i]} ·{" "}
                      {barber ? staff[stylist].name : cars[vehicle]}
                      {mode === s.cta && (
                        <small>
                          {dates[date].toLocaleDateString("en-US", {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                          })}{" "}
                          · {slots[slot]}
                        </small>
                      )}
                    </span>
                    <strong>
                      {auto ? "From " : ""}${cost(i)}
                    </strong>
                  </div>
                )}
              </>
            )}
          </Sample>
        </Dialog>
      )}
    </div>
  );
}
export function Concept({ s,embedded=false }: { s: Site,embedded?:boolean }) {
  useEffect(()=>{
    const anchor=location.hash.slice(1)
    if(!["collection","look","services"].includes(anchor)) return;
    const jump=()=>document.getElementById(anchor)?.scrollIntoView({behavior:"instant"});
    jump();const id=requestAnimationFrame(jump);return ()=>cancelAnimationFrame(id);
  },[s.key]);
  return (
    <main className={"concept " + s.key} style={theme(s)}>
      {!embedded&&<div className="demohead">
        <a href="/work">
          <ChevronLeft size={16} /> Brim
        </a>
        <span>Simulated demo</span><a href={bookingLink(s.key)}>Book a free call ↗</a>
      </div>}
      {["garden", "detail", "barber"].includes(s.key) ? (
        <Local s={s} />
      ) : (
        <Extra s={s} />
      )}
      {!embedded&&<footer>
        {s.name} · {identity.location}{" "}
        <a href={bookingLink(s.key)}>Discuss this site · Free 15-minute call</a>
      </footer>}
    </main>
  );
}

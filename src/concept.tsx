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
    <dialog ref={ref} onCancel={close}>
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
function Local({ s }: { s: Site }) {
  const [i, pick] = useState(0),
    [area, size] = useState(3000),
    [stylist, set] = useState(0),
    [ratio, slide] = useState(45),
    [picture, zoom] = useState(-1),
    [mode, show] = useState(""),
    [date, day] = useState(0);
  const garden = s.key === "garden",
    barber = s.key === "barber";
  const team = [
    "Jules · Scissor cuts and texture",
    "Ellis · Skin fades and lineups",
    "Sam · Classic cuts and shaves",
  ];
  const dates = Array.from({ length: 15 }, (_, j) => {
    let d = new Date();
    d.setDate(d.getDate() + j + 1);
    return d;
  }).filter((d) => d.getDay() > 1);
  const estimate = Math.round(s.prices[i] * Math.max(1, area / 3000));
  const request = (j: number) => {
    pick(j);
    show(s.cta);
  };
  return (
    <>
      <Cover s={s} action={() => request(i)} />
      <nav className="conceptnav">
        <a href="#services">{garden ? "Landscaping" : "Services"}</a>
        <a href="#look">{barber ? "Barbers" : garden ? "Gardens" : "Finish"}</a>
        <button
          onClick={() =>
            show(garden ? "Call request" : barber ? s.cta : "Request a quote")
          }
        >
          {garden
            ? "Call the crew"
            : barber
              ? "Availability"
              : "Request a quote"}
        </button>
      </nav>
      <section id="services">
        <small>
          {identity.location} · {identity.hours}
        </small>
        <h2>
          {garden
            ? "Make room for green."
            : barber
              ? "From the chair."
              : "Choose your finish."}
        </h2>
        {s.items.map((x, j) => (
          <button className="row" key={x} onClick={() => request(j)}>
            <b>{x}</b>
            <span>{s.desc[j]}</span>
            <strong>From ${s.prices[j]}</strong>
            <Plus />
          </button>
        ))}
      </section>
      <section id="look">
        {barber ? (
          <>
            <h2>Meet the barbers</h2>
            {team.map((x, j) => (
              <button
                key={x}
                className="row"
                onClick={() => {
                  set(j);
                  request(i);
                }}
              >
                {x}
                <b>Book</b>
              </button>
            ))}
          </>
        ) : garden ? (
          <>
            <h2>Across North Georgia</h2>
            <p>
              We serve Canton, Woodstock and Alpharetta. Explore three recent
              garden concepts.
            </p>
          </>
        ) : (
          <>
            <h2>See the difference</h2>
            <p>
              Drag to compare a simulated dull finish with a polished surface.
            </p>
            <div className="compare">
              <img src={photo(1)} alt="Polished sports car" />
              <img
                style={{ clipPath: "inset(0 " + (100 - ratio) + "% 0 0)" }}
                src={photo(1)}
                alt="Simulated matte finish"
              />
              <span style={{ left: ratio + "%" }} />
              <input
                aria-label="Compare finish"
                type="range"
                value={ratio}
                onChange={(e) => slide(+e.target.value)}
              />
            </div>
          </>
        )}
        <div className="photos">
          {s.gallery.map((n, j) => (
            <button key={n} onClick={() => zoom(j)}>
              <img
                loading="lazy"
                src={photo(n)}
                alt={s.name + " · gallery " + (j + 1)}
              />
            </button>
          ))}
        </div>
      </section>
      {picture >= 0 && (
        <Dialog close={() => zoom(-1)}>
          <img className="full" src={photo(s.gallery[picture])} alt={s.name} />
          <button className="btn" onClick={() => zoom((picture + 1) % 3)}>
            Next image
          </button>
        </Dialog>
      )}
      {mode && (
        <Dialog close={() => show("")}>
          <Sample label={mode}>
            {mode === "Call request" ? (
              <p>
                Simulated phone line · {identity.phone}. Request a callback
                below.
              </p>
            ) : (
              <>
                <label>
                  Service
                  <select value={i} onChange={(e) => pick(+e.target.value)}>
                    {s.items.map((x, j) => (
                      <option key={x} value={j}>
                        {x} · ${s.prices[j]}
                      </option>
                    ))}
                  </select>
                </label>
                {garden ? (
                  <>
                    <label>
                      Garden size · {area.toLocaleString()} ft²
                      <input
                        type="range"
                        min="1000"
                        max="18000"
                        step="500"
                        value={area}
                        onChange={(e) => size(+e.target.value)}
                      />
                    </label>
                    <b>Estimated from ${estimate} · subject to a site visit</b>
                  </>
                ) : barber ? (
                  <label>
                    Barber
                    <select
                      value={stylist}
                      onChange={(e) => set(+e.target.value)}
                    >
                      {team.map((n, j) => (
                        <option value={j} key={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label>
                    Vehicle
                    <input required placeholder="Model and year" />
                  </label>
                )}
                {!garden && mode === s.cta && (
                  <>
                    <label>
                      Available days
                      <select
                        value={date}
                        onChange={(e) => day(+e.target.value)}
                      >
                        {dates.map((d, j) => (
                          <option key={j} value={j}>
                            {d.toLocaleDateString("en-US", {
                              weekday: "short",
                              month: "long",
                              day: "numeric",
                            })}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Time in Atlanta
                      <select key={date + "-" + stylist}>
                        {((date + stylist) % 2
                          ? ["10:30 AM", "1:30 PM"]
                          : ["9:00 AM", "2:30 PM", "4:00 PM"]
                        ).map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                  </>
                )}
              </>
            )}
          </Sample>
        </Dialog>
      )}
    </>
  );
}
export function Concept({ s }: { s: Site }) {
  return (
    <main className={"concept " + s.key} style={theme(s)}>
      <div className="demohead">
        <a href="/work">
          <ChevronLeft size={16} /> Branchlift
        </a>
        Concept site · All actions simulated
      </div>
      {["garden", "detail", "barber"].includes(s.key) ? (
        <Local s={s} />
      ) : (
        <Extra s={s} />
      )}
      <footer>
        {s.name} · {identity.location}{" "}
        <a href={"/start?style=" + s.key}>Request a site like this</a>
      </footer>
    </main>
  );
}

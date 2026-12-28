import { useEffect, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ShoppingBag,
  Minus,
  Plus,
  Truck,
  ChevronLeft,
  ChevronRight,
  Asterisk,
  X,
  Coffee,
  Check,
} from "lucide-react";
import { type Site, photo } from "./catalog";
import { Dialog, Cover } from "./concept";
import "./store.css";

const details = [
  [
    "Graphite",
    "A fold-flat pair for long sessions at your desk and the train ride home.",
    "40 mm drivers",
    "30 hours per charge",
  ],
  [
    "Chalk",
    "A low-profile watch with a soft, adjustable strap and a matte silver case.",
    "38 mm case",
    "Silicone strap",
  ],
  [
    "Moss",
    "A narrow double-wall bottle that slips into a side pocket. The wide mouth fits ice cubes.",
    "600 ml",
    "Stainless steel",
  ],
  [
    "Pearl",
    "Frame a scene, press once and take a small print home. The built-in flash adjusts to changing light.",
    "Instant film",
    "Automatic flash",
  ],
];
const groups = ["Audio", "Watches", "Drinkware", "Cameras"];
const drinks = ["Milk", "Serve", "Preparation", "Size"];
const options = [
  ["Whole milk", "Oat milk", "No milk"],
  ["Over ice", "Light ice"],
  ["Warm", "Room temperature"],
  ["8 oz", "12 oz"],
];
type Line = { i: number; v: string; n: number };
function Step({
  n,
  set,
  name,
}: {
  n: number;
  set: (v: number) => void;
  name: string;
}) {
  return (
    <div className="step">
      <button
        type="button"
        disabled={n <= 1}
        aria-label={"Decrease " + name}
        onClick={() => set(n - 1)}
      >
        <Minus size={15} />
      </button>
      <b>{n}</b>
      <button
        type="button"
        disabled={n >= 20}
        aria-label={"Increase " + name}
        onClick={() => set(n + 1)}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
function Spotlight({
  s,
  count,
  bag,
  list,
}: {
  s: Site;
  count: number;
  bag: () => void;
  list: () => void;
}) {
  const [idx, swap] = useState(0);
  return (
    <>
      <div className="storetop">
        <a className="formemark" href="#spotlight">
          <Asterisk strokeWidth={3} />
          {s.name}
        </a>
        <button onClick={list}>Collection</button>
        <a href="#dispatch">Delivery & returns</a>
        <button className="storebag" onClick={bag}>
          <ShoppingBag size={17} /> Bag ({count})
        </button>
      </div>
      <div id="spotlight" className="spot scene">
        <div className="spotcopy">
          <span className="typecode">
            <i /> Collection 01
          </span>
          <h1>
            Daily
            <br /> objects.
          </h1>
          <p>
            Four essentials for the desk, the commute and the hours in between.
          </p>
          <button className="explore" onClick={list}>
            Shop collection <ArrowRight size={18} />
          </button>
        </div>
        <div className="spotframe">
          <a className="heroimg" href={"#item-" + idx}>
            <img key={idx} src={photo(s.gallery[idx])} alt={s.items[idx]} />
          </a>
          <div className="spotlabel">
            <a href={"#item-" + idx}>
              {s.items[idx]} <span>${s.prices[idx]}</span>{" "}
              <ArrowUpRight size={17} />
            </a>
            <div>
              <button
                aria-label="Previous product"
                onClick={() => swap((idx + 3) % 4)}
              >
                <ChevronLeft size={18} />
              </button>
              <button
                aria-label="Next product"
                onClick={() => swap((idx + 1) % 4)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function Store({ s }: { s: Site }) {
  const cafe = s.key === "cafe",
    cats = cafe ? ["Coffee", "Coffee", "Pastry", "Coffee"] : groups;
  const [item, pick] = useState(0),
    [category, filter] = useState("All"),
    [mode, show] = useState(""),
    [cart, setCart] = useState<Line[]>([]),
    [ready, loaded] = useState(false),
    [delivery, ship] = useState(0);
  const key = "pace-demo-bag-" + s.key,
    label = s.items[item],
    count = cart.reduce((a, b) => a + b.n, 0),
    subtotal = cart.reduce((a, b) => a + b.n * s.prices[b.i], 0),
    freight = cafe || delivery || subtotal >= 100 ? 0 : 6;
  const list = () => document.getElementById("collection")?.scrollIntoView();
  function go(value: string) {
    if (location.hash.startsWith("#item-"))
      history.replaceState(null, "", location.pathname + location.search);
    show(value);
  }
  function close() {
    go("");
  }
  useEffect(() => {
    const navigate = () => {
      const m = /^#item-([0-3])$/.exec(location.hash);
      if (m) {
        pick(Number(m[1]));
        show("item");
      } else show("");
    };
    navigate();
    try {
      const lines = JSON.parse(sessionStorage.getItem(key) || "[]");
      if (Array.isArray(lines))
        setCart(
          lines.filter(
            (l) =>
              l &&
              Number.isInteger(l.i) &&
              s.items[l.i] &&
              Number.isInteger(l.n) &&
              l.n > 0 &&
              l.n <= 20 &&
              typeof l.v === "string",
          ),
        );
    } catch {}
    loaded(true);
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, [key]);
  useEffect(() => {
    if (ready)
      try {
        sessionStorage.setItem(key, JSON.stringify(cart));
      } catch {}
  }, [cart, key, ready]);
  function add(v: string) {
    const same = cart.find((x) => x.i === item && x.v === v && x.n < 20);
    setCart(
      same
        ? cart.map((l) => (l === same ? { ...l, n: l.n + 1 } : l))
        : [...cart, { i: item, n: 1, v }],
    );
    go("bag");
  }
  const bag = () => go("bag");
  const deliveries = cafe
    ? ["Tomorrow at 8 AM", "Tomorrow at 11 AM", "Tomorrow at 2 PM"]
    : ["Standard shipping", "Studio pickup · Atlanta"];
  const costs = (
    <div className="costs">
      <div>
        Subtotal <span>${subtotal}</span>
      </div>
      {!cafe && (
        <div>
          {delivery ? "Studio pickup" : "Standard shipping"}
          <span>{freight ? "$" + freight : "Free"}</span>
        </div>
      )}
      <div>
        <strong>Total</strong>
        <strong>${subtotal + freight}</strong>
      </div>
    </div>
  );
  return (
    <>
      {cafe ? (
        <>
          <Cover s={s} action={list} />
          <nav className="conceptnav">
            <button onClick={list}>Menu</button>
            <button onClick={() => show("reserve")}>Reserve a table</button>
            <button onClick={bag}>Bag ({count})</button>
          </nav>
        </>
      ) : (
        <Spotlight s={s} count={count} bag={bag} list={list} />
      )}
      <section id="collection" className="stock">
        <div className="stocktop">
          <h2>{cafe ? "From the counter" : "The collection"}</h2>
          <div className="filters">
            {["All", ...new Set(cats)].map((c) => (
              <button
                aria-pressed={category === c}
                key={c}
                onClick={() => filter(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        {cafe && <p>Old Fourth Ward · Atlanta, GA · Daily 7 AM – 4 PM</p>}
        <div className="shelf">
          {s.items.map(
            (name, i) =>
              (category === "All" || category === cats[i]) && (
                <a key={name} href={"#item-" + i}>
                  <div className="productpic">
                    <img src={photo(s.gallery[i])} alt={name} />
                    <span>
                      <Plus size={18} />
                    </span>
                  </div>
                  <div className="producttype">
                    <div>
                      <h3>{name}</h3>
                      <small>{cafe ? s.desc[i] : details[i][0]}</small>
                    </div>
                    <strong>${s.prices[i]}</strong>
                  </div>
                </a>
              ),
          )}
        </div>
      </section>
      <section className="dispatch" id="dispatch">
        {cafe ? (
          <>
            <div>
              <small>Plan a visit</small>
              <h2>A seat at {s.name}</h2>
            </div>
            <div>
              <p>
                Bring up to eight for a morning coffee or an afternoon catch-up.
                Choose a time for tomorrow or later.
              </p>
              <button className="btn" onClick={() => show("reserve")}>
                Reserve a table
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Good to know</h2>
            <div>
              {[
                [
                  "Delivery & pickup",
                  "Standard delivery takes 3–5 business days and costs $6, or ships free on orders of $100 or more. Pickup at the Atlanta studio is free.",
                ],
                [
                  "Returns",
                  "Return unused items in their original packaging within 30 days of delivery for a refund to the original payment method.",
                ],
                [
                  "Gift wrapping",
                  "Choose a gift box on any product at no extra cost. The packing slip will leave out the price.",
                ],
              ].map(([a, b]) => (
                <details key={a}>
                  <summary>
                    {a}
                    <Plus size={18} />
                  </summary>
                  <p>{b}</p>
                </details>
              ))}
            </div>
          </>
        )}
      </section>
      {mode && (
        <Dialog key={mode + item} close={close}>
          {mode === "item" ? (
            <div className="productview">
              <div className="detailpic">
                <img src={photo(s.gallery[item])} alt={label} />
              </div>
              <div className="spec">
                <small className="typecode">
                  {s.name} / {cats[item]}
                </small>
                <div className="specname">
                  <h2>{label}</h2>
                  <strong>${s.prices[item]}</strong>
                </div>
                <p>{cafe ? s.desc[item] : details[item][1]}</p>
                {!cafe && (
                  <div className="features">
                    <span>{details[item][0]}</span>
                    <span>{details[item][2]}</span>
                    <span>{details[item][3]}</span>
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    add(String(new FormData(e.currentTarget).get("option")));
                  }}
                >
                  <label>
                    {cafe ? drinks[item] : "Packaging"}
                    <select name="option">
                      {(cafe
                        ? options[item]
                        : ["Standard", "Gift box · free"]
                      ).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <button className="btn">
                    {cafe ? <Coffee size={18} /> : <ShoppingBag size={18} />}{" "}
                    Add to bag · ${s.prices[item]}
                  </button>
                </form>
                <div className="promise">
                  {!cafe && <Truck size={16} />}
                  {cafe
                    ? "Pickup at "+s.name+" · order simulation"
                    : "Free shipping from $100 · 30-day returns"}
                </div>
              </div>
            </div>
          ) : (
            <div className="purchase">
              <small className="typecode">{s.name} / Simulation</small>
              {mode === "bag" ? (
                <>
                  <h2>Your bag ({count})</h2>
                  {!count ? (
                    <p>Your bag is empty.</p>
                  ) : (
                    <>
                      {cart.map(({ i, v, n }, j) => (
                        <div key={j} className="bagline">
                          <img src={photo(s.gallery[i])} alt="" />
                          <div>
                            <strong>{s.items[i]}</strong>
                            <small>{v}</small>
                            <Step
                              n={n}
                              name={s.items[i]}
                              set={(num) =>
                                setCart(
                                  cart.map((l, k) =>
                                    k === j ? { ...l, n: num } : l,
                                  ),
                                )
                              }
                            />
                          </div>
                          <div>
                            <strong>${n * s.prices[i]}</strong>
                            <button
                              aria-label={"Remove " + s.items[i]}
                              onClick={() =>
                                setCart(cart.filter((_, k) => j !== k))
                              }
                            >
                              <X size={16} /> Remove
                            </button>
                          </div>
                        </div>
                      ))}
                      {costs}
                      <button className="btn" onClick={() => show("checkout")}>
                        Checkout
                      </button>
                    </>
                  )}
                  <button
                    className="keep"
                    onClick={() => {
                      close();
                      list();
                    }}
                  >
                    Keep browsing
                  </button>
                </>
              ) : mode === "done" || mode === "booked" ? (
                <div role="status">
                  <Check />
                  <h2>
                    {mode === "done"
                      ? "Demo order complete"
                      : "Demo reservation complete"}
                  </h2>
                  <p>Nothing was charged, sent or booked.</p>
                  <button className="btn" onClick={close}>
                    Done
                  </button>
                </div>
              ) : mode === "reserve" ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    show("booked");
                  }}
                >
                  <h2>Reserve a table</h2>
                  <label>
                    Visit date
                    <input type="date" min={tomorrow()} required />
                  </label>
                  <div className="pair">
                    <label>
                      Guests
                      <select defaultValue="2">
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Time
                      <select>
                        <option>9 AM</option>
                        <option>Noon</option>
                        <option>2 PM</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Sample email
                    <input
                      type="email"
                      required
                      defaultValue="visitor@example.com"
                    />
                  </label>
                  <button className="btn">Simulate reservation</button>
                </form>
              ) : (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    setCart([]);
                    ship(0);
                    show("done");
                  }}
                >
                  <h2>{cafe ? "Pickup order" : "Checkout"}</h2>
                  <label>
                    {cafe ? "Pickup time" : "Delivery"}
                    <select
                      value={delivery}
                      onChange={(e) => ship(Number(e.target.value))}
                    >
                      {deliveries.map((x, j) => (
                        <option key={x} value={j}>
                          {x}
                        </option>
                      ))}
                    </select>
                  </label>
                  {cart.map((l, j) => (
                    <div className="packline" key={j}>
                      {l.n} × {s.items[l.i]} · {l.v}
                    </div>
                  ))}
                  {costs}
                  <small>
                    Demo only. No payment or personal details needed.
                  </small>
                  <button className="btn">
                    Simulate order · ${subtotal + freight}
                  </button>
                  <button type="button" className="keep" onClick={bag}>
                    Back to bag
                  </button>
                </form>
              )}
            </div>
          )}
        </Dialog>
      )}
    </>
  );
}
function tomorrow() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}

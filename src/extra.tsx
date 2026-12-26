import { useState, useEffect } from "react";
import { Cover, Dialog, Sample } from "./concept";
import { photo, type Site } from "./catalog";
export function Extra({ s }: { s: Site }) {
  const shop = s.key === "shop",
    cafe = s.key === "cafe",
    journal = s.key === "journal",
    build = s.key === "build",
    store = cafe || shop;
  const cats = shop
    ? ["Audio", "Accessories", "Accessories", "Cameras"]
    : cafe
      ? ["Drinks", "Drinks", "Pastry", "Drinks"]
      : journal
        ? ["Camping", "Water", "Trails"]
        : build
          ? ["New builds", "Remodels", "Additions"]
          : ["Lakes", "Mountains", "Mountains"];
  const [q, search] = useState(""),
    [cat, filter] = useState("All"),
    [mode, show] = useState(""),
    [item, pick] = useState(0),
    [choice, choose] = useState(""),
    [cart, update] = useState<{ i: number; v: string }[]>([]);
  const total = cart.reduce((a, b) => a + s.prices[b.i], 0);
  const items = s.items
    .map((x, i) => i)
    .filter(
      (i) =>
        (cat === "All" || cat === cats[i]) &&
        (s.items[i] + " " + s.desc[i]).toLowerCase().includes(q.toLowerCase()),
    );
  const label = cafe
    ? "Reserve a table"
    : journal
      ? "Subscribe"
      : build
        ? "Request a quote"
        : shop
          ? "Shopping bag"
          : "Book a shoot";
  const action = () => show(shop ? "bag" : "form");
  function navigate() {
    const pos = Number(location.hash.split("-")[1]);
    if (location.hash.startsWith("#item-") && s.items[pos]) {
      pick(pos);
      show("item");
      choose("");
    } else show("");
  }
  useEffect(() => {
    navigate();
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);
  function close() {
    history.replaceState(null, "", location.pathname);
    show("");
  }
  const list = () => document.getElementById("collection")?.scrollIntoView();
  return (
    <>
      <Cover s={s} action={build ? action : list} />
      <nav className="conceptnav">
        <button onClick={list}>
          {shop
            ? "Collection"
            : cafe
              ? "Menu"
              : journal
                ? "Articles"
                : "Projects"}
        </button>
        <button onClick={action}>
          {label}
          {shop ? " (" + cart.length + ")" : ""}
        </button>
        {cafe && (
          <button onClick={() => show("bag")}>Bag ({cart.length})</button>
        )}
      </nav>
      <section id="collection">
        <h2>
          {cafe
            ? "From the counter"
            : shop
              ? "The collection"
              : build
                ? "Recent projects"
                : journal
                  ? "From the field"
                  : "Selected series"}
        </h2>
        {cafe && <p>Old Fourth Ward · Atlanta, GA · Daily 7 AM – 4 PM</p>}
        {journal && (
          <input
            aria-label="Search articles"
            type="search"
            placeholder="Search the journal"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
        )}
        <div className="filters">
          {["All", ...new Set(cats)].map((c) => (
            <button aria-pressed={cat === c} key={c} onClick={() => filter(c)}>
              {c}
            </button>
          ))}
        </div>
        {!items.length && (
          <p>No stories match. Try another search or category.</p>
        )}
        <div className="shelf">
          {items.map((i) => (
            <a key={i} href={"#item-" + i}>
              <img src={photo(s.gallery[i])} alt={s.items[i]} />
              <small>{cats[i]}</small>
              <h3>
                {s.items[i]} {store && "· $" + s.prices[i]}
              </h3>
              {cafe && s.desc[i]}
            </a>
          ))}
        </div>
      </section>
      {mode && (
        <Dialog close={close}>
          {mode === "item" ? (
            <>
              <img
                className="full"
                alt={s.items[item]}
                src={photo(s.gallery[item])}
              />
              <small>{cats[item]}</small>
              <h2>{s.items[item]}</h2>
              {s.desc[item].split("||").map((p) => (
                <p key={p}>{p}</p>
              ))}
              {store ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    update([...cart, { i: item, v: choice }]);
                    show("bag");
                  }}
                >
                  <label>
                    {cafe ? "Preparation" : "Edition"}
                    <select
                      required
                      value={choice}
                      onChange={(e) => choose(e.target.value)}
                    >
                      <option value="">Select one</option>
                      {(cafe
                        ? item === 2
                          ? ["Warm", "Room temperature"]
                          : ["Regular", "Decaf"]
                        : ["Standard", "Gift boxed"]
                      ).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                  <button className="btn">
                    Add to bag · ${s.prices[item]}
                  </button>
                </form>
              ) : (
                <div className="filters">
                  <a href={"#item-" + ((item + 1) % s.items.length)}>
                    Next {journal ? "story" : "project"}
                  </a>
                  <button onClick={action}>{label}</button>
                </div>
              )}
            </>
          ) : mode === "bag" ? (
            <>
              <h2>Your bag · ${total}</h2>
              {cart.map(({ i, v }, j) => (
                <div key={j} className="row">
                  {s.items[i]} · {v} · ${s.prices[i]}{" "}
                  <button
                    onClick={() => update(cart.filter((_, k) => k !== j))}
                  >
                    Remove
                  </button>
                </div>
              ))}
              <div className="filters">
                <button onClick={close}>Keep browsing</button>
                {cart.length > 0 && (
                  <button onClick={() => show("checkout")}>Checkout</button>
                )}
              </div>
            </>
          ) : mode === "checkout" ? (
            <Sample
              label={cafe ? "Pickup order" : "Checkout"}
              after={() => update([])}
            >
              <b>Total · ${total}</b>
              <label>
                {cafe ? "Pickup" : "Delivery"}
                <select>
                  {(cafe
                    ? ["Next opening at 8 AM", "Next opening at 11 AM"]
                    : ["Standard shipping", "Store pickup"]
                  ).map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
            </Sample>
          ) : (
            <Sample label={label}>
              {cafe ? (
                <>
                  <label>
                    Guests
                    <input
                      required
                      type="number"
                      min="1"
                      max="8"
                      defaultValue="2"
                    />
                  </label>
                  <label>
                    Date
                    <input
                      required
                      type="date"
                      min={new Date(Date.now() + 86400000)
                        .toISOString()
                        .slice(0, 10)}
                    />
                  </label>
                  <label>
                    Time
                    <select>
                      <option>9 AM</option>
                      <option>Noon</option>
                      <option>2 PM</option>
                    </select>
                  </label>
                </>
              ) : (
                !journal && (
                  <>
                    <label>
                      Inspiration
                      <select defaultValue={s.items[item]}>
                        {s.items.map((x) => (
                          <option key={x}>{x}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Location, budget and timing
                      <textarea required />
                    </label>
                  </>
                )
              )}
            </Sample>
          )}
        </Dialog>
      )}
    </>
  );
}

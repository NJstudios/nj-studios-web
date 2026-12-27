import { Plans } from "./plans";
import {Review} from "./review";
import { Studio, Feature } from "./studio";
import React, { useState, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import {
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Smartphone,
  Plus,
  Check,
  LayoutGrid,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/oswald/latin-600.css";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/bodoni-moda/latin-400-italic.css";
import "./style.css";
import { sites, findSite, type Site } from "./catalog";
import { Cover, Dialog, Concept } from "./concept";
let route =
  (import.meta.env.SSR ? "/" : location.pathname).replace(/\/$/, "") || "/";
const params = new URLSearchParams(import.meta.env.SSR ? "" : location.search);
const nav = [
  ["Work", "/work"],
  ["Services", "/services"],
  ["Pricing", "/pricing"],
  ["About", "/about"],
  ["StudioOS", "/studioos"],
  ["Contact", "/contact"],
];
function Header() {
  const [open, toggle] = useState(false);
  return (
    <header className="wrap">
      <a className="word" href="/">
        <img src="/mark.svg" alt="" />
        Brim
      </a>
      <nav className={open ? "open" : ""}>
        {nav.map(([n, l]) => (
          <a href={l} key={l} aria-current={route === l ? "page" : undefined}>
            {n}
          </a>
        ))}
      </nav>
      <a href="/start" className="btn">
        Start a project
      </a>
      <button className="menu" aria-label="Menu" onClick={() => toggle(!open)}>
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}
const start = (s = "") => (
  <a href={"/start" + s} className="btn blue">
    Start a project
  </a>
);
function Work({ home = false }) {
  const [index, set] = useState(0),
    [industry, filter] = useState(""),
    [style, choose] = useState(""),
    [current, preview] = useState<Site>(),
    [mobile, resize] = useState(false);
  const list = home
    ? [...sites.slice(index), ...sites.slice(0, index)].slice(0, 3)
    : sites.filter(
        (s) =>
          (!industry || industry === s.industry) &&
          (!style || style === s.style),
      );
  return (
    <section id="work">
      <div className="bar">
        {home ? (
          <>
            <h3>Featured concepts</h3>
            <div className="actions">
              <a href="/work">View all work</a>
              <button
                aria-label="Previous concept"
                onClick={() => set((index + sites.length - 1) % sites.length)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Next concept"
                onClick={() => set((index + 1) % sites.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </>
        ) : (
          <>
            <label>
              Industry
              <select value={industry} onChange={(e) => filter(e.target.value)}>
                <option value="">All industries</option>
                {sites.map((s) => (
                  <option key={s.key}>{s.industry}</option>
                ))}
              </select>
            </label>
            <label>
              Style
              <select value={style} onChange={(e) => choose(e.target.value)}>
                <option value="">All styles</option>
                {[...new Set(sites.map((s) => s.style))].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>
      <div className="workgrid">
        {list.map((s) => (
          <article key={s.key}>
            <a href={"/concept/" + s.key} aria-label={"Open " + s.name}>
              <Cover s={s} small />
            </a>
            <div className="bar">
              <div>
                <b>{s.name}</b>
                <span>{s.industry}</span>
              </div>
              <button className="preview" onClick={() => preview(s)}>
                <Monitor size={16} /> Preview
              </button>
            </div>
          </article>
        ))}
      </div>
      {!list.length && (
        <button
          className="btn"
          onClick={() => {
            filter("");
            choose("");
          }}
        >
          No matches · Clear filters
        </button>
      )}
      {current && (
        <Dialog close={() => preview(undefined)}>
          <div className="previewhead">
            <button onClick={() => resize(!mobile)}>
              {mobile ? <Monitor /> : <Smartphone />}{" "}
              {mobile ? "Desktop" : "Mobile"}
            </button>
            <a href={"/concept/" + current.key}>Open demo</a>
          </div>
          <iframe
            title={current.name}
            className={mobile ? "mobile" : ""}
            src={"/concept/" + current.key}
          />
        </Dialog>
      )}
    </section>
  );
}
const faq = [
  [
    "What does the $79 Launch plan cover?",
    "Up to three pages, one inquiry form, hosting, SSL, routine maintenance and up to 30 minutes of small edits each month. Unused time expires monthly. New pages, redesigns and integrations are quoted separately.",
  ],
  [
    "When can we go live?",
    "The target for a first Launch preview is five business days once your first $79 payment, approved copy, logo and photos are in. You get one consolidated revision round. Timing depends on feedback and domain access.",
  ],
  [
    "What do I own?",
    "You own your domain, original content and business data. Register the domain in your own account. I handle setup. Domain renewal and outside software fees are separate.",
  ],
  [
    "Can I cancel?",
    "Launch runs for six months from publication ($474 total). Your first $79 at kickoff covers month one. Before launch, you can cancel by email and pay only for time worked, capped at $79 plus agreed extras. After launch, the six-month commitment applies. Service ends after month six unless you opt in to monthly service. Email before renewal to stop at the end of a paid month. Request your content and a static copy within 30 days of service ending. Launch includes that copy after six paid months. Plus starts month to month at launch, with an optional static export for $450 less $37.50 per paid month, down to $0. Server features and third-party licenses are separate.",
  ],
  [
    "Do you work with existing websites?",
    "Yes. Send me your site and the step you want to make easier. I can sketch one change for free. A small update to a compatible form, menu or call to action is $99 once, after I confirm the scope.",
  ],
];
const services = [
  [
    "Managed websites",
    "Start with up to three pages on Launch or eight on Plus. Mobile layouts, your photos and branding, contact forms, basic search optimization, analytics setup and launch.",
  ],
  [
    "Hosting & maintenance",
    "I handle hosting, SSL, routine updates and minor edits. Send me your new hours, menu or service changes directly.",
  ],
  [
    "Online stores & booking",
    "Let customers compare products, choose variants or find a time for an appointment. Payment, calendar and membership integrations are scoped separately.",
  ],
  [
    "Custom business software",
    "Replace a shared spreadsheet with a dashboard for quotes, scheduling or financial reports. Larger database applications are quoted by workflow.",
  ],
  [
    "AI & automation",
    "Connect existing tools, organize call summaries or turn exports into repeatable reports with a human review step.",
  ],
];
function Rows({ items }: { items: string[][] }) {
  return (
    <div>
      {items.map(([a, b], i) => (
        <details key={a} open={i === 0}>
          <summary>
            {a}
            <Plus />
          </summary>
          <p>{b}</p>
        </details>
      ))}
    </div>
  );
}
function Pricing() {
  const [pack, set] = useState("Launch website"),
    [pages, add] = useState(0),
    [book, toggle] = useState(false);
  const store = pack === "Online store",
    fix = pack === "Single website fix",
    plus = pack === "Website Plus",
    custom = pack === "Custom software";
  const launch = pack === "Launch website";
  const cost = (store ? 900 : plus ? 495 : 0) + pages * 75 + (book ? 350 : 0);
  return (
    <section className="split">
      <div>
        <h2>Build your estimate.</h2>
        <p>
          Single website fix · $99 once
          <br />
          Launch · $0 setup + $79/month for six months ($474)
          <br />
          Plus · $495 setup + $125/month
          <br />
          Online store · from $900 + $125/month
          <br />
          Custom software · from $750, support quoted separately
        </p>
        <p>
          Launch includes up to three pages. Pay the first $79 at kickoff, then five monthly payments starting one month after launch. Continue monthly only if you opt in. Plus and store setup are due upfront with monthly service from launch. Domains and paid tools are separate.
        </p>
      </div>
      <div className="panel">
        <label>
          Package
          <select value={pack} onChange={(e) => set(e.target.value)}>
            {packages.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {!custom && !fix && (
          <>
            <label>
              Extra pages · $75 each
              <select value={pages} onChange={(e) => add(+e.target.value)}>
                {[0, 1, 2, 3, 4, 5].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <label>
              <input
                type="checkbox"
                checked={book}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              Advanced booking · +$350
            </label>
          </>
        )}
        <h3>
          {fix ? "$99 once · no subscription" : custom
            ? "From $750 · request a quote"
            : (store ? "From " : "") +
              "$" +
              cost +
              " setup + $" +
              (launch ? 79 : 125) +
              "/month"}
        </h3>
        {fix && <small>One change to a compatible page or form, one revision and a mobile check. Keep your current host. I’ll confirm access and scope before any payment. New integrations, paid tools and ongoing maintenance are separate.</small>}
        {launch && <small aria-live="polite">
          {(79 + cost).toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0})} due at kickoff including selected extras. Six-month minimum ${(474 + cost).toLocaleString("en-US")}. Twelve months ${(948 + cost).toLocaleString("en-US")} if continued. Static export included after six paid months.
        </small>}
        {(store || plus) && (
          <small>
            {store ? "Starting at " : ""}$
            {(cost + 12 * 125).toLocaleString("en-US")}{" "}
            for setup and 12 months of service. Pay monthly after launch. No
            annual commitment.
          </small>
        )}
        {start(
          "?package=" +
            encodeURIComponent(pack) +
            (custom || fix ? "" : "&pages=" + pages + "&booking=" + book),
        )}
      </div>
    </section>
  );
}
const packages = [
  "Launch website",
  "Website Plus",
  "Online store",
  "Custom software",
  "Single website fix",
];
function Inquiry() {
  const [busy, set] = useState(false),
    [msg, tell] = useState(""),
    [ok, done] = useState(false);
  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    set(true);
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(e.currentTarget))),
      });
      const r = await res.json();
      tell(r.msg);
      done(res.status === 201);
    } catch {
      tell(
        "No confirmation received. Please check your connection and try again.",
      );
    } finally {
      set(false);
    }
  }
  return (
    <section className="split inquiry">
      <div>
        <h1>
          Let’s talk
          <br />
          <em>business.</em>
        </h1>
        <p>
          Tell me what you have in mind. I’ll follow up by email with questions
          or a scope and price. No payment required.
        </p>
        <b>Noah Morris · Atlanta, GA</b>
      </div>
      {ok ? (
        <div role="status" className="panel">
          <Check />
          <h2>{msg}</h2>
          <a href="/">Home</a>
        </div>
      ) : (
        <form onSubmit={send}>
          <div className="pair">
            <label>
              Your name
              <input name="name" required maxLength={100} />
            </label>
            <label>
              Business name
              <input name="company" required maxLength={120} />
            </label>
          </div>
          <label>
            Work email
            <input name="email" type="email" required maxLength={254} />
          </label>
          <label>
            Current website (optional)
            <input type="url" placeholder="https://" name="website" />
          </label>
          <input name="fax" hidden tabIndex={-1} autoComplete="off" />
          {(
            [
              ["project", "Project", packages],
              [
                "style",
                "Inspiration",
                [
                  "Help me choose",
                  ...sites.map((s) => s.name + " · " + s.style),
                ],
              ],
              [
                "budget",
                "Initial budget",
                [
                  "$79 · Launch ($474 minimum)",
                  "$150–$499",
                  "$99 · single fix",
                  "$500–$999",
                  "$1,000–$3,000",
                  "$3,000+",
                  "Need guidance",
                ],
              ],
              [
                "timeline",
                "Timeline",
                ["Flexible", "Within two weeks", "This month", "Next quarter"],
              ],
            ] as [string, string, string[]][]
          ).map(([name, label, opts]) => (
            <label key={name}>
              {label}
              <select
                name={name}
                defaultValue={
                  name === "budget" && params.get("package")==="Single website fix" ? "$99 · single fix" : name === "budget" && (params.has("package") && params.get("package")!=="Launch website" || params.get("style")==="shop") ? "Need guidance" : name === "project"
                    ? params.get("package") || (params.get("style")==="shop"?"Online store":packages[0])
                    : name === "style"
                      ? opts[
                          sites.findIndex(
                            (s) => s.key === params.get("style"),
                          ) + 1
                        ]
                      : opts[0]
                }
              >
                {opts.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            What should customers be able to do?
            <textarea
              name="notes"
              required
              maxLength={1800}
              placeholder="Services, location, must-have pages, features, preferred times for a call…"
              defaultValue={
                params.has("pages")
                  ? "Extra pages: " +
                    Number(params.get("pages")) +
                    ". Advanced booking: " +
                    (params.get("booking") === "true" ? "yes" : "no") +
                    ". "
                  : ""
              }
            />
          </label>
          <small>
            Noah Morris stores this brief to respond to your inquiry. Please
            leave out passwords, payment details and sensitive data. Managed
            websites require monthly service. Launch has a six-month minimum ($474).
          </small>
          <button className="btn blue" disabled={busy}>
            {busy ? "Saving…" : "Send inquiry"}
          </button>
          <div role="alert">{msg}</div>
        </form>
      )}
    </section>
  );
}
function Home() {
  return (
    <>
      <section className="hero">
        <h1>
          Websites that
          <br />
          mean <em>business.</em>
        </h1>
        <div>
          <p>
              I build websites that help customers choose a service, request a quote or book a visit.{" "}
            <strong>$0 setup, $79/month</strong> for a three-page site. Six months, $474 total.
          </p>
          <div className="cta">
            {start()}
            <a href="/work">Explore work</a>
          </div>
        </div>
      </section>
      <Work home />
      <aside className="reviewbanner">
        <div><small>For local service businesses</small><h2>What happens after hours?</h2></div>
        <a className="btn blue" href="/review">Try a quote request</a>
      </aside>
      <Feature />
      <section className="split space">
        <h2>
          From first call
          <br />
          to <em>launch.</em>
        </h2>
        <Rows
          items={[
            [
              "Share your brief",
              "Tell me about your customers and choose a concept. I’ll confirm the scope and price before you commit.",
            ],
            [
              "Review your website",
              "Send your copy, logo and photos. Review a working preview and send your changes together.",
            ],
            [
              "Go live",
              "I connect your domain, test the forms and handle hosting, maintenance and updates from launch.",
            ],
          ]}
        />
      </section>
      <section className="split space">
        <h2>Common questions</h2>
        <Rows items={faq} />
      </section>
    </>
  );
}
function Agency() {
  const pages: Record<string, React.ReactNode> = {
    "/studioos": <Studio />,
    "/": <Home />,
    "/work": (
      <>
        <h1>
          Selected <em>work.</em>
        </h1>
        <p>
          Explore fictional businesses with working demos. All bookings, orders
          and inquiries inside concepts are simulated.
        </p>
        <Work />
        <Feature />
      </>
    ),
    "/pricing": (
      <>
        <Plans />
        <Pricing />
        <Rows items={faq} />
      </>
    ),
    "/services": (
      <section className="split">
        <div>
          <h1>
            What I <em>build.</em>
          </h1>
          <p>Websites for your customers. Tools for your team.</p>

          {start()}
        </div>
        <Rows items={services} />
      </section>
    ),
    "/about": (
      <section className="split">
        <h1>
          Meet <em>Noah.</em>
        </h1>
        <div>
          <h3>Independent developer · Brim</h3>
          <p>
            I’m Noah Morris, a mechanical engineering student at Georgia Tech
            and a professional full-stack developer in Atlanta.
          </p>
          <p>
            At DYO Investments I built operational software for a self-storage
            business with 14 facilities. My work included reporting dashboards,
            financial reconciliation and call analytics processing about 2,500
            calls each month.
          </p>
          <p>
            With Brim, you work directly with the person building your
            site. When you need a change, you know exactly who to ask.
          </p>

          {start()}
        </div>
      </section>
    ),
    "/start": <Inquiry />,
    "/review": <Review trade={params.get("trade")}/>,
    "/contact": <Inquiry />,
  };
  return (
    <>
      <Header />
      <main className={"wrap agency " + (route === "/" ? "" : "inner")}>
        {pages[route] || <h1>Page not found</h1>}
      </main>
      <footer className="wrap bottom">
        <b>Noah Morris · Atlanta, GA</b>
        <a href="/contact">Contact Noah</a>
      </footer>
    </>
  );
}

export function page(path: string) {
  route = path;
  const s = route.startsWith("/concept/") && findSite(route.split("/")[2]);
  return s ? <Concept s={s} /> : <Agency />;
}
export { sites };
if (!import.meta.env.SSR) {
  const root = document.getElementById("root")!;
  const component = page(route);
  if (root.hasChildNodes() && !location.search) hydrateRoot(root, component);
  else createRoot(root).render(component);
}

import Draft from "./draft"
import {ClientPage} from "./client";
import { Legal } from "./legal";
import React, { useState, useRef, useEffect } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  Smartphone,
  Menu,
  ChartNoAxesCombined,
  Eye,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import "@fontsource/oswald/latin-600.css";
import "@fontsource/bodoni-moda/latin-400.css";
import "@fontsource/bodoni-moda/latin-400-italic.css";
import "./style.css";
import { sites, findSite, type Site } from "./catalog";
import { Concept, Dialog } from "./concept";
import { Review } from "./review";
import { Offers, Growth } from "./offers";
import { Opportunity } from "./opportunity";
import { Journey } from "./journey";
import "./brim.css";
import "./polish.css";
export { sites };
const params = new URLSearchParams(import.meta.env.SSR ? "" : location.search);
function Compass() {
  const [open, toggle] = useState(false);
  return (
    <div className="compass">
      <a className="logoB" href="/">
        <img src="/mark.svg" alt="" />
        brim
      </a>
      <div className="toolsB">
        <a href="/growth/" className="growthLink">
          <ChartNoAxesCombined size={18} />
          Growth CRM
        </a>
        <button
          className="orb"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => toggle(!open)}
        >
          <Menu size={21} />
        </button>
      </div>
      {open && (
        <Dialog close={() => toggle(false)}>
          <div className="jumpB">
            {[
              ["Customer tools", "/showcase/"],
              ["Industry comparison", "/preview/"],
              ["What we offer", "/offers/"],
              ["Growth CRM", "/growth/"],
              ["Contact", "/contact/"],
              ["Start a project", "/start/"],
              ["Privacy", "/privacy/"],
              ["Terms", "/terms/"],
            ].map(([k, l]) => (
              <a key={k} href={l}>
                {k}
              </a>
            ))}
          </div>
        </Dialog>
      )}
    </div>
  );
}
const order = [
  "detail",
  "cafe",
  "photo",
  "shop",
  "garden",
  "build",
  "barber",
  "journal",
].map((k) => findSite(k)!);
const views: Record<string, [string, string]> = {
  detail: ["Packages", "services"],
  garden: ["Estimator", "services"],
  barber: ["Barbers", "look"],
  cafe: ["Menu", "collection"],
  shop: ["Shop", "collection"],
  photo: ["Series", "collection"],
  journal: ["Articles", "collection"],
  build: ["Projects", "collection"],
};
function WindowArt({ s }: { s: Site }) {
  const image = (id: number) => (
    <img src={"/p" + id + ".jpg"} alt="" draggable={false} key={id} />
  );
  return (
    <div className={"artB " + s.key} aria-hidden="true">
      {s.key === "detail" ? (
        <>
          {image(36)}
          <b>APEX</b>
          <strong>
            Beyond
            <br />
            clean.
          </strong>
          <i>Book a detail</i>
        </>
      ) : s.key === "cafe" ? (
        <>
          <b>Mallow</b>
          <em>Fresh from the counter</em>
          <div>
            {s.gallery.slice(0, 3).map((p, i) => (
              <span key={p}>
                {image(p)}
                {s.items[i]} · ${s.prices[i]}
              </span>
            ))}
          </div>
        </>
      ) : s.key === "photo" ? (
        <>
          {image(26)}
          <strong>
            Somewhere
            <br />
            still
          </strong>
          <em>I R I S &nbsp; L A N E</em>
        </>
      ) : s.key === "shop" ? (
        <>
          <b>Forme</b>
          <em>SHOP ALL &nbsp; / &nbsp; BAG (0)</em>
          <div>
            {s.gallery.slice(0, 2).map((p, i) => (
              <span key={p}>
                {image(p)}
                {s.items[i]} <i>${s.prices[i]}</i>
              </span>
            ))}
          </div>
        </>
      ) : s.key === "garden" ? (
        <>
          {image(7)}
          <b>Verdant</b>
          <strong>
            Garden
            <br />
            estimate
          </strong>
          <small>Seasonal care</small>
          <i>Get a quote</i>
        </>
      ) : s.key === "build" ? (
        <>
          <b>Framecraft</b>
          <em>SELECTED WORK</em>
          {image(29)}
          <strong>Courtyard house</strong>
        </>
      ) : s.key === "barber" ? (
        <>
          <b>Crown &amp; Co.</b>
          <strong>Meet the team</strong>
          <div>{s.gallery.map(image)}</div>
        </>
      ) : (
        <>
          <b>Outside Hours</b>
          {image(32)}
          <strong>
            A night
            <br />
            close to
            <br />
            home
          </strong>
          <em>FIELD NOTES</em>
        </>
      )}
    </div>
  );
}
function Gallery() {
  const rail = useRef<HTMLDivElement>(null),
    [index, set] = useState(0),
    [selected, select] = useState<Site>(),
    [mobile, size] = useState(false);
  const [interior, setInterior] = useState(false);
  const [edges, edge] = useState([true, false]);
  useEffect(() => {
    const r = rail.current!;
    const wheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) || !e.deltaY)
        return;
      if (
        (r.scrollLeft < 1 && e.deltaY < 0) ||
        (r.scrollLeft + r.clientWidth >= r.scrollWidth - 1 && e.deltaY > 0)
      )
        return;
      e.preventDefault();
      r.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 26 : 1.3);
    };
    r.addEventListener("wheel", wheel, { passive: false });
    const ob = new ResizeObserver(() => sync());
    ob.observe(r);
    return () => {
      r.removeEventListener("wheel", wheel);
      ob.disconnect();
    };
  }, []);
  function sync() {
    const r = rail.current!;
    const end = r.scrollWidth - r.clientWidth;
    edge([r.scrollLeft < 2, r.scrollLeft > end - 2]);
    set(Math.round((r.scrollLeft / Math.max(1, end)) * 100));
  }
  const move = (delta: number) => {
    const r = rail.current!;
    r.scrollBy({
      left:
        delta *
        ((r.children[1] as HTMLElement).offsetLeft -
          (r.children[0] as HTMLElement).offsetLeft),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  return (
    <div className="shelfB">
      <div className="railHead">
        <h2>See it in action</h2>
        <div className="stepB">
          <a className="watchSpot" href="/showcase/" aria-label="Watch the 19 second Brim showcase"><span aria-hidden="true">▶</span> Watch<span className="durationSpot"> 0:19</span></a>
          <button
            aria-label="Previous concept"
            disabled={edges[0]}
            onClick={() => move(-1)}
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Next concept"
            disabled={edges[1]}
            onClick={() => move(1)}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div
        ref={rail}
        className="railB"
        onScroll={sync}
        aria-label="Website concepts"
        role="region"
      >
        {[
          ["paint","Wall color preview","Try a paint color"],
          ["buffet","Lunch planner","Stay under budget"],
          ["detail","Visit finder","Fit two cars into one visit"],
        ].map(([key,title,alt])=><a key={key} className="tileB demoCard" href={"/examples/"+key+".html"}>
            <div className="demoImage"><img src={"/examples/"+key+"-tool.webp"} alt={alt} /></div>
            <div className="captionB"><strong>{title}</strong><span>Try it ↗</span></div>
        </a>)}
        {order.map((s) => (
          <button
            key={s.key}
            className="tileB"
            aria-label={"Preview " + s.name}
            onClick={() => {
              size(false);
              setInterior(!["detail", "photo"].includes(s.key));
              select(s);
            }}
          >
            <WindowArt s={s} />
            <div className="captionB">
              <strong>{s.industry}</strong>
              <span>
                <Eye size={16} /> Preview
              </span>
            </div>
          </button>
        ))}
      </div>
      <input
        className="scrubB"
        aria-label="Scroll portfolio"
        type="range"
        min="0"
        max="100"
        value={index}
        onChange={(e) => {
          const r = rail.current!;
          r.scrollLeft =
            ((r.scrollWidth - r.clientWidth) * Number(e.target.value)) / 100;
        }}
      />
      {selected && (
        <Dialog close={() => select(undefined)}>
          <div className="lookB">
            <div className="switchB">
              {["Home", views[selected.key][0]].map((label, n) => (
                <button
                  key={label}
                  aria-pressed={interior === !!n}
                  onClick={() => setInterior(!!n)}
                >
                  {label}
                </button>
              ))}
            </div>
            <button className="device" onClick={() => size(!mobile)}>
              {mobile ? <Monitor size={18} /> : <Smartphone size={18} />}
              {mobile ? "Desktop" : "Mobile"}
            </button>
            <a
              className="openDemo"
              href={
                "/concept/" +
                selected.key +
                "/" +
                (interior ? "#" + views[selected.key][1] : "")
              }
              target="_blank"
              rel="noreferrer"
            >
              Open demo
            </a>
            <a
              className="pickDemoB"
              href={
                "/start/?style=" +
                selected.key +
                "&package=" +
                encodeURIComponent(
                  ["cafe", "shop"].includes(selected.key)
                    ? "Online store"
                    : ["detail", "barber"].includes(selected.key)
                      ? "Website Plus"
                      : "Launch website",
                )
              }
            >
              Use this style{" "}
              <small>
                {["cafe", "shop"].includes(selected.key)
                  ? "Store from $900 + $125/mo"
                  : ["detail", "barber"].includes(selected.key)
                    ? "Booking from $495 + $125/mo"
                    : "Launch from $49.99/mo"}
              </small>
            </a>
          </div>
          <iframe
            title={selected.name}
            className={mobile ? "mobile" : ""}
            key={String(interior)}
            src={
              "/concept/" +
              selected.key +
              "/?sample=1" +
              (interior ? "#" + views[selected.key][1] : "")
            }
          />
        </Dialog>
      )}
    </div>
  );
}
function Showcase() {
  const demos = [
    ["paint","Painting","Recolor a wall in your own photo"],
    ["buffet","Catering","Fit a team lunch into a budget"],
    ["detail","Auto detailing","Match a service to a time slot"],
  ];
  return <section className="brimSpotlight">
    <video controls muted playsInline preload="metadata" poster="/examples/cover.jpg" src="/examples/brim.mp4" aria-label="Silent Brim demo reel showing the three interactive examples listed here" />
    <div>
      <h1>Let customers try it.</h1>
      <p>Build a request, then open Owner view to see the job details and a suggested reply.</p>
      <a className="primeB" href="/preview/">Compare my business</a>
      <div className="spotLinks">
        {demos.map(([id,label,task])=><a key={id} href={"/examples/"+id+".html"}>
          <img src={"/examples/"+id+".jpg"} alt="" />
          <span><strong>{label}</strong>{task}</span><span aria-hidden="true">↗</span>
        </a>)}
      </div>
      <small>Fictional examples. Launch starts at $49.99/month. Custom tools are quoted separately. <a href="/offers/">See pricing</a></small>
    </div>
  </section>
}
function Home() {
  return (
    <>
      <div className="pitchB">
        <h1>Turn visits into customers.</h1>
        <p>See how your business compares and what could bring in more bookings or sales.</p>
        <div className="duoB">
          <a href="/preview/" className="primeB">
            Compare my business
          </a>
          <a href="/offers/" className="glassB">
            What we offer
          </a>
        </div>
        <small>Free comparison · Websites from $49.99/mo · Custom tools quoted separately</small>
      </div>
      <Gallery />
    </>
  );
}
export function page(path: string) {
  const concept = path.startsWith("/concept/") && findSite(path.split("/")[2]);
  if (concept) {
    const brand = import.meta.env.SSR
      ? ""
      : new URLSearchParams(location.hash.slice(1))
          .get("preview")
          ?.trim()
          .slice(0, 60);
    if(brand)return <Draft site={{...concept,name:brand}} params={new URLSearchParams(location.hash.slice(1))}/>;
    return (
      <Concept
        s={concept}
        embedded={!!brand || params.has("sample")}
      />
    );
  }
  const home = ["/", "/work", "/about"].includes(path);
  const review = path === "/review";
  return (
    <main
      className={"brimB " + (home ? "homeB" : review ? "reviewB" : "insideB")}
    >
      <Compass />
      {home ? (
        <Home />
      ) : path === "/showcase" ? (
        <Showcase />
      ) : path === "/terms" || path === "/privacy" ? (
        <Legal privacy={path === "/privacy"} />
      ) : ["/payment","/billing","/offer","/delivery"].includes(path) ? (<ClientPage path={path}/>) : review ? (
        <div className="wrap agency">
          <Review trade={params.get("trade")} />
        </div>
      ) : ["/pricing", "/services", "/offers"].includes(path) ? (
        <Offers />
      ) : ["/growth", "/studioos"].includes(path) ? (
        <Growth />
      ) : (
        path === "/preview" ? <Opportunity params={params} /> : <Journey params={params} />
      )}
      {!home && (
        <div className="policyB">
          <a href="/privacy/" target="_blank" rel="noreferrer">
            Privacy
          </a>
          <a href="/terms/" target="_blank" rel="noreferrer">
            Terms
          </a>
        </div>
      )}
    </main>
  );
}
if (!import.meta.env.SSR) {
  const path = location.pathname.replace(/\/$/, "") || "/";
  startTraffic(path);
  const root = document.getElementById("root")!;
  const app = page(path);
  if (
    root.hasChildNodes() &&
    !location.search &&
    !location.hash.startsWith("#preview=")
  )
    hydrateRoot(root, app);
  else createRoot(root).render(app);
}
import "./inside.css";
import {startTraffic} from './traffic'

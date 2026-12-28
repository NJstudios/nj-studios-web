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
import { Journey } from "./journey";
import "./brim.css";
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
              ["Portfolio", "/"],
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
  "photo",
  "cafe",
  "build",
  "shop",
  "garden",
  "journal",
  "barber",
].map((k) => findSite(k)!);
function WindowArt({ s }: { s: Site }) {
  return (
    <div className={"miniB " + s.key}>
      <img src={"/p" + s.photo + ".jpg"} alt="" draggable={false} />
      <div className="miniTop">
        <strong>{s.name}</strong>
        <span>
          Overview &nbsp;&nbsp;&nbsp; {s.key === "cafe" ? "Menu" : "Explore"}{" "}
          &nbsp;&nbsp;&nbsp; Contact
        </span>
        <Menu />
      </div>
      <div className="miniType">
        <b>{s.title}</b>
        <span>{s.cta}</span>
      </div>
    </div>
  );
}
function Gallery() {
  const rail = useRef<HTMLDivElement>(null),
    [index, set] = useState(0),
    [selected, select] = useState<Site>(),
    [mobile, size] = useState(false);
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
        <h2>Selected concepts</h2>
        <div className="stepB">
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
        {order.map((s) => (
          <button
            key={s.key}
            className="tileB"
            aria-label={"Preview " + s.name}
            onClick={() => {
              size(false);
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
            <button className="device" onClick={() => size(!mobile)}>
              {mobile ? <Monitor size={18} /> : <Smartphone size={18} />}
              {mobile ? "Desktop" : "Mobile"}
            </button>
            <a href={"/concept/" + selected.key + "/"}>Open demo</a>
            <a href={"/start/?style=" + selected.key}>Use this style</a>
          </div>
          <iframe
            title={selected.name}
            className={mobile ? "mobile" : ""}
            src={"/concept/" + selected.key + "/"}
          />
        </Dialog>
      )}
    </div>
  );
}
function Home() {
  return (
    <>
      <div className="pitchB">
        <h1>Your future is online.</h1>
        <p>Custom websites for $79 a month. No setup fee.</p>
        <div className="duoB">
          <a href="/start/" className="primeB">
            Start a project
          </a>
          <a href="/offers/" className="glassB">
            What we offer
          </a>
        </div>
        <small>Six months · $474 total · Free preview</small>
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
    return (
      <Concept
        s={brand ? { ...concept, name: brand } : concept}
        embedded={!!brand}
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
      ) : path === "/terms" || path === "/privacy" ? (
        <Legal privacy={path === "/privacy"} />
      ) : review ? (
        <div className="wrap agency">
          <Review trade={params.get("trade")} />
        </div>
      ) : ["/pricing", "/services", "/offers"].includes(path) ? (
        <Offers />
      ) : ["/growth", "/studioos"].includes(path) ? (
        <Growth />
      ) : (
        <Journey params={params} />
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

import {bookingLink} from "./bookingLinks";
import {visitInfo} from './traffic'
import { useState } from "react";
import { ArrowRight, RotateCcw, Inbox, Check } from "lucide-react";
import "./review.css";
const trades = [
  [
    "wash",
    "Exterior cleaning",
    "Which service?",
    "House wash",
    "Gutter cleaning",
    "Roof cleaning",
    "How many stories?",
    "One",
    "Two",
    "Three or more",
    "garden",
  ],
  [
    "detail",
    "Auto detailing",
    "What needs cleaning?",
    "Interior",
    "Exterior",
    "Full detail",
    "Vehicle type",
    "Car",
    "SUV",
    "Truck or van",
    "detail",
  ],
  [
    "garden",
    "Landscaping",
    "What are you planning?",
    "Lawn care",
    "Garden refresh",
    "Retaining wall",
    "Project size",
    "Small area",
    "Front or back yard",
    "Whole property",
    "garden",
  ],
  [
    "barber",
    "Barbershop",
    "Which service?",
    "Haircut",
    "Beard trim",
    "Cut and shave",
    "Preferred barber",
    "First available",
    "Regular barber",
    "New customer",
    "barber",
  ],
  [
    "hvac",
    "Heating & air",
    "Non-urgent service",
    "Routine tune-up",
    "New installation",
    "System estimate",
    "Service plan",
    "Current member",
    "New customer",
    "Unsure",
    "build",
  ],
  ["roof","Roofing","What are you planning?","Inspection","Repair estimate","Replacement","Property","House","Commercial building","Multi-unit property","build","Ask for the roof type and photos taken from the ground."],
  ["tree","Tree care","Non-urgent visit","Pruning","Removal assessment","Tree health review","Access","Front yard","Backyard with gate","Access uncertain","garden","Check gate width and request a photo before sending the crew."],
  ["plumbing","Plumbing","Planned work","Fixture installation","Water heater estimate","Pipe replacement","Location","Bathroom","Kitchen","Whole property","build","Ask for the fixture model or a photo before quoting."],
  ["electric","Electrical","Planned work","New installation","Lighting project","Service upgrade","Project stage","Budgeting","Plans ready","Ready for a visit","build","Ask for project plans and coordinate a walkthrough."],
  ["clean","Cleaning","What needs cleaning?","Whole home","Carpets","Office","How often?","One time","Every two weeks","Monthly","wash","Confirm the space, surface types and site access before pricing."],
  ["event","Event photography","What are you planning?","Headshots","Wedding","Company event","Hours of coverage","Under 2","2 to 4","Full day","photo","Ask for the date and venue before quoting coverage."],
  ["project","Outdoor projects","What are you planning?","Landscape design","Hardscaping","Drainage","Where are you in the process?","Collecting ideas","Ready for an estimate","Have plans","garden","Ask for a site photo or existing drawings before scheduling."],
  ["wrap","Vehicle graphics","Project type","Full wrap","Partial wrap","Fleet lettering","Vehicle count","One","2 to 5","6 or more","detail","Ask for model years, vehicle photos and available logo files."],
];
export function Review({ trade }: { trade: string | null }) {
  const [index, setIndex] = useState(
      Math.max(
        0,
        trades.findIndex((t) => t[0] === trade),
      ),
    ),
    [submitted, setSubmitted] = useState(false),
    [result, save] = useState<string[]>([]),
    [error, tell] = useState(""),
    [busy, work] = useState(false);
  const t = trades[index];
  return (
    <div className="review">
      <div className="trial">
        <div>
          <small>Interactive example · Atlanta, GA</small>
          <h1>
            It’s 8 pm.
            <br />A customer wants{" "}
            <em>{index === 3 ? "a cut." : "a quote."}</em>
          </h1>
          <p>
            What would you need to know before calling back? Try a short
            request, then see what your team would receive.
          </p>
          <div className="trades">
            {trades.map(([key, name], i) => i<5||i===index ? (
              <button
                key={key}
                aria-pressed={index === i}
                onClick={() => {
                  setIndex(i);
                  save([]);
                }}
              >
                {name}
              </button>
            ):null)}
          </div>
          <a className="fulldemo" href={bookingLink(t[0])}>
            Book a free call <ArrowRight size={17} />
          </a>
        </div>
        <div className="previewbox" key={t[0]}>
          <div className="previewpaper" aria-live="polite">
            <small>
              {result.length ? "02 / Owner view" : "01 / Customer view"} ·
              Simulation
            </small>
            {result.length ? (
              <>
                <h3>
                  <Inbox size={26} /> New request
                </h3>
                <p>Sam Lee · Sample customer</p>
                <dl>
                  {["Service", t[6], "Service ZIP", "Call back"].map((x, j) => (
                    <div key={x}>
                      <dt>{x}</dt>
                      <dd>{result[j]}</dd>
                    </div>
                  ))}
                </dl>
                <p>
                  {t[11] || "Confirm availability and price on the call."} No message was sent.
                </p>
                <a className="fulldemo" href={bookingLink(t[0])}>Plan this with Noah · 15 min <ArrowRight size={16} /></a>{" "}
                <button className="btn" onClick={() => save([])}>
                  <RotateCcw size={16} /> Try again
                </button>
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  save([...new FormData(e.currentTarget).values()].map(String));
                }}
              >
                <h3>{t[1]}</h3>
                {[2, 6].map((j) => (
                  <label key={j}>
                    {t[j]}
                    <select name={"input" + j}>
                      {t.slice(j + 1, j + 4).map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>
                  </label>
                ))}
                <div className="pair">
                  <label>
                    Service ZIP
                    <select name="zip">
                      <option>30188</option>
                      <option>30114</option>
                      <option>30004</option>
                    </select>
                  </label>
                  <label>
                    Best callback
                    <select name="time">
                      <option>9 – 11 am</option>
                      <option>1 – 3 pm</option>
                      <option>4 – 5 pm</option>
                    </select>
                  </label>
                </div>
                <button className="btn">
                  See the owner view <ArrowRight size={18} />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
      <div className="trial ask" id="request">
        <div>
          <h2>Want a second pair of eyes?</h2>
          <p>
            Send me your business website. I’ll email you one specific
            improvement to make it easier for people to request a service on
            their phone.
          </p>
          <strong>Noah Morris · Free review · No mailing list</strong>
          <p>
            <a className="fulldemo" href="/offers/">
              See website pricing <ArrowRight size={17} />
            </a>
          </p>
        </div>
        {submitted ? (
          <div role="status">
            <Check />
            <h3>Request received</h3>
            <p>I’ll review your site and reply to the address you supplied.</p>
          </div>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const data = Object.fromEntries(new FormData(e.currentTarget));
              work(true);
              tell("");
              try {
                const r = await fetch("/api/inquiry", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    ...data,
                    visit:visitInfo(),
                    project: "One free website review",
                    budget: "No charge",
                    timeline: "Flexible",
                    style: t[1],
                    notes:
                      "Requested one email with a mobile website suggestion only. No mailing list. Selected example: " +
                      t[1],
                  }),
                });
                if (r.status === 201) setSubmitted(true);
                else tell((await r.json()).msg || "Please check your request.");
              } catch {
                tell("No confirmation received. Please try again.");
              } finally {
                work(false);
              }
            }}
          >
            <div className="pair">
              <label>
                Your name
                <input name="name" required maxLength={100} />
              </label>
              <label>
                Business
                <input name="company" required maxLength={120} />
              </label>
            </div>
            <label>
              Website
              <input
                type="url"
                name="website"
                required
                placeholder="https://example.com"
                maxLength={500}
                pattern="https?://.+"
              />
            </label>
            <label>
              Work email
              <input type="email" name="email" required maxLength={254} />
            </label>
            <input name="fax" hidden tabIndex={-1} autoComplete="off" />
            <small>
              This sends a real request to Noah Morris. I’ll store these details
              to review your public site and send the requested email.
            </small>
            <button className="btn blue" disabled={busy}>
              {busy ? "Sending…" : "Request my free review"}
            </button>
            {error && <div role="alert">{error}</div>}
          </form>
        )}
      </div>
    </div>
  );
}

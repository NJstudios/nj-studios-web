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
            {trades.map(([key, name], i) => (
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
            ))}
          </div>
          <a className="fulldemo" href={"/concept/" + t[10]}>
            Explore a related website <ArrowRight size={17} />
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
                  Confirm availability and price on the call. No message was
                  sent.
                </p>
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

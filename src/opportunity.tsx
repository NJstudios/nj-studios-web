import {bookingPreset} from "./bookingLinks";
import { Call, CancelCall } from "./Call";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChartNoAxesColumn,
  ArrowLeft,
  CalendarDays,
} from "lucide-react";
import { track } from "./traffic";
import { Dialog } from "./concept";
import {
  industries,
  trades,
  example,
  metrics,
  evidence,
  playbook,
  type Metric,
} from "./benchmarks";
import "./opportunity.css";
const goals = {
  booking: "Book more visits",
  ads: "Get more leads",
  quotes: "Win more quotes",
  checkout: "Sell more online",
  online: "Take bookings online",
};
const hints = {
  booking: "I’d like customers to choose a time without calling.",
  ads: "I want more ad clicks to turn into inquiries.",
  quotes: "Make it easy to approve a quote on a phone.",
  checkout: "I want a faster checkout with shipping costs up front.",
  online: "Let customers reschedule without calling.",
};
const num = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 2 });
const pct = (n: number) => num(n) + "%";
const methods = ["Phone calls", "Request form", "Live calendar"];
function defaults(key: Metric) {
  const [, , total, count] = example[key];
  return { total: String(total), count: String(count), lift: 20, edited: 0 };
}
function ValueEstimate({ metric, extra }: { metric: Metric; extra: number }) {
  const [fraction, setFraction] = useState("");
  const [value, setValue] = useState("");
  const shared = metric === "online",
    direct = metric === "checkout" || metric === "quotes";
  const ready = (direct || fraction !== "") && value !== "";
  const valid =
    Number(value) >= 0 &&
    Number(value) <= 1000000 &&
    Number(fraction) >= 0 &&
    Number(fraction) <= (shared ? 1000000 : 100);
  const amount =
    (extra * Number(value) * (direct ? 1 : Number(fraction) / 100)) /
    (shared ? 60 : 1);
  const label = shared
    ? "Minutes saved per booking"
    : direct
      ? "Profit per " +
        (metric === "quotes" ? "job" : "buying session") +
        " ($)"
      : "Profit per job ($)";
  return (
    <details className="oppValue">
      <summary>
        {shared
          ? "What could the saved time be worth?"
          : "What could that be worth?"}
      </summary>
      <div className="oppNumbers">
        {!direct && (
          <label>
            {shared
              ? "Staff cost per hour ($)"
              : "Share becoming paid jobs (%)"}
            <input
              type="number"
              min="0"
              max={shared ? 1000000 : 100}
              step="any"
              inputMode="decimal"
              value={fraction}
              onChange={(e) => setFraction(e.target.value)}
            />
          </label>
        )}
        <label>
          {label}
          <input
            type="number"
            min="0"
            max="1000000"
            step="any"
            inputMode="decimal"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
        </label>
      </div>
      <div aria-live="polite">
        {ready &&
          (valid ? (
            <strong>
              ${num(amount)} {shared ? "of staff time" : "extra profit"} per
              month before project costs
            </strong>
          ) : (
            "Check the amounts and use a percentage between 0 and 100."
          ))}
      </div>
      <small>Illustration only. These inputs stay on this device.</small>
    </details>
  );
}

export function Opportunity({ params }: { params: URLSearchParams }) {
  const preset=bookingPreset(params);
  const initial = preset?.[0] ||
    industries.find(
      (name) => name.toLowerCase() === params.get("industry")?.toLowerCase(),
    ) || industries[0];
  const [field, setField] = useState(initial);
  const [metric, setMetric] = useState(metrics(initial)[0]);
  const [method, setMethod] = useState(methods[0]);
  const [values, update] = useState<
    Record<string, ReturnType<typeof defaults>>
  >({});
  const [plan, setPlan] = useState(false);

  const [note, write] = useState(preset?.[1]||"");
  const [compare, toggle] = useState(false);
  const [cancel, manage] = useState("");
  useEffect(() => {
    const read = () =>
      manage(location.hash.match(/^#cancel=([a-f0-9-]{36})$/)?.[1] || "");
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const heading = useRef<HTMLHeadingElement>(null);
  const events = useRef(new Set<string>());
  function once(event: string) {
    if (events.current.has(event)) return;
    events.current.add(event);
    track(event);
  }
  useEffect(() => {
    once("open");
  }, []);
  const key = metric === "booking" ? method : metric;
  const model = values[key] || defaults(metric);
  function change(part: Partial<typeof model>) {
    once("goal");
    once("design");
    update({ ...values, [key]: { ...model, ...part } });
  }
  const { total, count, lift, edited } = model;
  const n = Number(total),
    c = Number(count);
  const valid =
    /^\d{1,8}$/.test(total) && /^\d{1,8}$/.test(count) && n > 0 && c <= n;
  const calls = metric === "booking" && method === methods[0];
  const base = calls
    ? "Incoming calls"
    : metric === "booking" && method === methods[1]
      ? "Form requests"
      : example[metric][0];
  const result = calls ? "Calls booked" : example[metric][1];
  const units = example[metric][4];
  const share = metric === "online";
  const current = valid ? (c / n) * 100 : 0;
  const possible = valid
    ? Math.min(n, share ? c + (n * lift) / 100 : c * (1 + lift / 100))
    : 0;
  const future = valid ? (possible / n) * 100 : 0;
  const data = evidence(field, metric);
  const callRates: Record<string, [number, string]> = {
    Plumbing: [43, "Plumbing"],
    Electrical: [41, "Electrical"],
    "Air conditioning": [38, "HVAC"],
    "Heating & furnaces": [38, "HVAC"],
  };
  const [phoneRate, group] = callRates[field] || [42, "All trades"];
  const historical = !!(calls && trades[field]);
  const marker = historical ? phoneRate : data?.marker;
  const range = Math.min(100, Math.max(1, marker || 0, current, future) * 1.12);
  const bars: [string, number, string][] = [
    [edited === 3 ? "Your rate" : "Starting rate", current, "base"],
    ...(marker != null
      ? [
          [
            historical
              ? "Trade rate"
              : metric === "quotes"
                ? "Half of quotes"
                : metric === "ads" || metric === "checkout"
                  ? "Peer median"
                  : "Peer average",
            marker,
            "peer",
          ] as [string, number, string],
        ]
      : []),
    ["What if", future, "target"],
  ];

  const [title, idea] = playbook(field, metric, method);
  const sample = edited !== 3;
  const changeText = share
    ? "+" + lift + " percentage points online"
    : "+" + lift + "% relative conversion";
  const delta = num(possible - c);
  const summary =
    base +
    " " +
    total +
    " · " +
    result +
    " " +
    count +
    " · " +
    pct(current) +
    " → " +
    pct(future);
  const scenarios = metrics(field);

  const [custom, other] = useState(!!preset);
  const goal = custom ? "" : goals[metric];
  if (cancel) return <CancelCall token={cancel} />;
  if (plan)
    return (
      <Call
        industry={field}
        goal={goal}
        message={note.trim()}
        scenario={
          custom || sample || !valid
            ? ""
            : "Monthly inputs & example · " + summary + " · " + changeText
        }
        back={() => {
          setPlan(false);
          requestAnimationFrame(() => heading.current?.focus());
        }}
      />
    );
  function forward() {
    once("goal");
    once("design");
    once("review");
    setPlan(true);
  }
  return (
    <section className="oppWrap askWrap">
      <div className="oppGrid">
        <div className="askLeft">
          <h1 ref={heading} tabIndex={-1}>
            What should your site do?
          </h1>
          <label className="oppField">
            Industry
            <select
              aria-label="Industry"
              value={field}
              onChange={(e) => {
                const v = e.target.value;
                setField(v);
                if(preset && note===preset[1])write("");
                other(false);
                setMetric(metrics(v)[0]);
                update({});
                setMethod(methods[0]);
                once("goal");
              }}
            >
              {industries.map((f) => (
                <option key={f}>{f}</option>
              ))}
            </select>
            <ChevronDown size={17} />
          </label>

          <div className="oppChoices" role="group" aria-label="Choose a goal">
            {scenarios.map((m) => (
              <button
                key={m}
                aria-pressed={!custom && m === metric}
                onClick={() => {
                  if(preset && note===preset[1])write("");
                  setMetric(m);
                  other(false);
                  once("goal");
                }}
              >
                {goals[m]}
              </button>
            ))}
            <button
              aria-pressed={custom}
              onClick={() => {
                other(true);
                once("goal");
                document.getElementById("wish")?.focus();
              }}
            >
              Something else
            </button>
          </div>
          <label className="askNote">
            Tell us what you need{!custom && <span> · Optional</span>}
            <textarea
              id="wish"
              maxLength={600}
              rows={3}
              placeholder={custom ? "I’d love a way to…" : hints[metric]}
              value={note}
              onChange={(e) => {
                write(e.target.value);
                once("goal");
              }}
            />
          </label>
          <button
            className="oppGo"
            disabled={custom && !note.trim()}
            onClick={forward}
          >
            <CalendarDays size={18} /> Book a free call <ArrowRight size={18} />
          </button>
          <small>15 minutes with Noah</small>
        </div>
        <div className="askArt" aria-live="polite">
          {!custom && data ? (
            <div key={field + metric} className="askEvidence">
              <div className="askRing">
                <svg viewBox="0 0 260 260" aria-hidden="true">
                  <circle
                    cx="130"
                    cy="130"
                    r="117"
                    pathLength="100"
                    strokeDasharray=".36 .64"
                    stroke="#878499"
                    strokeWidth="5"
                    fill="none"
                  />
                  <circle
                    cx="130"
                    cy="130"
                    r="100"
                    strokeWidth="13"
                    stroke="#ffffff14"
                    fill="none"
                  />
                  <circle
                    className="askArc"
                    cx="130"
                    cy="130"
                    r="100"
                    pathLength="100"
                    strokeWidth="13"
                    stroke="currentColor"
                    fill="none"
                    strokeDasharray={
                      parseFloat(data.value.replace(">", "")) + " 100"
                    }
                    transform="rotate(-90 130 130)"
                  />
                </svg>
                <strong>{data.value}</strong>
              </div>
              <div className="askCopy">
                <h2>{data.copy}</h2>
                <a href={data.url} target="_blank" rel="noreferrer">
                  {data.source} <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          ) : (
            <div className="askCopy">
              <CalendarDays size={52} />
              <h2>
                {custom
                  ? "Bring your idea. We’ll map out the next step."
                  : title}
              </h2>
            </div>
          )}
          {!custom && (
            <button
              className="askCalc"
              onClick={() => {
                toggle(true);
                once("goal");
                once("design");
              }}
            >
              <ChartNoAxesColumn size={16} /> Compare my numbers
            </button>
          )}
        </div>
      </div>
      <div className="oppBottom">
        <a href="/start/?live=1">Open the design editor ↗</a>
      </div>
      {compare && (
        <Dialog close={() => toggle(false)}>
          <div className="askCompare">
            <div className="oppPanel">
              <div className="oppLine">
                <h2>One month</h2>
                <button
                  className="oppReset"
                  onClick={() => change(defaults(metric))}
                >
                  {sample ? "Example numbers" : "Your numbers"} · Reset
                </button>
              </div>
              {metric === "booking" && (
                <div
                  className="oppMethods"
                  role="group"
                  aria-label="Current booking method"
                >
                  {methods.map((m) => (
                    <button
                      key={m}
                      aria-pressed={method === m}
                      onClick={() => {
                        setMethod(m);
                        once("goal");
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
              <div className="oppNumbers">
                {(
                  [
                    ["total", base],
                    ["count", result],
                  ] as const
                ).map(([k, label], i) => (
                  <label key={k}>
                    {label}
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={8}
                      value={model[k]}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        change({
                          [k]: e.target.value.trim(),
                          edited: edited | (i + 1),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              {valid ? (
                <div className="oppBars">
                  {bars.map(([name, value, id]) => (
                    <div key={id} className={id}>
                      <span>{name}</span>
                      <i>
                        <b style={{ width: (value / range) * 100 + "%" }} />
                      </i>
                      <strong>{pct(value)}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p role="alert">
                  Enter whole numbers. The first must be positive and at least
                  as large as the second.
                </p>
              )}
              {historical && (
                <small className="oppHistory">
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href="https://www.servicetitan.com/blog/data-call-booking-rates"
                  >
                    ServiceTitan ↗
                  </a>{" "}
                  · {group} · June 2022 call booking rate
                </small>
              )}
              <label className="oppSlider">
                <span className="oppLine">
                  {share
                    ? "Shift to online booking"
                    : "What if conversion rose by…"}
                  <strong>
                    +{lift}
                    {share ? " pts" : "%"}
                  </strong>
                </span>
                <input
                  type="range"
                  min="0"
                  max="50"
                  step="1"
                  value={lift}
                  aria-label={
                    share
                      ? "Percentage points shifted online"
                      : "Relative conversion increase"
                  }
                  onChange={(e) => change({ lift: +e.target.value })}
                />
              </label>
              <div className="oppResult" aria-live="polite">
                {valid && (
                  <>
                    <strong>+{delta}</strong>
                    <span>
                      {share ? "bookings moved online" : units + " per month"}
                      <small>
                        {num(c)} → {num(possible)} {units}
                      </small>
                    </span>
                  </>
                )}
              </div>
              <small>
                {valid && c === 0 && !share
                  ? "A relative lift on zero stays at zero. Start by tracking your first conversion."
                  : valid && future === 100
                    ? "Limited to 100% of the starting group."
                    : share
                      ? "Same appointment count. Only the booking channel changes."
                      : "Illustrative relative change. No lift is guaranteed."}
              </small>

              {data?.scope && <small>{data.scope}</small>}
              {valid && possible > c && (
                <ValueEstimate metric={metric} extra={possible - c} />
              )}
              <div className="oppInfo">
                <h3>{title}</h3>
                <p>{idea}</p>
              </div>
              <button className="oppGo" onClick={() => toggle(false)}>
                <ArrowLeft size={17} /> Back to my request
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}

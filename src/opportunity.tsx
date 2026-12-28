import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Check,
  ChevronDown,
} from "lucide-react";
import { track, visitInfo } from "./traffic";
import {
  industries,
  trades,
  example,
  metrics,
  labels,
  evidence,
  playbook,
  type Metric,
} from "./benchmarks";
import "./opportunity.css";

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
  const initial =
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
  const [busy, send] = useState(false);
  const [error, warn] = useState("");
  const [confirmation, done] = useState("");
  const [contact, setContact] = useState({
    company: "",
    website: "",
    email: "",
  });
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
  const [title, idea, originalMeasure] = playbook(field, metric, method);
  const measure = calls
    ? "Track bookings from calls and the website together. Compare total attended visits and paid jobs before and after, so a switch from phone to web doesn’t count as growth."
    : originalMeasure;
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
  function advance(next: boolean) {
    if (next) {
      once("goal");
      once("design");
      once("review");
    }
    setPlan(next);
    warn("");
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    });
  }
  async function request(e: FormEvent) {
    e.preventDefault();
    if (busy || !valid) return;
    let website = contact.website.trim();
    if (website) {
      if (!/^https?:\/\//i.test(website)) website = "https://" + website;
      try {
        const u = new URL(website);
        if (!u.hostname.includes(".") || u.username || u.password)
          throw Error();
        website = u.origin + u.pathname;
      } catch {
        return warn(
          "Enter a public website like mybusiness.com or leave it blank.",
        );
      }
    }
    send(true);
    warn("");
    try {
      const notes = [
        field + " / " + labels[metric],
        metric === "booking" ? "Booking option shown · " + method : "",
        title,
        idea,
        measure,
        sample
          ? "Illustration only. No confirmed customer counts."
          : "Owner inputs and scenario for one month · " + summary,
        "Hypothesis only · " +
          changeText +
          " · modeled +" +
          delta +
          " " +
          units +
          ". Confirm capacity, scope and baseline.",
      ]
        .filter(Boolean)
        .join("\n");
      const resp = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: contact.email.trim(),
          name: "Website contact",
          company: contact.company.trim() || field,
          website,
          project: "Growth plan",
          style: labels[metric] + " / " + field,
          notes,
          budget: "Confirm scope first",
          timeline: "Flexible",
          fax: "",
          visit: visitInfo(),
        }),
      });
      const receipt = await resp.json();
      if (!resp.ok || !receipt.reference) throw Error();
      done(receipt.reference);
    } catch {
      warn(
        "No confirmation received. Please retry or email noah@madebybrim.com.",
      );
    } finally {
      send(false);
    }
  }
  if (confirmation)
    return (
      <section className="oppWrap oppThanks" role="status">
        <Check size={42} />
        <h1>Request received.</h1>
        <p>
          Noah will reply to {contact.email} about your {field.toLowerCase()}{" "}
          project.
        </p>
        <p>Reference {confirmation}</p>
        <a href="/">Back to Brim</a>
      </section>
    );
  return (
    <section className="oppWrap">
      <div className="oppTop">
        <h1 ref={heading} tabIndex={-1}>
          {plan ? "Here’s what to try first." : "What could you gain?"}
        </h1>
        {plan ? (
          <button disabled={busy} onClick={() => advance(false)}>
            <ArrowLeft size={17} /> Edit numbers
          </button>
        ) : (
          <label className="oppField">
            Industry
            <select
              aria-label="Industry"
              value={field}
              onChange={(e) => {
                const v = e.target.value;
                setField(v);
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
        )}
      </div>
      {plan ? (
        <div className="oppGrid">
          <div className="oppInfo">
            <span className="oppTag">
              {field} / {labels[metric]}
            </span>
            <h2>{title}</h2>
            <p>{idea}</p>
            <h3>How to test it</h3>
            <p>{measure}</p>
            <div className="oppRecap">
              {sample ? "Example" : "Your inputs"} · {summary}
              <br />
              Scenario · {changeText} · +{delta} {units}
            </div>
            {possible > c && (
              <ValueEstimate metric={metric} extra={possible - c} />
            )}
          </div>
          <form className="oppPanel oppForm" onSubmit={request}>
            <h2>Get a free proposal</h2>
            <p>
              Noah will review this idea and email you a scope and price. Custom
              features are quoted separately.
            </p>
            {(["email", "company", "website"] as const).map((k) => (
              <label key={k}>
                {k === "email"
                  ? "Your email"
                  : k === "company"
                    ? "Business name · optional"
                    : "Website · optional"}
                <input
                  name={k}
                  type={k === "email" ? "email" : "text"}
                  required={k === "email"}
                  disabled={busy}
                  autoComplete={
                    k === "company"
                      ? "organization"
                      : k === "website"
                        ? "url"
                        : "email"
                  }
                  maxLength={k === "website" ? 350 : k === "email" ? 254 : 100}
                  value={contact[k]}
                  onChange={(e) =>
                    setContact({ ...contact, [k]: e.target.value })
                  }
                />
              </label>
            ))}
            <small>
              Shares your contact details, selected plan and scenario
              {!sample ? " including both counts" : ""} with Brim.{" "}
              <a href="/privacy/" target="_blank" rel="noreferrer">
                Privacy
              </a>
            </small>
            {error && <p role="alert">{error}</p>}
            <button className="oppGo" disabled={busy}>
              {busy ? "Sending…" : "Request my proposal"}
              <ArrowRight size={18} />
            </button>
          </form>
        </div>
      ) : (
        <>
          <div className="oppGrid">
            <div className="oppInfo">
              {scenarios.length > 1 && (
                <div
                  className="oppChoices"
                  role="group"
                  aria-label="Compare a metric"
                >
                  {scenarios.map((m) => (
                    <button
                      key={m}
                      aria-pressed={metric === m}
                      onClick={() => {
                        setMetric(m);
                        once("goal");
                      }}
                    >
                      {labels[m]}
                    </button>
                  ))}
                </div>
              )}
              {data ? (
                <div key={field + metric} className="oppStory">
                  <span className="oppStat">{data.value}</span>
                  <h2>{data.copy}</h2>
                  <p>{data.scope}</p>
                  <a target="_blank" rel="noreferrer" href={data.url}>
                    {data.source} <ArrowUpRight size={15} />
                  </a>
                </div>
              ) : (
                <div className="oppStory">
                  <h2>How many inquiries turn into visits?</h2>
                  <p>
                    Use one month of inquiries and the visits they led to. We
                    don’t have a matching industry rate for this step.
                  </p>
                </div>
              )}
              {metric === "booking" && (
                <div className="oppIdea">
                  <span>Change to test</span>
                  {title}
                </div>
              )}
              {metric === "booking" && trades[field] && (
                <button
                  className="oppCross"
                  onClick={() => {
                    setMetric("ads");
                    once("goal");
                  }}
                >
                  Compare {field.toLowerCase()} ads ·{" "}
                  {trades[field][0].toFixed(2)}% <ArrowRight size={15} />
                </button>
              )}
            </div>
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
              <button
                disabled={!valid}
                className="oppGo"
                onClick={() => advance(true)}
              >
                See what to change <ArrowRight size={18} />
              </button>
            </div>
          </div>
          <div className="oppBottom">
            Adjust the examples above. No email required.{" "}
            <a href="/start/?live=1">Open the design editor ↗</a>
          </div>
        </>
      )}
    </section>
  );
}

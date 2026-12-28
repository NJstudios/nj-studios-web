import { Compare } from "./legal";
import { useState } from "react";
import {
  ChartNoAxesCombined,
  Check,
  Plus,
  Minus,
  Users,
  Receipt,
  ListChecks,
} from "lucide-react";
export const options = [
  {
    name: "Single website fix",
    short: "One fix",
    price: "$19.99",
    period: "once",
    cost: 19.99,
    details:
      "Make a phone number tappable or simplify a quote form. One small change, one revision and testing on phone and desktop. We confirm compatibility first.",
    terms: "One payment. Keep your current hosting.",
  },
  {
    name: "Launch website",
    short: "Launch",
    price: "$49.99",
    period: "/ month",
    cost: 49.99,
    details:
      "Give visitors a way to ask for a quote. Up to three pages, an inquiry form, hosting, one revision round and 30 minutes of monthly edits. Custom tools cost extra.",
    terms:
      "No setup fee. Pay monthly from launch. Cancel before renewal and keep a static copy.",
  },
  {
    name: "Website Plus",
    short: "Plus",
    price: "$495",
    period: "+ $125 / month",
    cost: 620,
    details:
      "Up to eight pages, a booking embed, hosting and one hour of edits a month. Two revision rounds.",
    terms:
      "$495 upfront. $125 monthly from launch, month to month. $1,995 over a full year.",
  },
  {
    name: "Online store",
    short: "Store",
    price: "From $900",
    period: "+ $125 / month",
    cost: 1025,
    details:
      "A product catalog and hosted checkout. We confirm products, shipping and payment provider before quoting.",
    terms:
      "Setup upfront. Monthly service from launch. Payment provider fees are separate.",
  },
  {
    name: "Custom software",
    short: "Software",
    price: "From $750",
    period: "custom build",
    cost: 750,
    details:
      "Build a custom estimator, scheduling tool, CRM or reporting dashboard. We agree on the customer task, integrations and how to measure results before work starts.",
    terms: "Project and support quoted separately after a walkthrough.",
  },
];
const money = (n: number) =>
  "$" +
  n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
export function Offers() {
  const [i, pick] = useState(1),
    [payback, showMath] = useState(false),
    [domain, setDomain] = useState(false),
    [profit, set] = useState("500"),
    [jobs, count] = useState(1);
  const o = options[i],
    per = Math.max(0, Number(profit)),
    gain = Math.round(per * jobs * 100) / 100,
    cost = o.cost + (domain && i > 0 && i < 4 ? 11.81 : 0),
    net = Math.round((gain - cost) * 100) / 100,
    max = Math.max(gain, cost),
    valid = per > 0 && per <= 1000000;
  return (
    <div className="bodyB offerB">
      <div className="routeB">
        <div>
          <h1>What we offer</h1>
          <p className="dimB"><a href="/preview/" style={{textDecoration:"underline"}}>Try a tool with your services ↗</a></p>
          <div className="choicesB">
            {options.map((x, j) => (
              <button
                key={x.name}
                aria-pressed={j === i}
                onClick={() => {
                  pick(j);
                  showMath(j !== 1);
                  set(j === 3 ? "25" : "500");
                  count(1);
                }}
              >
                {x.short}
              </button>
            ))}
          </div>
          <h2>
            {o.price} <span>{o.period}</span>
          </h2>
          <p>{o.details}</p>
          <p className="dimB">{o.terms}</p>
          {i > 0 && i < 4 && (
            <div className="domainB">
              <label>
                <input
                  type="checkbox"
                  checked={domain}
                  onChange={(e) => setDomain(e.target.checked)}
                />
                I need a .com <b>+$11.81/year</b>
              </label>
              <small>
                {domain ? (
                  <>
                    {i === 1
                      ? "First month + domain"
                      : i === 2
                        ? "Setup + first month + domain"
                        : "Setup + first month + domain from"}{" "}
                    <b>{money(cost)}</b> ·{" "}
                  </>
                ) : null}
                You own it and pay the{" "}
                <a
                  href="https://porkbun.com/products/domains"
                  target="_blank"
                  rel="noreferrer"
                >
                  registrar
                </a>
                . Example renewal $11.81. Prices vary.
              </small>
            </div>
          )}
          <a
            className="primeB"
            href={
              "/start/?package=" +
              encodeURIComponent(o.name) +
              (domain && i > 0 && i < 4 ? "&domain=yes" : "")
            }
          >
            Start a project
          </a>
        </div>
        <div className="mathB">
          {i === 1 && (
            <div className="switchB">
              {["Compare prices", "Break-even"].map((text, j) => (
                <button
                  key={text}
                  aria-pressed={payback === !!j}
                  onClick={() => showMath(!!j)}
                >
                  {text}
                </button>
              ))}
            </div>
          )}
          {!payback && i === 1 ? (
            <>
              <h2>How Launch compares</h2>
              {["Brim Launch", "3 Atlanta-area plans, on average"].map(
                (label, j) => (
                  <div className={"meterB row" + j} key={j}>
                    <span>
                      {label}
                      <b>{j ? "$126" : "$49.99"}/mo</b>
                    </span>
                    <div>
                      <i style={{ width: j ? "100%" : "39.67%" }} />
                    </div>
                  </div>
                ),
              )}
              <strong>$76.01 less per month</strong>
              <small>
                $0 setup for all four plans. Pages, terms and support vary.
                Taxes, domains and add-ons excluded.
              </small>
              <Compare />
            </>
          ) : (
            <>
              <h2>
                {i === 3
                  ? "How many orders cover it?"
                  : "Could one customer cover it?"}
              </h2>
              <label>
                What’s left per {i === 3 ? "order" : "job"} after direct costs?
                <div className="cashB">
                  $
                  <input
                    type="number"
                    min="1"
                    max="1000000"
                    value={profit}
                    onChange={(e) => set(e.target.value)}
                  />
                </div>
              </label>
              <div className="changeB">
                {i === 3 ? "Extra orders" : "Extra customers"}
                <div>
                  <button
                    aria-label="One fewer customer"
                    disabled={jobs <= 1}
                    onClick={() => count(jobs - 1)}
                  >
                    <Minus size={17} />
                  </button>
                  {jobs}
                  <button
                    aria-label="One more customer"
                    disabled={jobs >= 999}
                    onClick={() => count(jobs + 1)}
                  >
                    <Plus size={17} />
                  </button>
                </div>
              </div>
              {valid ? (
                <div aria-live="polite">
                  {[
                    [
                      [
                        "One-time fee",
                        "First month",
                        "Setup + first month",
                        "Starting cost + month one",
                        "Starting price",
                      ][i] + (cost > o.cost ? " + domain" : ""),
                      cost,
                    ],
                    ["Extra contribution", gain],
                  ].map(([title, value], j) => (
                    <div className="meterB" key={j}>
                      <span>
                        {title}
                        <b>{money(+value)}</b>
                      </span>
                      <div>
                        <i style={{ width: (+value / max) * 100 + "%" }} />
                      </div>
                    </div>
                  ))}
                  <strong>
                    {net >= 0 ? (
                      <>
                        <Check size={21} />
                        {money(net)} left after the{" "}
                        {i > 1 ? "cost shown" : "fee"}
                      </>
                    ) : (
                      money(-net) +
                      " to go · " +
                      Math.ceil(cost / per) +
                      (i === 3
                        ? " orders to break even"
                        : " customers to break even")
                    )}
                  </strong>
                </div>
              ) : (
                <p>Enter an amount between $1 and $1,000,000.</p>
              )}
              <small>
                Illustration only. Actual bookings vary. Excludes tax and
                extras.
              </small>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
const views = [
  ["Sales", "New leads", "12", "18", "17", "25", "24", "32", "41"],
  ["Projects", "Jobs completed", "4", "6", "9", "8", "12", "15", "18"],
  [
    "Revenue",
    "Monthly sales",
    "1950",
    "3100",
    "2950",
    "5200",
    "5900",
    "6300",
    "8400",
  ],
];
export function Growth() {
  const [i, set] = useState(0),
    [name, unit, ...values] = views[i],
    amounts = values.map(Number),
    labels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"],
    fmt = (v: number) => (i === 2 ? money(v) : String(v));
  const points = amounts.map((v, j) => [
    14 + j * 77,
    165 - (v / Math.max(...amounts)) * 144,
  ]);
  const path = points
    .map(([x, y], j) => (j ? "L" + x + " " + y : "M" + x + " " + y))
    .join(" ");
  return (
    <div className="bodyB growthB">
      <div className="routeB">
        <div>
          <strong className="eyebrowB">
            <ChartNoAxesCombined />
            Growth CRM
          </strong>
          <h1>
            A better way
            <br />
            to business.
          </h1>
          <p>
            Follow every lead from the first conversation to the final invoice.
          </p>
          <div className="duoB">
            <a className="primeB" href="/studio/">
              Try Growth
            </a>
            <a className="glassB" href="/start/?package=Custom%20software">
              Build yours
            </a>
          </div>
        </div>
        <div className="mathB">
          <div className="choicesB">
            {views.map(([v], j) => {
              const Icon = [Users, ListChecks, Receipt][j];
              return (
                <button key={v} aria-pressed={j === i} onClick={() => set(j)}>
                  <Icon size={17} />
                  {v}
                </button>
              );
            })}
          </div>
          <div key={name} className="chartB">
            <span>{unit} · July</span>
            <h2>{fmt(amounts[6])}</h2>
            <svg
              viewBox="0 0 490 208"
              role="img"
              aria-label={
                unit +
                " example. " +
                amounts.map((x, k) => labels[k] + " " + fmt(x)).join(", ")
              }
            >
              <defs>
                <linearGradient id="fillB" x2="0" y2="1">
                  <stop stopColor="#bfabff" stopOpacity=".45" />
                  <stop offset="1" stopColor="#bfabff" stopOpacity="0" />
                </linearGradient>
              </defs>
              {[30, 75, 120, 165].map((y) => (
                <path
                  key={y}
                  d={"M14 " + y + "h462"}
                  stroke="#ffffff1a"
                  strokeDasharray="4 5"
                />
              ))}
              <path d={path + " L476 170 L14 170 Z"} fill="url(#fillB)" />
              <path
                className="drawB"
                d={path}
                pathLength={1}
                stroke="#c8bbff"
                fill="none"
                strokeWidth="4"
                strokeLinejoin="round"
              />
              {points.map(([x, y], j) => (
                <g key={x}>
                  <circle cx={x} cy={y} r="5" fill="#e6deff">
                    <title>{fmt(amounts[j])}</title>
                  </circle>
                  <text
                    x={x}
                    y="197"
                    fill="#dddde9"
                    fontSize="16"
                    textAnchor="middle"
                  >
                    {labels[j]}
                  </text>
                </g>
              ))}
            </svg>
            <small>
              Sample data · Select Try Growth to explore the dashboard.
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}

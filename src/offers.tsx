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
    price: "$99",
    period: "once",
    cost: 99,
    details:
      "One change to your existing site, one revision and a phone and desktop check. We confirm compatibility first.",
    terms: "One payment. Keep your current hosting.",
  },
  {
    name: "Launch website",
    short: "Launch",
    price: "$79",
    period: "/ month",
    cost: 474,
    details:
      "Up to three pages, an inquiry form, hosting and 30 minutes of edits a month. One revision round.",
    terms:
      "$79 at kickoff covers month one. Five more payments after launch. $474 total. Continue only by opting in. Static export available after six paid months.",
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
    short: "Growth",
    price: "From $750",
    period: "custom build",
    cost: 750,
    details:
      "A CRM built around your clients, pipeline and reporting. Try the Growth demo to choose the views you need.",
    terms: "Project and support quoted separately after a walkthrough.",
  },
];
const money = (n: number) =>
  "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 });
export function Offers() {
  const [i, pick] = useState(1),
    [profit, set] = useState("500"),
    [jobs, count] = useState(1);
  const o = options[i],
    per = Math.max(0, Number(profit)),
    gain = per * jobs,
    net = gain - o.cost,
    max = Math.max(gain, o.cost),
    valid = per > 0 && per <= 1000000;
  return (
    <div className="bodyB">
      <h1>What we offer</h1>
      <div className="routeB">
        <div>
          <div className="choicesB">
            {options.map((x, j) => (
              <button
                key={x.name}
                aria-pressed={j === i}
                onClick={() => pick(j)}
              >
                {x.short}
              </button>
            ))}
          </div>
          <h2>
            {o.price} <span>{o.period}</span>
          </h2>
          <p>{o.details}</p>
          <p className="dimB">{o.terms} Domains and paid tools are extra.</p>
          <a
            className="primeB"
            href={"/start/?package=" + encodeURIComponent(o.name)}
          >
            Start a project
          </a>
        </div>
        <div className="mathB">
          <h2>Could one customer cover it?</h2>
          <label>
            What’s left per job after direct costs?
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
            Extra customers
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
                    "Full six months",
                    "Setup + first month",
                    "Starting cost + month one",
                    "Starting price",
                  ][i],
                  o.cost,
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
                    {money(net)} left after the {i > 1 ? "cost shown" : "fee"}
                  </>
                ) : (
                  money(-net) +
                  " to go · " +
                  Math.ceil(o.cost / per) +
                  " customers to break even"
                )}
              </strong>
            </div>
          ) : (
            <p>Enter an amount between $1 and $1,000,000.</p>
          )}
          <small>
            Illustration only. Actual bookings vary. Excludes tax and extras.
          </small>
        </div>
      </div>
      <Compare />
      <a className="growLinkB" href="/growth/">
        <ChartNoAxesCombined /> Growth CRM <span>A better way to business</span>
        <b>Explore Growth</b>
      </a>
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
            <small>Sample data · Explore the working dashboard below.</small>
          </div>
        </div>
      </div>
      <div className="dashB">
        <iframe
          title="Growth interactive CRM with fictional records"
          src="/studio/"
          loading="lazy"
        />
      </div>
    </div>
  );
}

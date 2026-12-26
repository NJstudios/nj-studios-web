import { useState } from "react";
import { Layers, Monitor, Smartphone } from "lucide-react";
const frames = [
  [
    "Overview",
    "See the month at a glance.",
    "Compare cash collected, earned revenue and the cost of doing business.",
    "/studio/",
  ],
  [
    "Field operations",
    "Keep estimates moving.",
    "Try the contractor view to track inquiries, estimates, upcoming work and customer follow-ups.",
    "/studio/#contractor",
  ],
  [
    "Finance",
    "Tidy the books.",
    "Import a sample CSV, categorize income and costs, and review reconciliation. Use fictional data only.",
    "/studio/#finance",
  ],
];
export function Feature() {
  return (
    <section className="feature">
      <div>
        <small>Interactive software demo</small>
        <h2>
          <Layers /> StudioOS
        </h2>
        <p>
          From a first conversation to a paid invoice. Explore the software I
          built to run NJ Studios.
        </p>
        <a className="btn" href="/studioos">
          Explore StudioOS
        </a>
      </div>
      <a href="/studioos">
        <img
          src="/desktop.png"
          loading="lazy"
          alt="StudioOS demo dashboard, synthetic data"
        />
      </a>
    </section>
  );
}
export function Studio() {
  const [i, set] = useState(0),
    [mobile, size] = useState(false),
    [live, play] = useState(false);
  return (
    <div className="case">
      <small>StudioOS · Interactive case study</small>
      <h1>
        The software we built
        <br />
        to run our own <em>business.</em>
      </h1>
      <p>
        Keep customers, sales, projects and recurring revenue together. Explore
        a working studio with fictional records and simulated payments.
      </p>
      <a className="btn blue" href="/studio/">
        Launch Interactive Demo
      </a>
      <section className="viewer">
        <div className="filters">
          {frames.map(([t], j) => (
            <button
              key={t}
              aria-pressed={j === i}
              onClick={() => {
                play(true);
                set(j);
              }}
            >
              {t}
            </button>
          ))}
          <button aria-label="Toggle device" onClick={() => size(!mobile)}>
            {mobile ? <Monitor /> : <Smartphone />}
          </button>
        </div>
        {live ? (
          <iframe
            className={mobile ? "mobile" : ""}
            key={i}
            title="Interactive StudioOS preview"
            src={frames[i][3]}
          />
        ) : (
          <button onClick={() => play(true)}>
            <img
              src={mobile ? "/mobile.png" : "/desktop.png"}
              alt="Activate the live StudioOS dashboard"
            />
          </button>
        )}
        <h3>{frames[i][1]}</h3>
        <p>{frames[i][2]}</p>
        <a href={frames[i][3]} className="btn">
          Open {frames[i][0]}
        </a>
      </section>
      <section className="split">
        <h2>
          One client.
          <br />
          One record.
        </h2>
        <div>
          <p>
            Before StudioOS, a typical sale meant copying a name from a lead
            sheet into a project plan, task list and billing tracker.
          </p>
          <p>
            In the demo, move a deal to Won. Open the resulting client and
            project, complete the first onboarding task and record a sample
            payment. Follow the numbers back to the dashboard.
          </p>
          <a href="/start?package=Custom%20software" className="btn blue">
            Discuss a custom tool
          </a>
        </div>
      </section>
    </div>
  );
}

import {track,visitInfo} from './traffic'
import {CustomerTool,defaultsFor,suggest,tools,type Kind} from './customerTool'
import { DesignAssistant } from "./DesignAssistant";
import { columns, rows, feedback } from "./feedback";
import { compose, DraftFrame, Tuner, type Edits, type Findings } from "./tune";
import { useState, useRef, useEffect } from "react";
import { Check, ChevronLeft, ExternalLink, ChevronDown } from "lucide-react";
import { sites, findSite } from "./catalog";
import { options } from "./offers";
import { Dialog } from "./concept";
const goals = [
  "Get more quote requests",
  "Take bookings",
  "Sell online",
  "Improve one thing",
  "Turn portfolio views into inquiries",
  "Build software or data tools",
];
const styles: Record<string, string> = {
  shop: "Online store",
  detail: "Vehicle booking",
  barber: "Appointments",
  garden: "Local services",
  build: "Contractor",
  photo: "Portfolio",
  journal: "Blog",
  cafe: "Food & pickup",
};
const normalize = (s: string) => {
  if (!s.trim()) return "";
  try {
    const u = new URL(
      /^https?:\/\//i.test(s.trim()) ? s.trim() : "https://" + s.trim(),
    );
    if (
      u.username ||
      u.password ||
      u.port ||
      !/^([a-z0-9-]+\.)+[a-z]{2,24}$/.test(u.hostname)
    )
      throw Error();
    return "https://" + u.hostname + "/";
  } catch {
    return null;
  }
};
type Scan = {
  insights?: Findings;
  url: string;
  title: string;
  category: string;
  embeddable: boolean;
};
function Miniature({ children }: { children: React.ReactNode }) {
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = container.current!;
    const resize = () =>
      el.style.setProperty("--ratio", String(el.clientWidth / 1280));
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    return () => ro.disconnect();
  }, []);
  return (
    <div className="frameB" ref={container}>
      <div className="desktopCanvas">{children}</div>
    </div>
  );
}
export function Journey({ params }: { params: URLSearchParams }) {
  // Keep the static form inert until React can capture the first keystroke.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  const live = params.get("live") === "1";
  const [toolTab,setToolTab]=useState(true)
  const [override,pickTool]=useState<Kind>()
  const [services,setServices]=useState<string | undefined>()
  const [rate,setRate]=useState("18"), [minutes,setMinutes]=useState("45")
  const [problem,setProblem]=useState("")
  const needsDomain = params.get("domain") === "yes";
  const preferred = options.findIndex((o) => o.name === params.get("package")),
    preset = findSite(params.get("style") || "")?.key;
  const [placing, place] = useState<boolean>(),
    [placed, setPlaced] = useState(false);
  const [edits, edit] = useState<Edits>({}),
    [ignoreHints, ignore] = useState(false);
  const [step, go] = useState(0),
    [reference, setReference] = useState(""),
    [email, e] = useState(""),
    [company, c] = useState(""),
    [website, w] = useState(""),
    [goal, g] = useState(
      preferred === 4 ? 5 : preferred === 3 ? 2 : preferred === 0 ? 3 : -1,
    ),
    [style, s] = useState(preset || ""),
    [plan, p] = useState(preferred),
    [time, t] = useState("Flexible"),
    [notes, note] = useState(""),
    [msg, tell] = useState(""),
    [busy, b] = useState(false),
    [scan, save] = useState<Scan>(),
    [state, set] = useState(""),
    [view, show] = useState(false),
    [shot, upload] = useState(""),
    [expanded, expand] = useState(false);
  const focus = useRef<HTMLHeadingElement>(null),
    manual = useRef(!!preset),
    last = useRef("");
  useEffect(() => {
    if(step<4)track(['open','goal','design','review'][step]);
    if (step) focus.current?.focus({ preventScroll: true });
    if (step) window.scrollTo(0, 0);
  }, [step]);
  useEffect(
    () => () => {
      if (shot) URL.revokeObjectURL(shot);
    },
    [shot],
  );
  const url = normalize(website);
  useEffect(() => {
    if (!step || !url || step > 2 || last.current === url) return;
    const ctrl = new AbortController(),
      timer = setTimeout(() => ctrl.abort(), 5500);
    set("Reading the public homepage…");
    fetch("/api/preview", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ website: url }),
    })
      .then(async (r) => {
        if (!r.ok) throw Error();
        const result: Scan = await r.json();
        if (ctrl.signal.aborted) return;
        last.current = url;
        save(result);
        if (result.category && !manual.current) s(result.category);
        set(
          result.category
            ? "Suggested from your homepage. Change it anytime."
            : "Choose the closest match.",
        );
      })
      .catch(() => {
        if (!ctrl.signal.aborted || ctrl.signal.reason?.name === "AbortError")
          set("We couldn’t read this page. Pick a style or add a screenshot.");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      ctrl.abort("left");
    };
  }, [step > 0 && step <= 2, url]);
  const food =
    /\b(caf[eé]|coffee|bakery|cater(?:er|ing)?|kitchen|diner|bistro|restaurant|pastry|pizz(?:a|eria)|grill|taco|barbecue)\b/i.test(
      company,
    );
  const hint = food
    ? "cafe"
    : /garden|landscap|yard|lawn|horticulture|tree service|mowing/i.test(
          company,
        )
      ? "garden"
      : /barber|salon/i.test(company)
        ? "barber"
        : /auto|detail|car wash/i.test(company)
          ? "detail"
          : /photo|portrait/i.test(company)
            ? "photo"
            : "";
  const byGoal =
    goal === 2
      ? style === "cafe" || food
        ? "cafe"
        : "shop"
      : goal === 1
        ? style === "detail" || hint === "detail"
          ? "detail"
          : "barber"
        : goal === 4
          ? style === "journal"
            ? "journal"
            : "photo"
          : goal === 0 && !["build", "garden", "detail"].includes(style)
            ? hint === "garden" || hint === "detail"
              ? hint
              : "build"
            : "";
  const formStyle =
    (manual.current && style) ||
    (scan?.insights?.services.length && scan.category) ||
    (goal === 1 && ["garden", "build", "photo", "cafe"].includes(style)
      ? style
      : "") ||
    byGoal ||
    style ||
    hint ||
    (goal === -1 ? "photo" : "build");
  const site = findSite(formStyle)!,
    o = options[plan] || options[1];
  const source =
    scan?.insights && (!scan.category || scan.category === site.key)
      ? scan.insights
      : undefined;
  const brand =
    company.trim() ||
    scan?.insights?.brand ||
    (url ? new URL(url).hostname : site.name);
  const { data, brief, changes, point } = compose(
    site,
    brand,
    goal,
    source,
    ignoreHints ? "" : notes,
    edits,
  );
  const stage = useRef<HTMLDivElement>(null);
  const kind=override||suggest(goal,problem)
  const tool=tools[kind]
  const demo=step===2&&toolTab&&!view
  const serviceDefaults=data.topics||defaultsFor(site.key,data.preview).join("|")
  const servicesList=[...new Set((services??serviceDefaults).split(/[,|]/).map(v=>v.trim().slice(0,48)).filter(Boolean))].slice(0,4)
  const unit=Number(rate)
  const invalidRate=kind==="budget"&&(!Number.isFinite(unit)||unit<0.01||unit>100000||Math.abs(unit*100-Math.round(unit*100))>0.00001)
  const picking = step === 2 && !toolTab && !view && (placing ?? point);
  function changeNotes(value: string) {
    const oldText = ignoreHints ? "" : notes;
    const before = compose(site, brand, goal, source, oldText, {}),
      after = compose(site, brand, goal, source, value, {});
    const prev = feedback(oldText, !!source?.number).patch,
      patch = feedback(value, !!source?.number).patch;
    // A new instruction for one field releases only that field's manual override.
    const next = { ...edits };
    for (const key of Object.keys(next) as (keyof Edits)[]) {
      if (
        (patch[key] !== undefined && patch[key] !== prev[key]) ||
        (key in after.data &&
          Reflect.get(after.data, key) !== Reflect.get(before.data, key))
      )
        delete next[key];
    }
    if (
      after.point !== before.point ||
      patch.position !== prev.position ||
      patch.buttons === "hidden"
    ) {
      place(undefined);
      setPlaced(false);
    }
    edit(next);
    note(value);
    ignore(false);
    show(false);
    setPlaced(false);
  }
  const next = (j: number) => {
    tell("");
    go(j);
  };
  const send = async (ev: React.FormEvent<HTMLFormElement>) => {
    const shortcut =
      step === 0 &&
      (ev.nativeEvent as SubmitEvent).submitter?.getAttribute("value") ===
        "quick";
    ev.preventDefault();
    if (step === 0 && !shortcut) {
      if (
        (!company.trim() && !url) ||
        (!live && !/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
      )
        return tell(
          live
            ? "Add a website or business name."
            : "Add your email and a business name or website.",
        );
      if (url === null)
        return tell("Use a public website like example.com or leave it blank.");

      return next(1);
    }
    if (shortcut) {
      if (!/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
        return tell("Add an email for your preview.");
      if (url === null)
        return tell("Check the website address or leave it blank.");
    }
    if (step < 3 && !shortcut) return;
    if (!/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim()))
      return tell("Enter your email to request a proposal.");
    if (busy) return;
    b(true);
    tell("");
    try {
      const r = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Website contact",
          visit:visitInfo(),
          company: shortcut
            ? company.trim() ||
              (url ? new URL(url).hostname : "Business to confirm")
            : data.preview,
          email: email.trim(),
          website: url || "",
          project: shortcut ? "Preview request" : o.name,
          style: shortcut
            ? "Choose for me"
            : site.name + " / " + styles[site.key],
          budget: shortcut ? "Confirm scope first" : o.price + " " + o.period,
          timeline: time,
          notes: shortcut
            ? "Quick request. Confirm the scope and preview deadline before starting."
            : "Goal: " +
              goals[goal] +
              ". Customer tool: "+tool.title+" · "+servicesList.join(", ")+
              (kind==="budget"?" · Example unit price $"+rate:kind==="book"?" · Example duration "+minutes+" min":"")+
              ". Measure: "+tool.metric+". "+problem.trim()+
              ". " +
              (needsDomain && plan > 0 && plan < 4
                ? "Needs a .com domain. "
                : "") +
              notes.trim() +
              "\nDesign: " +
              brief.slice(0,Math.max(100,1330-notes.trim().length-problem.trim().length-servicesList.join(", ").length)),
          fax: String(new FormData(ev.currentTarget).get("fax") || ""),
        }),
      });
      if (r.status === 201) {
        const receipt = await r.json().catch(() => null);
        setReference(receipt?.reference || "");
        next(4);
        window.dispatchEvent(new Event("brim:inquiry-saved"));
      } else {
        track("error");
        tell(
          r.status === 429
            ? "Please wait before trying again."
            : "Couldn’t save this request. Check the fields or email Noah.",
        );
      }
    } catch {
      track("error");
      tell(
        "No confirmation received. Please check with Noah before resending.",
      );
    } finally {
      b(false);
    }
  };
  if (step === 4)
    return (
      <div className="bodyB thanksB" role="status">
        <Check size={42} />
        <h1>Request received.</h1>
        {reference && <strong>Reference {reference}</strong>}
        <p>
          Noah will reply personally to {email} with scope and timing. This is
          your confirmation. No automated email or payment today.
        </p>
        <a className="glassB" href="/">
          Back to Brim
        </a>
      </div>
    );
  return (
    <div className="bodyB projectB">
      <div className="journeyB">
        <form
          onSubmit={send}
          onKeyDown={(ev) => {
            if (
              ev.key === "Enter" &&
              step === 3 &&
              ev.target instanceof HTMLInputElement
            )
              ev.preventDefault();
          }}
        >
          {step > 0 && (
            <>
              <div className="progressB">
                <button
                  type="button"
                  disabled={!step}
                  onClick={() => next(step - 1)}
                >
                  <ChevronLeft size={17} /> Back
                </button>
                <span>
                  {step === 0 ? "Free preview" : "Step " + (step + 1) + " of 4"}
                </span>
              </div>
              <div className="trackB">
                <i style={{ width: 25 * (step + 1) + "%" }} />
              </div>
            </>
          )}
          <div key={step} className="sceneB">
            <h1 ref={focus} tabIndex={-1}>
              {
                [
                  live ? "Try a tool for your business." : "Where do you lose customers?",
                  "What would help you grow?",
                  demo ? "Try it as a customer." : "Shape your website.",
                  "Plan your project.",
                ][step]
              }
            </h1>
            {step === 0 && (
              <>
                {!live && (
                  <label>
                    Your email
                    <input
                      type="email"
                      disabled={!ready}
                      name="email"
                      autoComplete="email"
                      maxLength={254}
                      value={email}
                      onChange={(ev) => e(ev.target.value)}
                      required
                    />
                  </label>
                )}
                <label>
                  Business <span>Optional</span>
                  <input
                    disabled={!ready}
                    name="company"
                    autoComplete="organization"
                    maxLength={100}
                    value={company}
                    onChange={(ev) => c(ev.target.value)}
                  />
                </label>
                <label>
                  Current website <span>Optional</span>
                  <input
                    disabled={!ready}
                    name="website"
                    inputMode="url"
                    placeholder="example.com"
                    maxLength={400}
                    value={website}
                    onChange={(ev) => {
                      w(ev.target.value);
                      setServices(undefined);
                      place(undefined);
                      setPlaced(false);
                      edit({});
                      ignore(false);
                      last.current = "";
                      save(undefined);
                      show(false);
                      upload("");
                      set("");
                      if (!preset) {
                        manual.current = false;
                        s("");
                      }
                    }}
                  />
                </label>
                {live ? (
                  <>
                    <small>
                      Add a site you manage or just a business name. Test an estimate, booking or order before sharing your email.
                    </small>
                    <button type="submit" className="primeB" disabled={!ready}>
                      Build my preview
                    </button>
                    <a href="/start/" className="emailB">
                      Prefer to leave your email for Noah?
                    </a>
                  </>
                ) : (
                  <>
                    <small>
                      Only email is required. Add a site you manage for a
                      tailored draft. Eligible Launch previews take 48 hours
                      from scope confirmation.
                    </small>
                    <label style={{ display: "none" }}>
                      Leave empty
                      <input name="fax" autoComplete="off" tabIndex={-1} />
                    </label>
                    <button
                      className="primeB"
                      type="submit"
                      value="quick"
                      formNoValidate
                      disabled={!ready || busy}
                    >
                      {busy ? "Sending…" : "Request a free preview"}
                    </button>
                    <button
                      type="submit"
                      className="glassB"
                      disabled={!ready || busy}
                    >
                      Customize my preview instead
                    </button>
                  </>
                )}
              </>
            )}
            {step === 1 && (
              <div className="goalsB">
                {goals.map((label, i) => (
                  <button
                    key={label}
                    aria-pressed={goal === i}
                    type="button"
                    onClick={() => {
                      setToolTab(true);show(false);pickTool(undefined);
                      if(i!==goal)setServices(undefined)
                      g(i);
                      p(
                        i === 5
                          ? 4
                          : i === 3
                            ? 0
                            : i === 2
                              ? 3
                              : preferred === 2 || i === 1
                                ? 2
                                : 1,
                      );
                      if (!preset && goal !== i) {
                        manual.current = false;
                        s(scan?.category || "");
                      }
                      next(2);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {step===2 && toolTab && <>
              <label>Customer tool
                <select aria-label="Customer tool" value={kind} onChange={ev=>{pickTool(ev.target.value as Kind);show(false)}}>
                  {Object.entries(tools).map(([key,x])=><option key={key} value={key}>{x.title}</option>)}
                </select>
              </label>
              <p className="benefitB">{tool.benefit}</p>
              <label>Your services <span>Separate with commas · up to four</span>
                <input maxLength={192} value={services??serviceDefaults.split("|").slice(0,4).join(", ")} onChange={ev=>setServices(ev.target.value)}/>
              </label>
              {kind==="budget"&&<label>Sample price per item ($)<input type="number" min=".01" step=".01" max="100000" value={rate} onChange={ev=>setRate(ev.target.value)}/></label>}
              {kind==="book"&&<label>Minutes per person<select value={minutes} onChange={ev=>setMinutes(ev.target.value)}>{[15,30,45,60,90,120].map(x=><option key={x}>{x}</option>)}</select></label>}
              <label>What gets in the way of a sale? <span>Optional</span>
                <input placeholder="We miss calls after closing" maxLength={300} value={problem} onChange={ev=>setProblem(ev.target.value)}/>
              </label>
              <small>Track progress with {tool.metric.toLowerCase()}. Custom tools are quoted separately.</small>
              
            </>}
            {step === 2 && !toolTab && (
              <>
                <label>
                  Style direction
                  <div className="selectB">
                    <select
                      value={formStyle}
                      onChange={(ev) => {
                        manual.current = true;
                        s(ev.target.value);
                        edit({});
                        show(false);
                      }}
                    >
                      {sites.map((site) => (
                        <option key={site.key} value={site.key}>
                          {styles[site.key]} · {site.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </div>
                </label>
                <div>
                  Timing
                  <div className="choicesB">
                    {["Soon", "This month", "Flexible"].map((label) => (
                      <button
                        type="button"
                        aria-pressed={time === label}
                        key={label}
                        onClick={() => t(label)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <label>
                  What would you change? <span>Updates as you type</span>
                  <textarea
                    rows={2}
                    placeholder={
                      source?.services[1]
                        ? "Try “Lead with " +
                          source.services[1] +
                          ", bold, more calls”"
                        : "Try “More bookings, blue, editorial”"
                    }
                    value={notes}
                    maxLength={1000}
                    onChange={(ev) => {
                      changeNotes(ev.target.value);
                    }}
                  />
                </label>
                <DesignAssistant
                  text={ignoreHints ? "" : notes}
                  kind={site.key}
                  data={data}
                  edits={edits}
                  apply={(result) => {
                      track('edit');
                    edit(result);
                    show(false);
                    place(false);
                    setPlaced(false);
                  }}
                />
                <div className="liveHelpB" role="status">
                  {picking ? (
                    <button
                      type="button"
                      className="jumpB"
                      onClick={() => {
                        stage.current?.scrollIntoView({ block: "center" });
                        stage.current
                          ?.querySelector("button")
                          ?.focus({ preventScroll: true });
                      }}
                    >
                      Choose a spot on the preview
                    </button>
                  ) : placed ? (
                    "Placed · " + data.position
                  ) : notes.trim() && !ignoreHints ? (
                    changes.length ? (
                      "Preview · " + changes.join(" · ")
                    ) : (
                      "Saved as a note for Noah."
                    )
                  ) : (
                    "Try “Give it a magazine feel” or “Two buttons at the top right”."
                  )}
                </div>
              </>
            )}
            {step===2&&<button type="button" className="primeB" onClick={()=>{
              if(invalidRate||!servicesList.length){setToolTab(true);show(false);tell(invalidRate?"Enter a price from $0.01 to $100,000 with up to two decimals.":"Add at least one service.");return}
              next(3)
            }}>Review my project</button>}
            {step === 3 && (
              <>
                <p>
                  {data.preview} · {goals[goal]} · {time}
                  <small>{tool.title} · {servicesList.join(" / ")}</small>
                  <small>{problem}</small>
                  <small>Custom tools require a separate quote. Your selected plan is a starting point.</small>
                  <small>
                    {data.layout} ·{" "}
                    {data.buttons === "hidden"
                      ? "Buttons hidden"
                      : [data.action, data.secondary, data.position]
                          .filter(Boolean)
                          .join(" · ")}{" "}
                    · {url ? new URL(url).hostname : "New site"}
                  </small>
                  {notes.trim() && (
                    <small className="briefNotes">{notes}</small>
                  )}
                </p>
                <label>
                  Starting point
                  <div className="selectB">
                    <select
                      name="project"
                      value={plan}
                      onChange={(ev) => p(+ev.target.value)}
                    >
                      {options.map((x, i) => (
                        <option key={x.name} value={i}>
                          {x.short} · {x.price}{" "}
                          {x.period
                            .replace("/ month", "/mo")
                            .replace("+ $125 /mo", "+ $125/mo")}
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </div>
                </label>
                <p>
                  {o.details}
                  {plan === 1 &&
                    " Custom estimators and booking tools are extra."}
                </p>
                <small>
                  {o.terms}{" "}
                  {plan > 0 &&
                    plan < 4 &&
                    (needsDomain
                      ? "Your .com estimate is $11.81/year, paid separately."
                      : "Optional .com about $12/year.")}{" "}
                  Paid tools extra.
                </small>
                {live && (
                  <label>
                    Your email
                    <input
                      type="email"
                      disabled={!ready}
                      name="email"
                      required
                      maxLength={254}
                      value={email}
                      autoComplete="email"
                      onChange={(ev) => e(ev.target.value)}
                    />
                  </label>
                )}
                <small>
                  Noah will reply {live ? "by email" : "to " + email} with scope
                  and next steps. Approve the agreement before payment. No
                  charge today.
                </small>
                <input type="hidden" name="fax" value="" />
                <button className="primeB" disabled={!ready || busy}>
                  {busy ? "Sending…" : "Request my proposal"}
                </button>
              </>
            )}
            {msg && <p role="alert">{msg}</p>}
          </div>
          <a className="emailB" href="mailto:noah@madebybrim.com">
            noah@madebybrim.com
          </a>
        </form>
        {step > 0 && (
          <div className={"compareB step" + step}>
            <div className="choicesB">
              {step===2&&<button type="button" aria-pressed={demo} onClick={()=>{setToolTab(true);show(false)}}>Customer tool</button>}
              <button
                type="button"
                aria-pressed={!view&&!demo}
                onClick={() => {if(step===2)setToolTab(false);show(false)}}
              >
                Website design
              </button>
              {url && (
                <button
                  type="button"
                  aria-pressed={view}
                  onClick={() => {track('compare');show(true)}}
                >
                  Current site
                </button>
              )}
            </div>
            {step === 2 && !view && !toolTab && (
              <button
                type="button"
                className="placeToggleB"
                aria-pressed={picking}
                onClick={() => {
                  place(!picking);
                  setPlaced(false);
                }}
              >
                {picking ? "Cancel placement" : "Place buttons"}
              </button>
            )}
            {demo?<CustomerTool kind={kind} key={kind} brand={data.preview} city={data.city}
              services={servicesList.length?servicesList:["Choose a service"]} rate={invalidRate?0:unit}
              minutes={Number(minutes)} onTry={()=>track("expand")}/>:<>
            <div className="placementStageB" ref={stage}>
              <Miniature>
                {view ? (
                  shot ? (
                    <img src={shot} alt="Your uploaded homepage" />
                  ) : scan?.embeddable ? (
                    <iframe
                      title="Current public homepage"
                      scrolling="no"
                      tabIndex={-1}
                      sandbox={
                        scan.url === "https://madebybrim.com/"
                          ? undefined
                          : "allow-scripts"
                      }
                      referrerPolicy="no-referrer"
                      src={
                        scan.url === "https://madebybrim.com/" ? "/" : scan.url
                      }
                      {...{ credentialless: "" }}
                    />
                  ) : (
                    <p>
                      {state.startsWith("Reading")
                        ? state
                        : "Live view unavailable. Choose a screenshot below."}
                    </p>
                  )
                ) : (
                  <DraftFrame site={site} data={data} />
                )}
              </Miniature>
              {picking && (
                <div
                  role="group"
                  className="placementB"
                  aria-label="Choose button position"
                >
                  {rows.flatMap((row) =>
                    columns.map((col) => {
                      const spot = row + " " + col;
                      return (
                        <button
                          type="button"
                          key={spot}
                          aria-label={"Place buttons " + spot}
                          onClick={() => {
                            edit({ ...edits, position: spot, buttons: "show" });
                            place(false);
                            setPlaced(true);
                          }}
                        >
                          <span>
                            {spot === "middle center" ? "Center" : spot}
                          </span>
                        </button>
                      );
                    }),
                  )}
                </div>
              )}
            </div>
            {view ? (
              <>
                {scan && (
                  <a
                    className="visitB"
                    href={scan.url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Open current site <ExternalLink size={15} />
                  </a>
                )}
                <label className="shotB">
                  Add screenshot
                  <input
                    aria-label="Choose current homepage screenshot"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(ev) => {
                      const f = ev.target.files?.[0];
                      if (
                        f &&
                        ["image/jpeg", "image/png", "image/webp"].includes(
                          f.type,
                        ) &&
                        f.size < 10000000
                      ) {
                        upload(URL.createObjectURL(f));
                        tell("");
                      } else if (f)
                        tell("Choose a PNG, JPEG or WebP under 10 MB.");
                    }}
                  />
                </label>
                <small>
                  PNG, JPEG or WebP under 10 MB. Stays on this device.
                </small>
              </>
            ) : (
              <>
                <button type="button" onClick={() => {track('expand');expand(true)}}>
                  Explore preview <ExternalLink size={16} />
                </button>
                {step === 2 && (
                  <Tuner
                    data={data}
                    info={source}
                    edits={edits}
                    update={(patch) => edit({ ...edits, ...patch })}
                    reset={() => {
                      edit({});
                      ignore(true);
                      place(undefined);
                      setPlaced(false);
                    }}
                  />
                )}
                <small aria-live="polite">
                  {picking
                    ? "Choose a position. You can change the button labels in Edit text & details."
                    : source?.services.length
                      ? "From your homepage · " + source.services.join(" / ")
                      : scan
                        ? "Sample layout · Choose a direction or edit the text."
                        : state ||
                          "Sample design · Try a layout or edit the text."}
                  {goal === 2 && " Sample products. Processing fees extra."}
                </small>
              </>
            )}
            </>}
          </div>
        )}
      </div>
      {expanded && (
        <Dialog close={() => expand(false)}>
          <div className="lookB">Design concept</div>
          <DraftFrame site={site} data={data} expanded />
        </Dialog>
      )}
    </div>
  );
}

import { Project } from "./project";
import { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Clock3,
  CreditCard,
  FileText,
  Folder,
  LockKeyhole,
  Mail,
  Monitor,
  Receipt,
  ShieldCheck,
  X,
} from "lucide-react";
import "./client.css";
const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n / 100,
  );
const email = "mailto:noah@madebybrim.com";
const samples: any = {
  offer: {
    title: "A fresh start for Cedar",
    items: [
      "Three custom pages for mobile and desktop",
      "A short catering inquiry form",
      "Hosting and 30 minutes of edits each month",
    ],
    note: "Give customers a clear path from browsing the menu to booking their next event.",
    amount: 4999,
    monthly: true,
  },
  billing: {
    title: "Launch website",
    amount: 4999,
    monthly: true,
    note: "Website design, hosting and ongoing care.",
    reference: "BR-1024",
  },
  payment: {
    paid: true,
    live: false,
    amount: 4999,
    currency: "usd",
    monthly: true,
  },
  delivery: {
    title: "Your website is ready.",
    note: "Start with the live site. Keep the handoff guide with your domain and hosting records.",
    links: [
      { label: "Live website", url: "/concept/cafe/" },
      { label: "Handoff guide", url: "#" },
      { label: "Website files", url: "#" },
    ],
  },
};
type Data = {
  kind: string;
  title: string;
  client: string;
  note: string;
  reference: string;
  amount: number;
  monthly: boolean;
  setup?: number;
  response?: string;
  items?: string[];
  links?: { label: string; url: string }[];
  payUrl?: string;
  paid?: boolean;
  failed?: boolean;
  live?: boolean;
  currency?: string;
  expires: number;
  demo?: string;
  invoice?: boolean;
  preview?: string;
  resume?: string;
  until?: number;
  pending?: boolean;
};
const safe = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === "https:" && !u.username && !u.password
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
};
export function ClientPage({ path }: { path: string }) {
  const kind = path.slice(1),
    success = kind === "payment",
    offer = kind === "offer",
    delivery = kind === "delivery";
  const [doc, load] = useState<Data>(),
    [problem, warn] = useState(""),
    [pending, set] = useState(false),
    [sample, example] = useState(false);
  useEffect(() => {
    let timer: number,
      active = true,
      tries = 0;
    const args = new URLSearchParams(location.search),
      token = location.hash.slice(1),
      session = new URLSearchParams(token).get("session");
    const preview = args.get("example") === "1" && !token;
    if (preview) {
      example(true);
      load({
        ...samples[kind],
        ...(kind === "billing" && args.get("review") === "1"
          ? { preview: "https://madebybrim.com/concept/cafe/" }
          : {}),
        client: "Cedar Bakehouse",
        reference: "BR-1024",
        kind,
      });
      return;
    }
    if (success && args.has("cancelled")) {
      warn("Checkout closed");
      return;
    }
    if (success && !session) {
      warn("Payment status unavailable");
      return;
    }
    if (!success && !token) {
      warn("Open your private link");
      return;
    }
    const run = async () => {
      try {
        const r = await fetch(success ? "/api/receipt" : "/api/share", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(success ? { session } : { token }),
        });
        if (!r.ok) throw Error();
        const d = await r.json();
        if (!active) return;
        if (!success && d.kind !== kind) throw Error();
        if (success && d.paid && session) {
          try {
            const t = sessionStorage.getItem("brim-return-" + session);
            if (t && /^[a-f0-9]{64}$/.test(t)) {
              sessionStorage.removeItem("brim-return-" + session);
              location.replace("/billing/#" + t);
              return;
            }
          } catch {}
        }
        load(d);
        if ((success || d.pending) && !d.paid && !d.failed && ++tries < 10)
          timer = window.setTimeout(run, 2400);
      } catch {
        if (active)
          warn(
            success ? "Couldn’t confirm payment" : "This link is unavailable",
          );
      }
    };
    run();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [kind]);
  const respond = async (reply: string) => {
    if (!doc || pending) return;
    set(true);
    try {
      if (!sample) {
        const r = await fetch("/api/share", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ token: location.hash.slice(1), reply }),
        });
        if (!r.ok) throw Error();
        load(await r.json());
        return;
      }
      load({ ...doc, response: reply });
    } catch {
      warn("Couldn’t record your response");
    } finally {
      set(false);
    }
  };
  const d = doc,
    paid = !!d?.paid;
  const st =
    problem ||
    (!doc
      ? "Opening your project…"
      : success
        ? paid
          ? "Payment received."
          : d?.failed
            ? "Payment failed."
            : "Confirming payment…"
        : "");
  return (
    <article className="clientB">
      <div className="sealB">
        <span>
          <LockKeyhole size={14} />
          {sample
            ? "Example only · No transaction"
            : d?.live === false
              ? "Stripe test mode"
              : success
                ? "Payment status"
                : delivery
                  ? "Project handoff"
                  : offer
                    ? "Private proposal"
                    : "Private billing"}
        </span>
        <a href={email}>
          Contact Noah <Mail size={15} />
        </a>
      </div>
      {d?.preview && !problem ? (
        <Project
          data={{
            ...d,
            preview: d.preview,
            until: d.until || 0,
            live: !!d.live,
          }}
          sample={sample}
          busy={pending}
          choose={respond}
        />
      ) : st ? (
        <section className="receivedB">
          <div className={"coinB " + (paid ? "paid" : "")}>
            {paid ? (
              <Check size={37} />
            ) : problem || d?.failed ? (
              <X size={32} />
            ) : (
              <Clock3 size={34} />
            )}
          </div>
          <h1>{st}</h1>
          {paid && d ? (
            <>
              <p>
                {sample || !d.live
                  ? "This is a test. No real money changed hands."
                  : "Thank you. Noah will follow up by email with the next steps."}
              </p>
              <div className="paidline">
                <Receipt size={22} />
                <div>
                  <b>
                    {d.monthly ? "Monthly website service" : "Website project"}
                  </b>
                  <small>Paid through Stripe</small>
                </div>
                <strong>{money(d.amount)}</strong>
              </div>
            </>
          ) : (
            <p>
              {success
                ? "Check with Noah before trying another payment."
                : "Use the full link from Noah’s email or request a new one."}
            </p>
          )}
          <a className="primeB" href={paid ? "/" : email}>
            {paid ? "Back to Brim" : "Email Noah"}
          </a>
        </section>
      ) : (
        d && (
          <section className="slipB">
            <div className="stampB">
              <div className="refB">
                <img src="/mark.svg" alt="" />
                {d.reference}
              </div>
              <div>
                <small>Prepared for {d.client}</small>
                <h1>{d.title}</h1>
                <p>{d.note}</p>
              </div>
              <span>
                {delivery
                  ? "Project files"
                  : offer
                    ? "Website proposal"
                    : "Website services"}{" "}
                · Brim
              </span>
            </div>
            <div className="sheetB">
              {delivery ? (
                <>
                  <h2>Your handoff</h2>
                  <p>
                    Open each resource and save a copy of the files you need.
                  </p>
                  {d.links?.map((l, i) => (
                    <a
                      className="fileB"
                      key={i}
                      target="_blank"
                      rel="noreferrer"
                      href={
                        sample ? (i === 0 ? l.url : undefined) : safe(l.url)
                      }
                    >
                      {i === 0 ? (
                        <Monitor />
                      ) : i === 1 ? (
                        <FileText />
                      ) : (
                        <Folder />
                      )}
                      <b>{l.label}</b>
                      <ArrowUpRight />
                    </a>
                  ))}
                  <a
                    className="primeB"
                    href={
                      email +
                      "?subject=" +
                      encodeURIComponent("Handoff review " + d.reference)
                    }
                  >
                    Send feedback
                  </a>
                </>
              ) : (
                <>
                  <small>
                    {offer
                      ? "Your price"
                      : d.invoice
                        ? "Invoice total"
                        : "Due today"}
                  </small>
                  <h2 className="amountB">
                    {money(d.amount)}
                    {d.monthly && <span> / month</span>}
                  </h2>
                  {offer ? (
                    <>
                      <p>
                        {d.monthly
                          ? "Starts at publication. Cancel before renewal."
                          : d.setup
                            ? "Setup fee. Then " +
                              money(d.setup) +
                              " per month from launch."
                            : "One-time payment."}
                      </p>
                      <ul>
                        {d.items?.map((a, i) => (
                          <li key={i}>
                            <Check size={18} />
                            {a}
                          </li>
                        ))}
                      </ul>
                      {d.demo && (
                        <a
                          className="visitB"
                          href={
                            "/concept/" +
                            encodeURIComponent(d.demo) +
                            "/#preview=" +
                            encodeURIComponent(d.client)
                          }
                          target="_blank"
                          rel="noreferrer"
                        >
                          Try the example <ArrowUpRight size={16} />
                        </a>
                      )}
                      {d.response ? (
                        <div className="replyB" role="status">
                          {d.response === "interested"
                            ? "Thanks. Noah will follow up with the agreement."
                            : d.response === "changes"
                              ? "Noah will follow up about changes."
                              : "Thank you for letting us know."}
                        </div>
                      ) : (
                        <>
                          <button
                            className="primeB"
                            disabled={pending}
                            onClick={() => respond("interested")}
                          >
                            Request agreement
                          </button>
                          <div className="choicesB">
                            <button
                              disabled={pending}
                              onClick={() => respond("changes")}
                            >
                              Request changes
                            </button>
                            <button
                              disabled={pending}
                              onClick={() => respond("declined")}
                            >
                              Decline
                            </button>
                          </div>
                        </>
                      )}
                      <small>
                        No charge or commitment. Domains and paid tools are
                        separate.
                      </small>
                    </>
                  ) : (
                    <>
                      <div className="rowC">
                        <span>{d.monthly ? "First month" : "Project fee"}</span>
                        <b>{money(d.amount)}</b>
                      </div>
                      <div className="rowC">
                        <span>Billing</span>
                        <b>{d.monthly ? "Monthly" : "One time"}</b>
                      </div>
                      <p>
                        {d.monthly
                          ? "Renews at " +
                            money(d.amount) +
                            " monthly until canceled. Email Noah before renewal to cancel."
                          : "Payment applies to the agreed work listed in your project order."}
                      </p>
                      {sample ? (
                        <button disabled className="primeB">
                          <CreditCard />
                          Continue to Stripe
                        </button>
                      ) : d.payUrl &&
                        /^https:\/\/(checkout|invoice)\.stripe\.com\//.test(
                          d.payUrl,
                        ) ? (
                        <a className="primeB" href={d.payUrl} rel="noreferrer">
                          <CreditCard size={20} />
                          {d.invoice
                            ? "Open Stripe invoice"
                            : "Continue to Stripe"}
                        </a>
                      ) : (
                        <a className="primeB" href={email}>
                          Request payment link
                        </a>
                      )}
                      <small>
                        <ShieldCheck size={16} /> Payment details stay with
                        Stripe.
                      </small>
                    </>
                  )}
                </>
              )}
              {d.expires && (
                <small>
                  Link expires{" "}
                  {new Date(d.expires).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </small>
              )}
            </div>
          </section>
        )
      )}
    </article>
  );
}

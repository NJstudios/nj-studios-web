import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  LockKeyhole,
  Pencil,
  Monitor,
  CreditCard,
  Folder,
  ArrowRight,
} from "lucide-react";
import "./project.css";
type Project = {
  preview: string;
  client: string;
  amount: number;
  reference: string;
  monthly: boolean;
  live: boolean;
  until: number;
  expires: number;
  response?: string;
  paid?: boolean;
  payUrl?: string;
  resume?: string;
  links?: { label: string; url: string }[];
  pending?: boolean;
  failed?: boolean;
};
const url = (raw: string) => {
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && !u.username && !u.password
      ? u.href
      : undefined;
  } catch {
    return undefined;
  }
};
export function Project({
  data,
  sample,
  choose,
  busy,
}: {
  data: Project;
  sample: boolean;
  choose: (v: string) => void;
  busy: boolean;
}) {
  const [mock, set] = useState(false);
  const approved = data.response === "approved",
    changes = data.response === "changes",
    paid = mock || data.paid;
  const price =
    "$" + (data.amount / 100).toFixed(2) + (data.monthly ? " / month" : "");
  const expired = !sample && data.until <= Date.now();
  const stage = paid ? 3 : approved ? 2 : 1;
  const open = () => {
    if (sample) {
      set(true);
      return;
    }
    if (data.payUrl?.startsWith("https://checkout.stripe.com/")) {
      try {
        sessionStorage.setItem(
          "brim-return-" + data.resume,
          location.hash.slice(1),
        );
      } catch {}
      location.assign(data.payUrl);
    }
  };
  const contact =
    "mailto:noah@madebybrim.com?subject=" +
    encodeURIComponent("Project " + data.reference);
  return (
    <section className="releaseB">
      <div className="releaseSteps">
        {["Review", "Payment", "Your site"].map((step, i) => (
          <span key={step} data-on={stage >= i + 1}>
            <b>{stage > i + 1 ? <Check size={14} /> : i + 1}</b>
            {step}
          </span>
        ))}
      </div>
      <div className="releaseGrid">
        <div className="releaseTitle">
          <small>
            {data.reference}　/　{data.client}
          </small>
          <h1>
            {paid
              ? "All set."
              : changes
                ? "Let’s refine it."
                : approved
                  ? "Ready to go."
                  : "Take a look."}
          </h1>
          <p>
            {paid
              ? "Your project links are ready. Brim handles launch and checks the live site. Your signed agreement covers ownership."
              : changes
                ? "Tell Noah what to adjust. We’ll send a fresh preview."
                : approved
                  ? "Your design is approved. Once Stripe confirms payment, this page opens your project."
                  : "Try the site on your phone and desktop. Check the details, then approve this version or ask for edits."}
          </p>
          {!paid && (
            <a
              className="glassB"
              target="_blank"
              rel="noreferrer"
              href={url(data.preview)}
            >
              <Monitor size={17} />
              Open website preview <ArrowUpRight size={17} />
            </a>
          )}
        </div>
        <div className="releaseBody">
          {paid ? (
            <>
              <small>
                <Check size={16} />
                {sample || !data.live
                  ? "Simulated payment"
                  : "Payment confirmed"}
              </small>
              <h2>Your project</h2>
              {(sample
                ? [
                    {
                      label: "Explore example site",
                      url: "https://madebybrim.com/concept/cafe/",
                    },
                  ]
                : data.links
              )?.map((x, i) => (
                <a
                  key={i}
                  className="fileB"
                  href={url(x.url)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Folder size={20} />
                  {x.label}
                  <ArrowUpRight size={18} />
                </a>
              ))}
              <p>
                Open the links with your authorized business account. Domain and
                provider invitations arrive separately if needed.
              </p>
              <a className="primeB" href={contact}>
                Ask Noah for help
              </a>
              {!sample && (
                <small>
                  Access link expires{" "}
                  {new Date(data.expires).toLocaleDateString()}
                </small>
              )}
            </>
          ) : changes ? (
            <>
              <Pencil />
              <h2>Changes requested</h2>
              <p>We’ve recorded your request. No payment was taken.</p>
              <a className="primeB" href={contact}>
                Describe changes
              </a>
            </>
          ) : (
            <>
              <small>
                {data.monthly ? "Launch website" : "Website project"}
              </small>
              <h2>{price}</h2>
              <p>
                {data.monthly
                  ? "Hosting and 30 minutes of edits each month. Renews monthly from publication. Email Noah before renewal to cancel."
                  : "One payment for the work in your signed order."}
              </p>
              {data.failed ? (
                <a className="primeB" href={contact}>
                  Request a fresh payment link
                </a>
              ) : data.pending ? (
                <p>
                  Waiting for payment confirmation. Reopen this link later.
                  Please don’t pay again.
                </p>
              ) : expired ? (
                <a href={contact} className="primeB">
                  Request a fresh review link
                </a>
              ) : approved ? (
                <button
                  disabled={!sample && !data.payUrl}
                  className="primeB"
                  onClick={open}
                >
                  <CreditCard size={19} />
                  {sample ? "Simulate payment" : "Pay securely with Stripe"}
                </button>
              ) : (
                <>
                  <button
                    className="primeB"
                    disabled={busy}
                    onClick={() => choose("approved")}
                  >
                    Approve this version <ArrowRight size={17} />
                  </button>
                  <button
                    className="reviseB"
                    disabled={busy}
                    onClick={() => choose("changes")}
                  >
                    Request changes
                  </button>
                </>
              )}
              <small>
                <LockKeyhole size={16} />
                {approved
                  ? "Project links unlock after payment."
                  : "Approving the design won’t charge you."}
              </small>
              {!sample && !expired && !data.pending && (
                <small>
                  Checkout available until{" "}
                  {new Date(data.until).toLocaleString()}
                </small>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

import { useState, useEffect, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Phone,
} from "lucide-react";
import { visitInfo } from "./traffic";

const format = (slot: number, options: Intl.DateTimeFormatOptions) =>
  new Date(slot).toLocaleString("en-US", {
    ...options,
    timeZone: "America/New_York",
  });
const day = (slot: number) => format(slot, { month: "short", day: "numeric" });
const time = (slot: number) =>
  format(slot, { hour: "numeric", minute: "2-digit" });
const full = (slot: number) =>
  format(slot, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
type Receipt = { slot: number; reference: string; manage: string };
const management = (token: string) =>
  location.origin + "/preview/#cancel=" + token;
function eventFile({ slot, reference, manage }: Receipt) {
  const stamp = (value: number) =>
    new Date(value)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(".000Z", "Z")
      .replace(/\.\d+Z$/, "Z");
  const rows = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Brim//Calls//EN",
    "BEGIN:VEVENT",
    "UID:" + reference + "-" + slot + "@madebybrim.com",
    "DTSTAMP:" + stamp(Date.now()),
    "DTSTART:" + stamp(slot),
    "DTEND:" + stamp(slot + 900000),
    "SUMMARY:Brim intro call with Noah",
    "DESCRIPTION:Noah will call you. Ref " +
      reference +
      ".\\nCancel: " +
      management(manage),
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  return (
    "data:text/calendar;charset=utf-8," +
    encodeURIComponent(
      rows
        .map((line) => line.match(/.{1,70}/g)?.join("\r\n ") || "")
        .join("\r\n"),
    )
  );
}
export function CancelCall({ token }: { token: string }) {
  const [state, set] = useState("");
  async function cancel() {
    set("busy");
    try {
      const r = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cancel: token }),
      });
      set(r.ok ? "done" : (await r.json()).msg);
    } catch {
      set("Please retry or email noah@madebybrim.com.");
    }
  }
  return (
    <section className="oppWrap oppThanks">
      <h1>{state === "done" ? "Call cancelled." : "Cancel your Brim call?"}</h1>
      {state === "done" ? (
        <a className="oppGo" href="/preview/">
          Pick a new time
        </a>
      ) : (
        <>
          <p role="status">
            {state && state !== "busy"
              ? state
              : "This releases your time for another business."}
          </p>
          <button
            className="oppGo"
            disabled={state === "busy"}
            onClick={cancel}
          >
            Cancel my call
          </button>{" "}
          <a href="/">Keep it</a>
        </>
      )}
    </section>
  );
}
export function Call({
  industry,
  goal,
  message,
  scenario,
  back,
}: {
  industry: string;
  goal: string;
  message: string;
  scenario: string;
  back: () => void;
}) {
  const [slots, set] = useState<number[]>([]);
  const [busy, send] = useState(false);
  const [loading, load] = useState(true);
  const [error, warn] = useState("");
  const [page, step] = useState(0);
  const [date, choose] = useState("");
  const [slot, pick] = useState(0);
  const [receipt, done] = useState<Receipt>();
  const [phone, callback] = useState("");
  async function refresh(msg = "") {
    warn(msg);
    load(true);
    pick(0);
    step(0);
    try {
      const r = await fetch("/api/calls", { cache: "no-store" });
      const data = await r.json();
      if (!r.ok || !Array.isArray(data.slots)) throw Error();
      set(data.slots);
      choose(data.slots.length ? day(data.slots[0]) : "");
    } catch {
      set([]);
      warn(
        "Couldn’t load the calendar. Try again or email noah@madebybrim.com.",
      );
    } finally {
      load(false);
    }
  }
  useEffect(() => {
    void refresh();
    window.scrollTo(0, 0);
  }, []);
  const dates = Array.from(new Set(slots.map(day)));
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!slot || busy || loading) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    send(true);
    warn("");
    try {
      const r = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...data,
          slot,
          industry,
          goal,
          message,
          scenario,
          visit: visitInfo(),
        }),
      });
      const result = await r.json();
      if (r.status === 409) return await refresh(result.msg);
      if (!r.ok) return warn(result.msg || "Check your details and try again.");
      if (!result.reference || result.slot !== slot || !result.manage)
        throw Error();
      callback(String(data.phone));
      done(result);
      window.scrollTo(0, 0);
    } catch {
      warn(
        "Booking unconfirmed. Email noah@madebybrim.com before trying again.",
      );
    } finally {
      send(false);
    }
  }
  if (receipt)
    return (
      <section className="oppWrap oppThanks" role="status">
        <Check size={44} />
        <h1>You’re booked.</h1>
        <h2>{full(receipt.slot)}</h2>
        <p>Noah will call {phone} · 15 minutes</p>
        <a className="oppGo" download="Brim-call.ics" href={eventFile(receipt)}>
          <CalendarPlus size={18} /> Add to calendar
        </a>
        <p>Save this event for your cancellation link.</p>
        <small>Reference {receipt.reference}</small>
        <div>
          <a href={management(receipt.manage)}>Cancel appointment</a> ·{" "}
          <a href="/">Back to Brim</a>
        </div>
      </section>
    );
  return (
    <section className="oppWrap callWrap">
      <button className="callBack" onClick={back} disabled={busy}>
        <ArrowLeft size={16} /> Edit request
      </button>
      <div className="oppGrid">
        <div className="oppInfo">
          <h1>Pick a time.</h1>
          <p>
            <Phone size={16} /> Free 15-minute call with Noah · Eastern time
          </p>
          {loading ? (
            <p role="status">Checking availability…</p>
          ) : !dates.length ? (
            <>
              <p>
                {!error &&
                  "No openings in the next two weeks. Email noah@madebybrim.com."}
              </p>
              <button onClick={() => refresh()}>Refresh times</button>
            </>
          ) : (
            <>
              <div className="callDates">
                <button
                  disabled={busy || !page}
                  aria-label="Earlier days"
                  onClick={() => {
                    step(page - 4);
                    choose(dates[page - 4]);
                    pick(0);
                  }}
                >
                  <ChevronLeft size={20} />
                </button>
                {dates.slice(page, page + 4).map((d) => (
                  <button
                    key={d}
                    disabled={busy}
                    aria-pressed={date === d}
                    onClick={() => {
                      choose(d);
                      pick(0);
                    }}
                  >
                    <span>
                      {format(
                        slots.find((t) => day(t) === d)!,
                        { weekday: "short" },
                      )}
                    </span>
                    {d}
                  </button>
                ))}
                <button
                  disabled={busy || page + 4 >= dates.length}
                  aria-label="Later days"
                  onClick={() => {
                    step(page + 4);
                    choose(dates[page + 4]);
                    pick(0);
                  }}
                >
                  <ChevronRight size={20} />
                </button>
              </div>
              <div className="callTimes">
                {slots
                  .filter((s) => day(s) === date)
                  .map((s) => (
                    <button
                      key={s}
                      disabled={busy}
                      aria-pressed={s === slot}
                      onClick={() => {
                        pick(s);
                        warn("");
                      }}
                    >
                      {time(s)}
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
        <form className="oppPanel oppForm" onSubmit={submit}>
          <h2 aria-live="polite">{slot ? full(slot) : "Your details"}</h2>
          <label>
            Your name
            <input
              autoComplete="name"
              name="name"
              required
              maxLength={90}
              pattern=".*\S.*"
              disabled={busy}
            />
          </label>
          <label>
            Callback number
            <input
              autoComplete="tel"
              name="phone"
              type="tel"
              required
              maxLength={32}
              minLength={7}
              disabled={busy}
            />
          </label>
          <label>
            Email
            <input
              autoComplete="email"
              name="email"
              type="email"
              required
              maxLength={254}
              disabled={busy}
            />
          </label>
          <input
            hidden
            aria-hidden="true"
            tabIndex={-1}
            autoComplete="off"
            type="hidden"
            name="fax"
          />
          {error && <p role="alert">{error}</p>}
          <button className="oppGo" disabled={busy || !slot || loading}>
            {busy ? "Booking…" : "Confirm my call"}
            <ArrowRight size={17} />
          </button>
        </form>
      </div>
    </section>
  );
}

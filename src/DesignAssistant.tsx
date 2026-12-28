import { useEffect, useRef, useState } from "react";
import { Undo2 } from "lucide-react";
import type { Edits } from "./tune";
import { type Draft, selectEdits } from "./designAI";
import { feedback } from "./feedback";

const names: Record<string, string> = {
  action: "button",
  secondary: "second button",
  alignment: "text alignment",
  position: "button position",
  subtitle: "supporting line",
};
function scrub(value: string) {
  return value
    .replace(
      /https?:\/\/[^\s]+|www\.[^\s]+|\S+@\S+|(?:\+?\d[ .()–-]*){7,}/gi,
      " ",
    )
    .trim();
}
export function DesignAssistant({
  text,
  kind,
  data,
  edits,
  apply,
}: {
  text: string;
  kind: string;
  data: Draft;
  edits: Edits;
  apply: (e: Edits) => void;
}) {
  const [busy, wait] = useState(false),
    [message, report] = useState(""),
    [previous, remember] = useState<Edits>();
  const last = useRef<Edits | null>(null),
    task = useRef<AbortController | null>(null);
  const cache = useRef(new Map<string, string>());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const seen = useRef(text);
  const version = JSON.stringify([text, kind, data, edits]);
  const latest = useRef(version);
  latest.current = version;
  function stop() {
    clearTimeout(timer.current);
    task.current?.abort();
    task.current = null;
  }
  function commit(next: Edits) {
    last.current = next;
    apply(next);
  }
  useEffect(() => {
    wait(false);
    const changed = seen.current !== text;
    seen.current = text;
    if (last.current !== edits) {
      remember(undefined);
      report("");
    }
    last.current = null;
    if (changed && text.trim().length >= 3)
      timer.current = setTimeout(() => void generate(false), 220);
    return stop;
  }, [version]);
  async function generate(manual: boolean) {
    clearTimeout(timer.current);
    if (task.current || !text.trim() || latest.current !== version) return;
    const { point } = feedback(text, !!data.number);
    if (point) return;
    if (
      /\b(password|secret|api key|access token|private key|credit card|ssn|sk_live|sk_test|rk_live|rk_test)\b/i.test(
        text,
      )
    ) {
      report("Remove private details before previewing or sharing.");
      return;
    }
    if (
      /\b(connect (?:my|our)|backend|database|real payments|process payments|inventory sync|plugin|webhook|integrate with)\b/i.test(
        text,
      )
    ) {
      report("Saved as a note for Noah. Integrations need a separate setup.");
      return;
    }
    const note = scrub(text);
    if (!note) return;
    const body = JSON.stringify({
      note,
      kind,
      goal: data.goal,
      topics: scrub(data.topics).slice(0, 160),
      city: scrub(data.city).slice(0, 40),
    });
    const ctrl = new AbortController();
    task.current = ctrl;
    const timeout = setTimeout(() => ctrl.abort(), 2400);
    const hint = setTimeout(() => {
      if (task.current === ctrl) wait(true);
    }, 180);
    try {
      let raw = cache.current.get(body);
      if (!raw) {
        const res = await fetch("/api/design", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: ctrl.signal,
          credentials: "omit",
          redirect: "error",
        });
        if (!res.ok) throw Error();
        raw = JSON.stringify((await res.json()).patch);
        if (!raw) throw Error();
        if (cache.current.size >= 12)
          cache.current.delete(cache.current.keys().next().value!);
        cache.current.set(body, raw);
      }
      if (
        task.current !== ctrl ||
        latest.current !== version ||
        ctrl.signal.aborted
      )
        return;
      const patch = selectEdits(text, data, raw);
      const keys = Object.keys(patch) as (keyof Edits)[];
      if (!keys.length) {
        if (manual)
          report(
            previous
              ? "Your preview is up to date."
              : "No extra changes. Try another style or use the controls.",
          );
        return;
      }
      remember(edits);
      commit({ ...edits, ...patch });
      report(
        keys.length > 3
          ? "Updated your preview."
          : "Updated " + keys.map((k) => names[k] || k).join(", ") + ".",
      );
    } catch {
      if (task.current === ctrl && latest.current === version)
        report(
          "Suggestions unavailable. Instant edits still work. Select Apply changes to retry.",
        );
    } finally {
      clearTimeout(timeout);
      clearTimeout(hint);
      if (task.current === ctrl) {
        task.current = null;
        wait(false);
      }
    }
  }
  return (
    <div className="aiB">
      <div className="aiRowB">
        {busy ? (
          <button
            type="button"
            onClick={() => {
              stop();
              wait(false);
              report("Changes canceled.");
            }}
          >
            Cancel
          </button>
        ) : (
          <button
            type="button"
            disabled={!text.trim()}
            onClick={() => void generate(true)}
          >
            Apply changes
          </button>
        )}
        {previous ? (
          <button
            type="button"
            onClick={() => {
              stop();
              wait(false);
              commit(previous);
              remember(undefined);
              report("Changes undone.");
            }}
          >
            <Undo2 size={16} />
            Undo changes
          </button>
        ) : (
          <span>
            {busy ? "Updating preview…" : "Keep private details out of notes."}
          </span>
        )}
      </div>
      <div role="status" aria-live="polite">
        {message}
      </div>
    </div>
  );
}

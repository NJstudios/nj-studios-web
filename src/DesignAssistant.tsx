import { useState, useEffect, useRef } from "react";
import { Sparkles, Undo2 } from "lucide-react";
import type { Edits } from "./tune";
import { type Draft, instruction, prompt, selectEdits } from "./designAI";

type Native = {
  availability(): Promise<string>;
  create(opts: {
    signal: AbortSignal;
  }): Promise<{
    prompt(
      input: string,
      options: { responseConstraint: object; signal: AbortSignal },
    ): Promise<string>;
    destroy(): void;
  }>;
};
function builtIn() {
  return (window as Window & { LanguageModel?: Native }).LanguageModel;
}
const names: Record<string, string> = {
  action: "button",
  secondary: "second button",
  alignment: "text alignment",
  position: "button position",
  subtitle: "supporting line",
};
export function DesignAssistant({
  text,
  data,
  edits,
  apply,
}: {
  text: string;
  data: Draft;
  edits: Edits;
  apply: (e: Edits) => void;
}) {
  const [native, nativeSet] = useState(false),
    [consent, ask] = useState(false),
    [ready, setReady] = useState(false);
  const [phase, setPhase] = useState(""),
    [message, report] = useState(""),
    [previous, remember] = useState<Edits>();
  const release = useRef<(() => Promise<void>) | undefined>(undefined);
  const task = useRef<AbortController | null>(null);
  const last = useRef<Edits | null>(null);
  const version = JSON.stringify([text, data, edits]);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    builtIn()
      ?.availability()
      .then((v) => {
        if (mounted.current) nativeSet(v === "available");
      })
      .catch(() => {});
    return () => {
      mounted.current = false;
      task.current?.abort();
      void release.current?.();
    };
  }, []);
  useEffect(() => {
    task.current?.abort();
    if (last.current !== edits) {
      remember(undefined);
      report("");
    } else if (last.current) {
      last.current = null;
    }
  }, [version]);
  function commit(patch: Edits) {
    last.current = patch;
    apply(patch);
  }
  async function generate() {
    if (task.current || !text.trim()) return;
    ask(false);
    if (
      /\b(connect (?:my|our)|backend|database|real payments|process payments|inventory sync|api key|password|plugin|webhook|integrate with)\b/i.test(
        text,
      )
    ) {
      report(
        "This needs an integration. I’ll keep it in the brief for Noah. AI edits the homepage preview only.",
      );
      return;
    }
    const ctrl = new AbortController();
    task.current = ctrl;
    const { signal } = ctrl;
    report("");
    setPhase("Starting local AI…");
    const input = prompt(data, text);
    const timer = setTimeout(() => ctrl.abort("timeout"), 180000);
    try {
      let raw: string;
      const api = native ? builtIn() : undefined;
      if (api) {
        const session = await api.create({ signal });
        try {
          setPhase("Designing in your browser…");
          raw = await session.prompt(instruction + "\n" + input.text, {
            responseConstraint: input.schema,
            signal,
          });
        } finally {
          session.destroy();
        }
      } else {
        const { runLocal, release: stop } = await import("./localModel");
        release.current = stop;
        signal.throwIfAborted();
        raw = await runLocal(input, signal, (n) => {
          if (!signal.aborted)
            setPhase(
              n === 101
                ? "Designing in your browser…"
                : n === 100
                  ? "Starting the model…"
                  : "Loading model · " + n + "%",
            );
        });
        if (!signal.aborted) setReady(true);
      }
      signal.throwIfAborted();
      const patch = selectEdits(text, data, raw, input.schema.properties);
      const keys = Object.keys(patch);
      if (!keys.length) {
        report(
          "No extra AI changes. Try a different direction or edit the details below.",
        );
        return;
      }
      remember(edits);
      commit({ ...edits, ...patch });
      report(
        "AI changed " +
          keys.map((k) => names[k] || k).join(", ") +
          ". Check the draft before sharing.",
      );
    } catch {
      if (!mounted.current) return;
      if (signal.aborted) {
        report(
          signal.reason === "timeout"
            ? "The model timed out. Retry or use instant edits."
            : "AI stopped. Your draft is intact.",
        );
      } else if (native) {
        nativeSet(false);
        report("Built-in AI unavailable. Try the optional local model.");
      } else
        report(
          "Local AI couldn’t finish. Check your connection and free storage, or try a shorter request. Instant edits still work.",
        );
    } finally {
      clearTimeout(timer);
      if (task.current === ctrl) task.current = null;
      if (mounted.current) setPhase("");
    }
  }
  return (
    <div className="aiB">
      <div className="aiRowB">
        {phase ? (
          <button type="button" onClick={() => task.current?.abort()}>
            Cancel AI
          </button>
        ) : consent && !native ? (
          <>
            <button type="button" disabled={!text.trim()} onClick={generate}>
              Load model & apply
            </button>
            <button type="button" onClick={() => ask(false)}>
              Keep instant edits
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => {
                if (native || ready) void generate();
                else ask(true);
              }}
            >
              <Sparkles size={16} />
              Apply with AI
            </button>
            {previous ? (
              <button
                type="button"
                onClick={() => {
                  commit(previous);
                  remember(undefined);
                  report("AI edit undone.");
                }}
              >
                <Undo2 size={16} />
                Undo AI
              </button>
            ) : (
              <span>Runs on this device</span>
            )}
          </>
        )}
      </div>
      {consent && !native ? (
        <p>
          Qwen downloads from Hugging Face on first use (491 MB). It runs in
          your browser and can stay cached here. Your notes stay on this device
          until you submit.
        </p>
      ) : (
        <div role="status" aria-live="polite">
          {phase || message}
        </div>
      )}
    </div>
  );
}

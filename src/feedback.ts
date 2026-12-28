// Translate supported requests to a bounded design patch. These controls take precedence over inferred styles.
import type { Edits } from "./tune";
export const rows = ["top", "middle", "bottom"],
  columns = ["left", "center", "right"];
export function feedback(notes: string, phone: boolean) {
  const patch: Edits = {};
  let point = false;
  const clauses = notes
    .replace(/[“”]/g, '"')
    .replace(/’/g, "'")
    .split(/[\n;]+|[.!?]\s+(?=[A-Z])/)
    .filter(Boolean);
  for (const raw of clauses) {
    const line = raw
      .replace(/"[^"]*"/g, "")
      .toLowerCase()
      .replace(/\bcentre\b/g, "center")
      .replace(/-/g, " ");
    const labels = [...raw.matchAll(/"([^"]{1,92})"|'([^']{1,92})'/g)].map(
      (x) => x[1] || x[2],
    );
    const heading = /\b(headline|heading|title|hero text)\b/.test(line);
    const buttons = /\b(buttons?|cta[s]?|calls? to action|booking link)\b/.test(
      line,
    );
    const quotedHeader = raw.match(
      /(?:headline|heading|title|hero text)\s*(?:(?:to|say|read|says|reads|is|should say|should read)|[:=])?\s*["']([^"']{1,92})["']/i,
    )?.[1];
    if (heading) {
      const text =
        quotedHeader ||
        (!buttons
          ? labels[0] ||
            raw.match(
              /(?:headline|heading|title|hero text)\s*(?:to |say |read |should say |should read |[:=]\s*)([^,;\n]{1,92})/i,
            )?.[1]
          : "");
      if (text) patch.headline = text.trim();
    }
    if (
      /\b(remove|hide|without|no|drop|get rid of)\b.{0,18}\b(photo|image|picture|background image)\b/.test(
        line,
      )
    )
      patch.media = "none";
    if (
      /\b(show|restore|bring back)\s+(the |my )?(photo|image|picture)\b/.test(
        line,
      )
    )
      patch.media = "site";
    if (!buttons) continue;
    const second = /\b(second|secondary|another|extra|additional)\b/.test(line);
    const pair =
      /\b(two|2|both|these|those|pair of)\s+(?:\w+\s+)?(?:buttons|ctas)\b/.test(
        line,
      ) ||
      (/\b(call|phone)\b/.test(line) && /\b(quote|estimate)\b/.test(line));
    const hide =
      /\b(remove|hide|delete|no|without|get rid of)\b(?:\s+(?:my|the|both|all|these|those|second|secondary|call|quote|phone|contact|us|two|a|primary)){0,4}\s+(buttons?|ctas?)\b/.test(
        line,
      );
    const row =
      /\b(top|upper|header|navbar|navigation|above|up top|at the start)\b/.test(
        line,
      )
        ? "top"
        : /\b(bottom|lower|footer|end of|down low|below the services)\b/.test(
              line,
            )
          ? "bottom"
          : /\b(middle|below|under|beneath|hero|center|centered)\b/.test(line)
            ? "middle"
            : "";
    const col = /\bright\b/.test(line)
      ? "right"
      : /\bleft\b/.test(line)
        ? "left"
        : /\b(center|centered|central|middle)\b/.test(line)
          ? "center"
          : "";
    if (row || col) {
      patch.position = (row || "middle") + " " + (col || "center");
      point = false;
    } else if (
      /\b(here|there|move|place|reposition|somewhere|position|where)\b/.test(
        line,
      )
    )
      point = true;
    const names = labels
      .filter((x) => x !== quotedHeader)
      .map((x) => x.slice(0, 32));
    const name =
      names[0] ||
      raw
        .match(
          /(?:button|cta)\s+(?:to say|should say|should read|that says|labeled|labelled|called|text to|to read|says)\s+([^,.!?\n]{1,32})/i,
        )?.[1]
        ?.trim();
    if (hide) {
      if (!second) patch.buttons = "hidden";
      patch.secondary = "";
      point = false;
    } else {
      if (pair || second || names.length > 1) {
        patch.secondary =
          (second ? name : names[1]) || (phone ? "Call us" : "Contact us");
        if (!second && name) patch.action = name;
        patch.buttons = "show";
      } else if (name) {
        patch.action = name;
        patch.buttons = "show";
      } else if (/\b(show|restore|bring back|add)\b/.test(line))
        patch.buttons = "show";
      if (/\b(bigger|big|large|larger|huge|prominent|enlarge)\b/.test(line))
        patch.size = "large";
      if (/\b(smaller|small|tiny|compact|shrink)\b/.test(line))
        patch.size = "small";
      if (/\b(rounded|round|pill|oval)\b/.test(line)) patch.shape = "pill";
      if (/\b(square|sharp|rectangular)\b/.test(line)) patch.shape = "square";
    }
  }
  return { patch, point };
}

import { classMap, focusRingClasses } from "@decky/ui";

/**
 * Makes a fixed-position page really cover Steam's top/bottom bars.
 *
 * Steam's route wrapper animates in and then keeps a `transform` for 10-20 s. A transform creates a
 * stacking context, which traps our z-index below the bars. While the page is mounted we override
 * every stacking-context-creating property on our ancestors, and restore them on unmount.
 */
const PROPS: Array<[string, string, (cs: CSSStyleDeclaration) => boolean]> = [
  ["transform", "none", (cs) => cs.transform !== "none"],
  ["animation", "none", (cs) => cs.animationName !== "none"],
  ["filter", "none", (cs) => cs.filter !== "none"],
  ["perspective", "none", (cs) => cs.perspective !== "none"],
  ["will-change", "auto", (cs) => cs.willChange !== "auto"],
  ["opacity", "1", (cs) => parseFloat(cs.opacity) < 1],
];

interface Saved {
  value: string;
  priority: string;
}

export function uncoverStacking(root: HTMLElement): () => void {
  // The plugin JS runs in SharedJSContext, but the page lives in another window: use that window's APIs.
  const win = root.ownerDocument.defaultView ?? window;
  const saved = new Map<HTMLElement, Map<string, Saved>>();

  const apply = () => {
    for (let el = root.parentElement; el && el !== document.body; el = el.parentElement) {
      const cs = win.getComputedStyle(el);
      for (const [prop, value, needs] of PROPS) {
        if (!needs(cs)) continue;
        let per = saved.get(el);
        if (!per) saved.set(el, (per = new Map()));
        if (!per.has(prop)) {
          per.set(prop, { value: el.style.getPropertyValue(prop), priority: el.style.getPropertyPriority(prop) });
        }
        el.style.setProperty(prop, value, "important");
      }
    }
  };

  apply();
  const timer = win.setInterval(apply, 150);
  return () => {
    win.clearInterval(timer);
    saved.forEach((per, el) => {
      per.forEach((s, prop) => {
        if (s.value) el.style.setProperty(prop, s.value, s.priority);
        else el.style.removeProperty(prop);
      });
    });
    saved.clear();
  };
}

/** Collect a hashed class from every Steam class module that exports `key`. */
export function resolveClasses(key: string): string[] {
  const out: string[] = [];
  for (const mod of classMap) {
    const v = (mod as Record<string, unknown>)[key];
    if (typeof v === "string" && v) out.push(v);
  }
  // Decky 4.0's classMap no longer lists every module (e.g. FocusRing); its static exports still resolve.
  const extra = (focusRingClasses as unknown as Record<string, unknown> | undefined)?.[key];
  if (typeof extra === "string" && extra && !out.includes(extra)) out.push(extra);
  return out;
}

/** Inject a <style> into the page; returns a remover. */
export function injectStyle(doc: Document, id: string, css: string): () => void {
  let el = doc.getElementById(id) as HTMLStyleElement | null;
  if (!el) {
    el = doc.createElement("style");
    el.id = id;
    doc.head.appendChild(el);
  }
  el.textContent = css;
  return () => el?.remove();
}

/** Hide Steam's global focus ring while the terminal page is mounted. */
export function hideFocusRing(doc: Document): () => void {
  const classes = resolveClasses("FocusRing");
  if (!classes.length) return () => {};
  return injectStyle(doc, "deck-terminal-focusring", classes.map((c) => `.${c}`).join(",") + " { display: none !important; }");
}

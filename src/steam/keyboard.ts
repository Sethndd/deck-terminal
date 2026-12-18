import { resolveClasses, injectStyle } from "./chrome";

/**
 * Steam draws its virtual keyboard in a flex column at the bottom of the screen. We make it float
 * over the terminal (it never resizes the terminal) pinned to the top or the bottom.
 *
 * Steam's CSS class names are hashed and, since the 2026 client, no longer exported by name, so the
 * keyboard is found by what it is instead: its root is a gamepad-nav element with `navID` "virtual
 * keyboard" (read from the React fiber). The old class lookup stays as a fallback for older clients.
 * Calling again with another position updates the same <style>, so the position can change between
 * openings.
 */

const ATTR = "data-dt-kb";
const NAV_ID = "virtual keyboard";

/** Class Steam's own CSS toggles while the manager reports the keyboard as showing (not hashed). */
const SHOWING_CLASS = "VirtualKeyboardVisible";

function fiberOf(el: Element): any {
  for (const k in el) if (k.startsWith("__reactFiber$")) return (el as any)[k];
  return null;
}

/** Element whose React owner (within a few wrapper levels) has the keyboard's navID. */
function findByNavId(doc: Document): HTMLElement | null {
  for (const el of doc.querySelectorAll("div")) {
    let f = fiberOf(el);
    for (let i = 0; f && i < 8; i++, f = f.return) {
      if (f.memoizedProps?.navID === NAV_ID) return el as HTMLElement;
    }
  }
  return null;
}

/**
 * The element to move: Steam wraps the keyboard in a div (blur backdrop + keyboard) unless it is
 * modal/standalone; the wrapper is the one that takes the space at the bottom of the screen.
 */
function wrapperOf(kb: HTMLElement): HTMLElement {
  const p = kb.parentElement;
  if (!p || p === kb.ownerDocument.body || p.children.length > 2) return kb;
  const a = kb.getBoundingClientRect();
  const b = p.getBoundingClientRect();
  return Math.abs(a.height - b.height) <= 2 && Math.abs(a.top - b.top) <= 2 ? p : kb;
}

/** True while Steam's keyboard is on screen. */
export function isKeyboardShown(doc: Document): boolean {
  if (doc.querySelector("." + SHOWING_CLASS)) return true;
  const marked = doc.querySelector(`[${ATTR}]`);
  if (marked && marked.getBoundingClientRect().height > 0) return true;
  const legacy = resolveClasses("VirtualKeyboardContainer").map((c) => "." + c);
  return legacy.length > 0 && [...doc.querySelectorAll(legacy.join(","))].some((e) => e.getBoundingClientRect().height > 0);
}

export function placeKeyboard(doc: Document, position: "top" | "bottom", insetTop: number, insetBottom: number): () => void {
  const edge = position === "top" ? `top: ${insetTop}px; bottom: auto;` : `bottom: ${insetBottom}px; top: auto;`;
  const legacy = resolveClasses("VirtualKeyboardContainer").map((c) => `div:has(> .${c})`);
  const css =
    [`[${ATTR}]`, ...legacy].join(",") +
    ` { position: fixed !important; ${edge} left: 0; right: 0; margin: 0; z-index: 7500 !important; }`;
  const undoCss = injectStyle(doc, "deck-terminal-kbpos", css);

  // The keyboard is mounted only while open: tag it each time it appears (cheap once it is tagged).
  const win = doc.defaultView ?? window;
  let warned = false;
  const tag = () => {
    if (doc.querySelector(`[${ATTR}]`) || !doc.querySelector("." + SHOWING_CLASS)) return;
    const kb = findByNavId(doc);
    if (kb) wrapperOf(kb).setAttribute(ATTR, "");
    else if (!warned && !resolveClasses("VirtualKeyboardContainer").length) {
      warned = true;
      console.warn("[deck-terminal] Steam keyboard element not found; it stays where Steam puts it");
    }
  };
  const timer = win.setInterval(tag, 100);
  return () => {
    win.clearInterval(timer);
    doc.querySelectorAll(`[${ATTR}]`).forEach((e) => e.removeAttribute(ATTR));
    undoCss();
  };
}

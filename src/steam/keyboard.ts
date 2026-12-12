import { resolveClasses, injectStyle } from "./chrome";

/**
 * Steam draws its virtual keyboard in a flex column at the bottom of the screen. We make it float
 * over the terminal (it never resizes the terminal) pinned to the top or the bottom. Class names are
 * hashed, so they are resolved at runtime. Calling again with another position updates the same
 * <style>, so the position can change between openings.
 */
export function placeKeyboard(doc: Document, position: "top" | "bottom", insetTop: number, insetBottom: number): () => void {
  const classes = resolveClasses("VirtualKeyboardContainer");
  if (!classes.length) {
    console.warn("[deck-terminal] VirtualKeyboardContainer class not found; keyboard stays where Steam puts it");
    return () => {};
  }
  const edge = position === "top" ? `top: ${insetTop}px; bottom: auto;` : `bottom: ${insetBottom}px; top: auto;`;
  const css =
    classes.map((c) => `div:has(> .${c})`).join(",") +
    ` { position: fixed !important; ${edge} left: 0; right: 0; margin: 0; z-index: 7500 !important; }`;
  return injectStyle(doc, "deck-terminal-kbpos", css);
}

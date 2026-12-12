import { resolveClasses, injectStyle } from "./chrome";

/**
 * Steam draws its virtual keyboard in a flex column at the bottom, covering the prompt. While the
 * terminal page is mounted, pin it to the top of the screen. Class names are hashed, so they are
 * resolved at runtime from Steam's class modules.
 */
export function pinKeyboardToTop(doc: Document, top: number): () => void {
  const classes = resolveClasses("VirtualKeyboardContainer");
  if (!classes.length) {
    console.warn("[deck-terminal] VirtualKeyboardContainer class not found; keyboard stays at the bottom");
    return () => {};
  }
  const css = classes
    .map((c) => `div:has(> .${c})`)
    .join(",") + ` { position: fixed !important; top: ${top}px; left: 0; right: 0; margin: 0; z-index: 7500 !important; }`;
  return injectStyle(doc, "deck-terminal-kbtop", css);
}

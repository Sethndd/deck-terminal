import type { Session } from "./store";

/**
 * Buffer-aware scrolling.
 *
 * Normal buffer (shell): xterm's own scrollback. Alternate buffer (Claude Code, less, vim): xterm has no
 * scrollback there and the app scrolls itself when it receives wheel input. The Deck has no pointer, so we
 * synthesize wheel events on xterm's screen element and let xterm encode them for whatever the app asked
 * for (mouse reports when tracking is on, arrow keys otherwise).
 */
const ALT_JUMP_LINES = 300;

function wheel(s: Session, lines: number): void {
  const el = s.term.element?.querySelector<HTMLElement>(".xterm-screen");
  const win = el?.ownerDocument.defaultView as (Window & typeof globalThis) | null | undefined;
  if (!el || !win) return;
  const r = el.getBoundingClientRect();
  const dir = lines < 0 ? -1 : 1;
  for (let i = 0; i < Math.max(1, Math.abs(lines)); i++) {
    el.dispatchEvent(
      new win.WheelEvent("wheel", {
        deltaY: dir,
        deltaMode: 1, // DOM_DELTA_LINE
        clientX: r.left + r.width / 2,
        clientY: r.top + r.height / 2,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
}

/**
 * The app scrolls itself when it asked for mouse input or runs in the alternate buffer. Mouse tracking is checked
 * too because xterm can be rebuilt from a truncated replay (e.g. after a Steam UI reload) that no longer contains
 * the app's "enter alternate screen" sequence: the buffer then reads "normal" while the app still draws full-screen.
 */
const inAlternate = (s: Session) => s.term.modes.mouseTrackingMode !== "none" || s.term.buffer.active.type === "alternate";

export function scrollSession(s: Session, lines: number): void {
  if (inAlternate(s)) wheel(s, lines);
  else s.term.scrollLines(lines);
}

export function scrollSessionTo(s: Session, where: "top" | "bottom"): void {
  if (inAlternate(s)) wheel(s, where === "top" ? -ALT_JUMP_LINES : ALT_JUMP_LINES);
  else if (where === "top") s.term.scrollToTop();
  else s.term.scrollToBottom();
}

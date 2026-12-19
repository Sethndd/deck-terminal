/**
 * Design tokens: the one place for colors, type sizes, spacing and stacking order used by our own UI
 * (settings, panel and in-terminal overlays). Steam's own components keep Steam's look; never use hashed Steam
 * class names here (go through `resolveClasses()` in steam/chrome.ts).
 *
 * The values mirror what the screens used before this module existed, so extracting them changes nothing visible.
 */

export const color = {
  accent: "#1a9fff",
  /** Text on top of the accent color. */
  onAccent: "#ffffff",
  text: "#ffffff",
  /** Secondary text is the primary color at reduced opacity (see `opacity`). */
  ink: "#10141b",
  /** Translucent card shown over the terminal (tab strip, exit hint). */
  overlay: "rgba(20,24,32,0.88)",
  /** Opaque-ish card that holds a whole message (first-run guide). */
  overlayCard: "rgba(20,26,38,0.97)",
  /** Dimmed backdrop behind a centered overlay. */
  scrimLight: "rgba(0,0,0,0.55)",
  scrimHeavy: "rgba(0,0,0,0.72)",
  line: "#8a93a6",
  lineDim: "#3a4150",
  keycap: "#e8ebf0",
  /** Resting background of a Steam button/row, for custom pieces that sit next to real buttons. */
  control: "#3c3e42",
} as const;

export const opacity = {
  muted: 0.75,
  faint: 0.55,
  disabled: 0.4,
} as const;

/** Font sizes in px. Overlays and settings text should not go below `small`. */
export const fontSize = {
  caption: 12,
  small: 13,
  body: 14,
  base: 15,
  /** Floating overlays are read at arm's length on a 7-inch screen: no smaller than this. */
  overlay: 16,
  overlayNote: 14,
  title: 22,
} as const;

/** How long a floating overlay takes to fade away once dismissed (ms; see `useFadeOut`). */
export const FADE_MS = 250;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { sm: 6, md: 10, lg: 14 } as const;

/** Stacking order inside the terminal page (the page itself sits at 7100). */
export const layer = {
  overlay: 8000,
  wheel: 8500,
  guide: 9000,
} as const;

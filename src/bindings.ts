import { Btn } from "./input/buttons";

/** What a button does on a short press (`tap`) and, optionally, when held for the global hold time (`hold`). */
export interface Binding {
  tap?: string;
  hold?: string;
}
export type Bindings = Record<string, Binding>;

export interface ButtonInfo {
  id: number;
  name: string;
  /** Verified to reach the page (see docs/STEAM_FACTS.md). */
  verified: boolean;
}

export const BUTTONS: ButtonInfo[] = [
  { id: Btn.A, name: "A", verified: true },
  { id: Btn.B, name: "B", verified: true },
  { id: Btn.X, name: "X", verified: true },
  { id: Btn.Y, name: "Y", verified: true },
  { id: Btn.L1, name: "L1", verified: true },
  { id: Btn.R1, name: "R1", verified: true },
  { id: Btn.L2, name: "L2", verified: true },
  { id: Btn.R2, name: "R2", verified: true },
  { id: Btn.UP, name: "D-pad Up", verified: true },
  { id: Btn.DOWN, name: "D-pad Down", verified: true },
  { id: Btn.LEFT, name: "D-pad Left", verified: true },
  { id: Btn.RIGHT, name: "D-pad Right", verified: true },
  { id: Btn.VIEW, name: "View", verified: true },
  { id: Btn.MENU, name: "Menu", verified: true },
  { id: Btn.L3, name: "L3", verified: true },
  { id: Btn.R3, name: "R3", verified: true },
];

export const buttonName = (id: number): string => BUTTONS.find((b) => b.id === id)?.name ?? `#${id}`;

export const DEFAULT_BINDINGS: Bindings = {
  [Btn.A]: { tap: "enter" },
  [Btn.B]: { tap: "escape", hold: "exit" },
  [Btn.X]: { tap: "backspace", hold: "keyboard" },
  [Btn.Y]: { tap: "space" },
  [Btn.L1]: { tap: "tab" },
  [Btn.R1]: { tap: "shift", hold: "ctrl_w" },
  [Btn.L2]: { tap: "wheel" },
  [Btn.R2]: { tap: "scroll_mode" },
  [Btn.UP]: { tap: "up" },
  [Btn.DOWN]: { tap: "down" },
  [Btn.LEFT]: { tap: "left" },
  [Btn.RIGHT]: { tap: "right" },
  [Btn.VIEW]: { tap: "ctrl_c" },
  [Btn.MENU]: { tap: "paste", hold: "copy" },
  [Btn.L3]: { tap: "steam" },
  [Btn.R3]: { tap: "steam" },
};

/** Defaults overlaid with the user's entries (a user entry replaces the whole binding of that button). */
export function resolveBindings(user: Bindings | undefined): Bindings {
  return { ...DEFAULT_BINDINGS, ...(user ?? {}) };
}

/** The button whose hold action is `action` (e.g. "exit"), for hints. */
export function buttonWithHold(b: Bindings, action: string): number | undefined {
  const hit = Object.entries(b).find(([, v]) => v.hold === action);
  return hit ? Number(hit[0]) : undefined;
}

/**
 * The button that sends Esc on a tap and leaves to Steam on hold (B by default) while the double-tap protection is on:
 * its single tap does nothing, two quick taps send Esc. Esc on any other button stays a single tap.
 */
export function doubleTapEscButton(b: Bindings, enabled: boolean): number | undefined {
  if (!enabled) return undefined;
  const hit = Object.entries(b).find(([, v]) => v.tap === "escape" && v.hold === "exit");
  return hit ? Number(hit[0]) : undefined;
}

/** Glyph token ("[L2]", "[UP]"...) for a button id, for GlyphText. */
export function glyphToken(id: number): string {
  const map: Record<number, string> = {
    [Btn.A]: "A", [Btn.B]: "B", [Btn.X]: "X", [Btn.Y]: "Y", [Btn.L1]: "L1", [Btn.R1]: "R1", [Btn.L2]: "L2", [Btn.R2]: "R2",
    [Btn.UP]: "UP", [Btn.DOWN]: "DOWN", [Btn.LEFT]: "LEFT", [Btn.RIGHT]: "RIGHT",
    [Btn.VIEW]: "VIEW", [Btn.MENU]: "MENU", [Btn.L3]: "L3", [Btn.R3]: "R3",
  };
  return map[id] ? `[${map[id]}]` : buttonName(id);
}

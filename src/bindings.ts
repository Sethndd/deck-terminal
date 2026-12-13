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
  /** Verified to reach the page (see docs/HANDOFF.md). */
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
  [Btn.R1]: { tap: "backspace" },
  [Btn.L2]: { tap: "wheel" },
  [Btn.R2]: { tap: "scroll_mode" },
  [Btn.UP]: { tap: "up" },
  [Btn.DOWN]: { tap: "down" },
  [Btn.LEFT]: { tap: "left" },
  [Btn.RIGHT]: { tap: "right" },
  [Btn.VIEW]: { tap: "ctrl_c" },
  [Btn.MENU]: { tap: "shift_tab" },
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

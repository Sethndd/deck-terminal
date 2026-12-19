import { appendConfig, getConfigRaw } from "./backend";
import type { HintPosition } from "./terminal/ExitHint";
import type { Bindings } from "./bindings";
import type { ThemeName } from "./themes";
import { Launcher, sanitizeLaunchers } from "./launchers";
import { QuickCommand, WheelDef, defaultWheels, wheelsFromLegacy } from "./quickCommands";

export interface Config {
  /** Command run by new terminals. Empty = login shell. */
  defaultCommand: string;
  /** Named commands offered by the menu next to "Add Terminal" in the Quick Access panel. */
  launchers: Launcher[];
  fontFamily: string;
  /** Optional CSS font-family typed by the user; wins over `fontFamily` when not empty. */
  fontFamilyCustom: string;
  fontSize: number;
  lineHeight: number;
  theme: ThemeName;
  cursorStyle: "block" | "bar" | "underline";
  cursorBlink: boolean;
  scrollback: number;
  /** Lines moved per scroll step (R2 + D-pad Up/Down). */
  scrollLines: number;
  insetTop: number;
  insetBottom: number;
  repeatDelay: number;
  repeatInterval: number;
  debugButtons: boolean;
  hintPosition: HintPosition;
  /** Where the tab strip (shown while switching terminals) sits. */
  tabStripPosition: HintPosition;
  /** Where Steam's keyboard opens by default; updated whenever X + D-pad picks one. */
  keyboardPosition: "top" | "bottom";
  /** How long a button must be held (ms) to trigger its hold action. Global, not per button. */
  holdMs: number;
  /** While the scroll-mode button is held, show the L1 / R1 glyphs at the ends of the tab strip as a reminder. */
  tabSwitchHint: boolean;
  /** Show Settings as the first tab (left of the terminals) when switching with R2 + L1/R1. */
  settingsTab: boolean;
  /** R2 + R1 on the last tab opens a new terminal. */
  newTerminalOnRight: boolean;
  /** The button that sends Esc and also has "leave to Steam" on hold (B by default) needs two quick taps for the Esc. */
  escDoubleTap: boolean;
  /** Quick-command wheels: show each entry's type (Text, Keys...) under its label. */
  wheelShowType: boolean;
  /** Seconds a closed terminal can still be restored (R2 + B) before it is destroyed; the toast lasts as long. */
  closeUndoSeconds: number;
  /** Copy a mouse selection to the system clipboard as soon as it is made. */
  copyOnSelect: boolean;
  /** The first-run quick guide has been dismissed. */
  tutorialSeen: boolean;
  /** Per-button overrides of the default bindings (see bindings.ts). */
  bindings: Bindings;
  /** The L2 quick-command wheels: named, reorderable and individually switchable (see quickCommands.ts). */
  wheels: WheelDef[];
  /** Order of the terminals in the panel, the tab strip and R2 + L1/R1 (ids; new terminals go last). */
  terminalOrder: string[];
  /** Default for text wheel entries: press Enter after them (an entry's own `submit` overrides it). */
  quickCommandsSubmit: boolean;
}

export const DEFAULT_CONFIG: Config = {
  defaultCommand: "",
  launchers: [],
  // Steam's browser sees fonts installed for the user (MesloLGS NF, if present); 'Deck Terminal Symbols' is the
  // bundled icon fallback (Nerd Fonts symbols subset) so prompts with Nerd Font icons work on any Deck.
  fontFamily: "'MesloLGS NF', 'DejaVu Sans Mono', 'Deck Terminal Symbols', monospace",
  fontFamilyCustom: "",
  fontSize: 14,
  lineHeight: 1,
  theme: "dark",
  cursorStyle: "block",
  cursorBlink: false,
  scrollback: 10000,
  scrollLines: 3,
  insetTop: 0,
  insetBottom: 0,
  repeatDelay: 400,
  repeatInterval: 33,
  debugButtons: false,
  hintPosition: "top-right",
  tabStripPosition: "top-center",
  keyboardPosition: "top",
  holdMs: 1000,
  bindings: {},
  settingsTab: true,
  tabSwitchHint: true,
  newTerminalOnRight: true,
  escDoubleTap: true,
  wheelShowType: true,
  closeUndoSeconds: 10,
  copyOnSelect: true,
  tutorialSeen: false,
  wheels: defaultWheels(),
  quickCommandsSubmit: true,
  terminalOrder: [],
};

let cached: Config = { ...DEFAULT_CONFIG };
const listeners = new Set<() => void>();

/** Be told whenever settings change (the terminals re-apply their options). */
export function subscribeConfig(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
const notify = () => listeners.forEach((fn) => fn());

export const currentConfig = (): Config => cached;

export async function loadConfig(): Promise<Config> {
  try {
    const stored = (await getConfigRaw()) as Partial<Config> & { bHoldMs?: number };
    cached = { ...DEFAULT_CONFIG, ...stored };
    cached.launchers = sanitizeLaunchers(stored.launchers);
    // Older configs kept one flat list of entries (8 per page); it is now a list of wheels.
    const legacy = (stored as { quickCommands?: QuickCommand[] }).quickCommands;
    if (!stored.wheels && Array.isArray(legacy) && legacy.length) cached.wheels = wheelsFromLegacy(legacy);
    // Older configs stored per-button hold times; the hold time is global now.
    if (stored.holdMs === undefined && stored.bHoldMs !== undefined) cached.holdMs = stored.bHoldMs;
    notify();
  } catch (e) {
    console.error("[deck-terminal] config load failed", e);
  }
  return cached;
}

/** Update one or more settings in memory and persist them (deep-merged by the backend). */
export function setConfigValue(patch: Partial<Config>): void {
  cached = { ...cached, ...patch };
  notify();
  appendConfig(patch as Record<string, unknown>).catch((e) => console.error("[deck-terminal] config save failed", e));
}

/** The font stack actually used by the terminal. */
export const effectiveFont = (c: Config): string => (c.fontFamilyCustom.trim() ? `${c.fontFamilyCustom.trim()}, 'Deck Terminal Symbols', monospace` : c.fontFamily);

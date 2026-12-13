import { appendConfig, getConfigRaw } from "./backend";
import type { HintPosition } from "./terminal/ExitHint";
import type { Bindings } from "./bindings";
import { DEFAULT_QUICK_COMMANDS, QuickCommand } from "./quickCommands";

export interface Config {
  /** Command run by new terminals. Empty = login shell. */
  defaultCommand: string;
  fontFamily: string;
  fontSize: number;
  insetTop: number;
  insetBottom: number;
  repeatDelay: number;
  repeatInterval: number;
  debugButtons: boolean;
  hintPosition: HintPosition;
  /** Where Steam's keyboard opens by default; updated whenever X + D-pad picks one. */
  keyboardPosition: "top" | "bottom";
  /** How long a button must be held (ms) to trigger its hold action. Global, not per button. */
  holdMs: number;
  /** Per-button overrides of the default bindings (see bindings.ts). */
  bindings: Bindings;
  /** Entries of the L2 wheel, 8 per page (slot order N, NE, E, SE, S, SW, W, NW). */
  quickCommands: QuickCommand[];
}

export const DEFAULT_CONFIG: Config = {
  defaultCommand: "",
  fontFamily: "'DejaVu Sans Mono', monospace",
  fontSize: 14,
  insetTop: 0,
  insetBottom: 0,
  repeatDelay: 400,
  repeatInterval: 33,
  debugButtons: false,
  hintPosition: "top-right",
  keyboardPosition: "top",
  holdMs: 1000,
  bindings: {},
  quickCommands: DEFAULT_QUICK_COMMANDS,
};

let cached: Config = { ...DEFAULT_CONFIG };

export const currentConfig = (): Config => cached;

export async function loadConfig(): Promise<Config> {
  try {
    const stored = (await getConfigRaw()) as Partial<Config> & { bHoldMs?: number };
    cached = { ...DEFAULT_CONFIG, ...stored };
    // Older configs stored per-button hold times; the hold time is global now.
    if (stored.holdMs === undefined && stored.bHoldMs !== undefined) cached.holdMs = stored.bHoldMs;
  } catch (e) {
    console.error("[deck-terminal] config load failed", e);
  }
  return cached;
}

/** Update one or more settings in memory and persist them (deep-merged by the backend). */
export function setConfigValue(patch: Partial<Config>): void {
  cached = { ...cached, ...patch };
  appendConfig(patch as Record<string, unknown>).catch((e) => console.error("[deck-terminal] config save failed", e));
}

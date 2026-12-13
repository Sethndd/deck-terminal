import { appendConfig, getConfigRaw } from "./backend";
import type { HintPosition } from "./terminal/ExitHint";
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
  /** How long X / B must be held (ms). */
  xHoldMs: number;
  bHoldMs: number;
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
  xHoldMs: 1000,
  bHoldMs: 1000,
  quickCommands: DEFAULT_QUICK_COMMANDS,
};

let cached: Config = { ...DEFAULT_CONFIG };

export const currentConfig = (): Config => cached;

export async function loadConfig(): Promise<Config> {
  try {
    cached = { ...DEFAULT_CONFIG, ...((await getConfigRaw()) as Partial<Config>) };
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

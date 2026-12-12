import { getConfigRaw } from "./backend";
import type { HintPosition } from "./terminal/ExitHint";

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

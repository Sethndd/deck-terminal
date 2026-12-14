/** Quick-command wheel entries. Stored in config.json as `quickCommands` (typed in src/config.ts). */

export type QuickCommand =
  | { kind: "text"; label: string; text: string; submit?: boolean }
  | { kind: "keys"; label: string; keys: KeyName };

export type KeyName =
  | "shift+tab" | "ctrl+c" | "ctrl+d" | "ctrl+l" | "esc" | "esc esc"
  | "home" | "end" | "pgup" | "pgdn" | "tab" | "enter";

export const KEY_SEQUENCES: Record<KeyName, string> = {
  "shift+tab": "\x1b[Z",
  "ctrl+c": "\x03",
  "ctrl+d": "\x04",
  "ctrl+l": "\x0c",
  esc: "\x1b",
  "esc esc": "\x1b\x1b",
  home: "\x1b[H",
  end: "\x1b[F",
  pgup: "\x1b[5~",
  pgdn: "\x1b[6~",
  tab: "\t",
  enter: "\r",
};

const text = (label: string, t: string = label, submit = true): QuickCommand => ({ kind: "text", label, text: t, submit });
const keys = (label: string, k: KeyName): QuickCommand => ({ kind: "keys", label, keys: k });

/** 8 entries per wheel page, in slot order: N, NE, E, SE, S, SW, W, NW. */
export const DEFAULT_QUICK_COMMANDS: QuickCommand[] = [
  // Page 1: most used
  keys("Ctrl+C", "ctrl+c"),
  keys("Shift+Tab", "shift+tab"),
  keys("Esc Esc", "esc esc"),
  text("claude"),
  text("/clear"),
  text("/compact"),
  text("claude --continue"),
  text("/resume"),
  // Page 2
  text("claude --resume"),
  text("/model"),
  text("/help"),
  keys("Ctrl+D", "ctrl+d"),
  keys("Ctrl+L", "ctrl+l"),
  keys("Home", "home"),
  keys("End", "end"),
  keys("Tab", "tab"),
  // Page 3
  keys("PgUp", "pgup"),
  keys("PgDn", "pgdn"),
  text("ls -la"),
  text("cd ~"),
  text("git status"),
  text("git diff"),
];

export const SLOTS = 8;

export const pageCount = (entries: QuickCommand[]): number => Math.max(1, Math.ceil(entries.length / SLOTS));

/** Entries of one page, always SLOTS long (holes are null). */
export function pageSlots(entries: QuickCommand[], page: number): Array<QuickCommand | null> {
  return Array.from({ length: SLOTS }, (_, i) => entries[page * SLOTS + i] ?? null);
}

/** What to send for an entry. `insertOnly` leaves out the final Enter. */
export function payloadFor(c: QuickCommand, insertOnly: boolean): string {
  if (c.kind === "keys") return KEY_SEQUENCES[c.keys] ?? "";
  return c.text + (c.submit && !insertOnly ? "\r" : "");
}

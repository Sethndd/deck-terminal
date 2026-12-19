/**
 * Quick-command wheels. Stored in config.json as `wheels` (typed in src/config.ts).
 * A wheel is a named set of 8 slots; wheels can be turned on/off and reordered, and L1/R1 flip between the
 * wheels that are on, in order.
 */
import { KeyLike, translateKey } from "./input/keys";
import { t } from "./i18n";

export type QuickCommand =
  /** `submit`: press Enter after the text. Undefined = follow the global `quickCommandsSubmit` setting. */
  | { kind: "text"; label: string; text: string; submit?: boolean }
  /** A fixed preset (the original key list). Kept so existing entries keep working; the editor converts them to chords. */
  | { kind: "keys"; label: string; keys: KeyName }
  /** Any key with optional Ctrl/Alt/Shift. `key` is a DOM key name ("z", "Enter", "ArrowUp", "F5") or "EscEsc". */
  | { kind: "chord"; label: string; key: string; ctrl?: boolean; alt?: boolean; shift?: boolean };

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

/** Base keys offered by the chord editor, as [DOM key name, label]. */
export const CHORD_KEYS: Array<[string, string]> = [
  ..."abcdefghijklmnopqrstuvwxyz".split("").map((c): [string, string] => [c, c.toUpperCase()]),
  ..."0123456789".split("").map((c): [string, string] => [c, c]),
  ...Array.from({ length: 12 }, (_, i): [string, string] => [`F${i + 1}`, `F${i + 1}`]),
  ["Enter", "Enter"], ["Escape", "Esc"], ["EscEsc", "Esc Esc"], ["Tab", "Tab"], ["Backspace", "Backspace"],
  ["Delete", "Delete"], ["Insert", "Insert"], [" ", "Space"],
  ["ArrowUp", "↑"], ["ArrowDown", "↓"], ["ArrowLeft", "←"], ["ArrowRight", "→"],
  ["Home", "Home"], ["End", "End"], ["PageUp", "PgUp"], ["PageDown", "PgDn"],
  ..."[]\\/-=;',.`".split("").map((c): [string, string] => [c, c]),
];

/** "Ctrl+Z", "Alt+B", "Esc Esc"... */
export function chordName(c: { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean }): string {
  const base = CHORD_KEYS.find(([k]) => k === c.key)?.[1] ?? c.key;
  return [c.ctrl && "Ctrl", c.alt && "Alt", c.shift && "Shift", base].filter(Boolean).join("+");
}

/** The bytes a chord sends. Arrows use the normal (not application) cursor form. */
export function chordBytes(c: { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean }): string {
  if (c.key === "EscEsc") return "\x1b\x1b";
  const isLetter = c.key.length === 1 && c.key.toLowerCase() !== c.key.toUpperCase();
  const ev: KeyLike = {
    key: c.shift && isLetter && !c.ctrl ? c.key.toUpperCase() : c.key,
    ctrlKey: !!c.ctrl, altKey: !!c.alt, shiftKey: !!c.shift, metaKey: false,
  };
  return translateKey(ev, false) ?? "";
}

/** The chord equivalent of a preset key, so the editor can show every key entry the same way. */
export function presetToChord(k: KeyName): { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean } {
  switch (k) {
    case "shift+tab": return { key: "Tab", shift: true };
    case "ctrl+c": return { key: "c", ctrl: true };
    case "ctrl+d": return { key: "d", ctrl: true };
    case "ctrl+l": return { key: "l", ctrl: true };
    case "esc": return { key: "Escape" };
    case "esc esc": return { key: "EscEsc" };
    case "home": return { key: "Home" };
    case "end": return { key: "End" };
    case "pgup": return { key: "PageUp" };
    case "pgdn": return { key: "PageDown" };
    case "tab": return { key: "Tab" };
    case "enter": return { key: "Enter" };
  }
}

/** Slots per wheel, in order: N, NE, E, SE, S, SW, W, NW. */
export const SLOTS = 8;

export interface WheelDef {
  id: string;
  name: string;
  /** Turned-off wheels stay saved but are skipped by the L2 wheel. */
  enabled: boolean;
  /** Always SLOTS long; null = empty slot. */
  slots: Array<QuickCommand | null>;
}

const text = (label: string, t: string = label): QuickCommand => ({ kind: "text", label, text: t });
const keys = (label: string, k: KeyName): QuickCommand => ({ kind: "keys", label, keys: k });
const chord = (key: string, mods: { ctrl?: boolean; alt?: boolean; shift?: boolean } = {}): QuickCommand => ({ kind: "chord", label: chordName({ key, ...mods }), key, ...mods });

/** Pads or trims a list of entries to exactly SLOTS. */
export const toSlots = (entries: Array<QuickCommand | null>): Array<QuickCommand | null> =>
  Array.from({ length: SLOTS }, (_, i) => entries[i] ?? null);

export const newId = (): string => Math.random().toString(36).slice(2, 10);

export const newWheel = (name: string, entries: Array<QuickCommand | null> = []): WheelDef => ({
  id: newId(), name, enabled: true, slots: toSlots(entries),
});

/**
 * One theme per wheel. The cardinals (N, E, S, W) hold the most used entries. These are the maintainer's own wheels,
 * so a few keys (Ctrl+C, Shift+Tab) are on a wheel as well as on a button. Slash commands were checked against the
 * Claude Code commands reference. Entries that start Claude Code are labelled "CC ..." so they read at a glance.
 */
export function defaultWheels(): WheelDef[] {
  return [
    {
      id: "claude", name: t("wheel.name.claude"), enabled: true,
      slots: toSlots([
        text("/clear"), text("/rewind"), text("/exit"), text("/rc"),
        text("/resume"), text("/usage"), text("/model"), text("/help"),
      ]),
    },
    {
      id: "shell", name: t("wheel.name.shell"), enabled: true,
      slots: toSlots([
        text("CC", "claude"), text("CC continue", "claude --continue"), text("CC resume", "claude --resume"), text("git status"),
        text("git diff"), text("ls -la"), chord("Tab", { shift: true }), text("cd ~"),
      ]),
    },
    {
      id: "keys", name: t("wheel.name.keys"), enabled: true,
      slots: toSlots([
        keys("PgUp", "pgup"), keys("Esc Esc", "esc esc"), keys("End", "end"), keys("Ctrl+D", "ctrl+d"),
        keys("PgDn", "pgdn"), chord("c", { ctrl: true }), keys("Home", "home"), chord("v", { ctrl: true }),
      ]),
    },
  ];
}

/** Converts the old flat `quickCommands` list (8 entries per page) into wheels. */
export function wheelsFromLegacy(list: QuickCommand[]): WheelDef[] {
  const out: WheelDef[] = [];
  for (let i = 0; i < list.length; i += SLOTS) {
    out.push(newWheel(`${t("cmd.wheelNew")} ${out.length + 1}`, list.slice(i, i + SLOTS)));
  }
  return out.length ? out : defaultWheels();
}

/** The wheels L1/R1 flip between, in order. */
export const activeWheels = (wheels: WheelDef[]): WheelDef[] => wheels.filter((w) => w.enabled);

/** Wheels that are on first (in L1/R1 order), then the ones that are off; stable inside each block. */
export const partitionWheels = (list: WheelDef[]): WheelDef[] => [...list.filter((w) => w.enabled), ...list.filter((w) => !w.enabled)];

/** At least one wheel always stays on, otherwise L2 would open nothing: turning the last one off is not allowed. */
export const canTurnOffWheel = (list: WheelDef[], id: string): boolean => list.some((w) => w.id !== id && w.enabled);

/** A copy of `list` with wheel `id` moved to index `to`; unchanged when the move is invalid or crosses the on/off boundary. */
export function moveWheel(list: WheelDef[], id: string, to: number): WheelDef[] {
  const out = [...list];
  const from = out.findIndex((w) => w.id === id);
  if (from < 0 || to < 0 || to >= out.length || to === from || out[from].enabled !== out[to].enabled) return list;
  const [w] = out.splice(from, 1);
  out.splice(to, 0, w);
  return out;
}

/** What kind of entry this is, as the wheel names it under the label. */
export function entryTypeKey(c: QuickCommand): "wheel.type.text" | "wheel.type.keys" | "wheel.type.textKeys" {
  if (c.kind !== "text") return "wheel.type.keys";
  return hasKeyTokens(c.text) ? "wheel.type.textKeys" : "wheel.type.text";
}

/** A copy of `slots` with the entry at `from` moved to index `to` (the ones in between shift; one step is a swap). */
export function moveSlot<T>(slots: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= slots.length || to >= slots.length) return slots;
  const out = [...slots];
  const [x] = out.splice(from, 1);
  out.splice(to, 0, x);
  return out;
}

/**
 * Whether an entry is followed by Enter. Text entries use their own `submit` or else the global default;
 * `flip` (X held while releasing the wheel) does the opposite once.
 */
export function submits(c: QuickCommand, flip: boolean, submitDefault: boolean): boolean {
  return c.kind === "text" && ((c.submit ?? submitDefault) !== flip);
}

// ---- keys inside text: "git status{enter}", "{ctrl+z}", "{alt+b}", "{f5}" -----------------------------------
const KEY_NAMES: Record<string, string> = {
  enter: "Enter", return: "Enter", esc: "Escape", escape: "Escape", tab: "Tab", space: " ", backspace: "Backspace", bs: "Backspace",
  delete: "Delete", del: "Delete", insert: "Insert", ins: "Insert", up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft",
  right: "ArrowRight", home: "Home", end: "End", pgup: "PageUp", pageup: "PageUp", pgdn: "PageDown", pagedown: "PageDown",
  escesc: "EscEsc",
};
const TOKEN = /\{([^{}]+)\}/g;

/**
 * The chord named by the inside of a `{...}` token, or undefined when it is not one. Modifiers are ctrl, alt, shift joined
 * with "+". Named keys (enter, esc, up, f5...) are valid alone; a single letter, digit or symbol only counts with a modifier,
 * so ordinary text such as `{1}` or Go's `{{.Name}}` is left alone.
 */
export function parseKeyToken(inner: string): { key: string; ctrl?: boolean; alt?: boolean; shift?: boolean } | undefined {
  const parts = inner.trim().toLowerCase().split("+");
  const name = parts.pop() ?? "";
  const mods = new Set(parts);
  if (![...mods].every((m) => m === "ctrl" || m === "alt" || m === "shift")) return undefined;
  const fn = /^f([1-9]|1[0-2])$/.exec(name);
  let key: string | undefined = KEY_NAMES[name] ?? (fn ? `F${fn[1]}` : undefined);
  if (!key && mods.size > 0 && name.length === 1 && CHORD_KEYS.some(([k]) => k === name)) key = name;
  if (!key) return undefined;
  return { key, ...(mods.has("ctrl") && { ctrl: true }), ...(mods.has("alt") && { alt: true }), ...(mods.has("shift") && { shift: true }) };
}

/** Tokens offered by the editor's "insert a key" list: [token, label] pairs in groups (titles are i18n keys). */
export function keyTokenGroups(): Array<{ title: "group.Keys" | "group.Function" | "cmd.insert.ctrl" | "cmd.insert.alt"; items: Array<[string, string]> }> {
  const letters = "abcdefghijklmnopqrstuvwxyz".split("");
  return [
    {
      title: "group.Keys",
      items: [
        ["{enter}", "Enter"], ["{esc}", "Esc"], ["{tab}", "Tab"], ["{space}", "Space"], ["{backspace}", "Backspace"], ["{delete}", "Delete"],
        ["{up}", "↑"], ["{down}", "↓"], ["{left}", "←"], ["{right}", "→"], ["{home}", "Home"], ["{end}", "End"],
        ["{pgup}", "Page Up"], ["{pgdn}", "Page Down"], ["{insert}", "Insert"], ["{escesc}", "Esc Esc"],
      ],
    },
    { title: "group.Function", items: Array.from({ length: 12 }, (_, i): [string, string] => [`{f${i + 1}}`, `F${i + 1}`]) },
    { title: "cmd.insert.ctrl", items: letters.map((l): [string, string] => [`{ctrl+${l}}`, `Ctrl+${l.toUpperCase()}`]) },
    { title: "cmd.insert.alt", items: letters.map((l): [string, string] => [`{alt+${l}}`, `Alt+${l.toUpperCase()}`]) },
  ];
}

/** Whether a text entry contains at least one key token. */
export const hasKeyTokens = (text: string): boolean => [...text.matchAll(TOKEN)].some((m) => parseKeyToken(m[1]) !== undefined);

/** The bytes for a text entry: key tokens become their key's bytes, everything else is sent as typed. */
export const expandKeyTokens = (text: string): string =>
  text.replace(TOKEN, (whole, inner: string) => {
    const chord = parseKeyToken(inner);
    return chord ? chordBytes(chord) : whole;
  });

/** One step of sending an entry: either text as a (bracketed) paste, or raw bytes. */
export type EntryOutput = { paste: string } | { send: string };

/**
 * The steps that send an entry, in order. Multi-line text (without key tokens) is pasted so a shell keeps the lines together
 * instead of running each one, and its Enter is sent as a separate step: inside a bracketed paste a "\r" is only text, so it
 * would never run the pasted lines.
 */
export function entryOutput(c: QuickCommand, flip: boolean, submitDefault: boolean): EntryOutput[] {
  if (c.kind === "text" && c.text.includes("\n") && !hasKeyTokens(c.text)) {
    return [{ paste: c.text }, ...(submits(c, flip, submitDefault) ? [{ send: "\r" }] : [])];
  }
  const data = payloadFor(c, flip, submitDefault);
  return data ? [{ send: data }] : [];
}

/** What to send for an entry. */
export function payloadFor(c: QuickCommand, flip: boolean, submitDefault: boolean): string {
  if (c.kind === "keys") return KEY_SEQUENCES[c.keys] ?? "";
  if (c.kind === "chord") return chordBytes(c);
  return expandKeyTokens(c.text) + (submits(c, flip, submitDefault) ? "\r" : "");
}

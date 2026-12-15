/** Translate DOM KeyboardEvents into the byte sequences a terminal expects (xterm-style). */

/** The parts of a KeyboardEvent the translation needs (so wheel entries can reuse it without a DOM event). */
export type KeyLike = Pick<KeyboardEvent, "key" | "shiftKey" | "altKey" | "ctrlKey" | "metaKey">;

const CSI_TILDE: Record<string, number> = { Insert: 2, Delete: 3, PageUp: 5, PageDown: 6 };
const FKEYS: Record<string, string> = {
  F1: "P", F2: "Q", F3: "R", F4: "S",
};
const FKEY_TILDE: Record<string, number> = {
  F5: 15, F6: 17, F7: 18, F8: 19, F9: 20, F10: 21, F11: 23, F12: 24,
};

function modParam(e: KeyLike): number {
  return 1 + (e.shiftKey ? 1 : 0) + (e.altKey ? 2 : 0) + (e.ctrlKey ? 4 : 0) + (e.metaKey ? 8 : 0);
}

function ctrlChar(ch: string): string | null {
  const c = ch.toLowerCase();
  if (c >= "a" && c <= "z") return String.fromCharCode(c.charCodeAt(0) - 96);
  switch (ch) {
    case " ": case "@": case "2": return "\x00";
    case "[": case "3": return "\x1b";
    case "\\": case "4": return "\x1c";
    case "]": case "5": return "\x1d";
    case "^": case "6": return "\x1e";
    case "_": case "-": case "7": return "\x1f";
    case "?": case "8": return "\x7f";
  }
  return null;
}

/** Returns the sequence to send, or null if the event should not be handled as terminal input. */
export function translateKey(e: KeyLike, appCursor: boolean): string | null {
  const { key } = e;
  const mod = modParam(e);
  const hasMod = mod > 1;
  if (e.metaKey) return null;

  // Printable characters (one grapheme / code point).
  if ([...key].length === 1) {
    if (e.ctrlKey) {
      const c = ctrlChar(key);
      if (c === null) return null;
      return (e.altKey ? "\x1b" : "") + c;
    }
    return (e.altKey ? "\x1b" : "") + key;
  }

  const csi = (final: string) => (hasMod ? `\x1b[1;${mod}${final}` : (appCursor ? "\x1bO" : "\x1b[") + final);
  switch (key) {
    case "Enter": return (e.altKey ? "\x1b" : "") + "\r";
    case "Backspace": return (e.altKey ? "\x1b" : "") + (e.ctrlKey ? "\x08" : "\x7f");
    case "Tab": return e.shiftKey ? "\x1b[Z" : "\t";
    case "Escape": return "\x1b";
    case "ArrowUp": return csi("A");
    case "ArrowDown": return csi("B");
    case "ArrowRight": return csi("C");
    case "ArrowLeft": return csi("D");
    case "Home": return csi("H");
    case "End": return csi("F");
  }
  if (key in CSI_TILDE) return `\x1b[${CSI_TILDE[key]}${hasMod ? ";" + mod : ""}~`;
  if (key in FKEYS) return hasMod ? `\x1b[1;${mod}${FKEYS[key]}` : `\x1bO${FKEYS[key]}`;
  if (key in FKEY_TILDE) return `\x1b[${FKEY_TILDE[key]}${hasMod ? ";" + mod : ""}~`;
  return null; // Shift/Ctrl/Alt alone, media keys, IME "Process", etc.
}

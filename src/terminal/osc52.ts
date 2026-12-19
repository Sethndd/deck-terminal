/**
 * OSC 52 ("set clipboard"): `ESC ] 52 ; <targets> ; <base64> BEL`. Apps that select text on their own because they
 * asked for mouse events (Claude Code, tmux, vim) copy this way. xterm.js ignores it unless told to handle it.
 *
 * Only writes are honoured. A read request (`?`) is never answered: that would hand the clipboard to any program
 * running in the terminal.
 */
export function decodeOsc52(data: string): string | null {
  const cut = data.indexOf(";");
  if (cut < 0) return null;
  const payload = data.slice(cut + 1).trim();
  if (!payload || payload === "?") return null;
  try {
    const bin = atob(payload);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes) || null;
  } catch {
    return null; // not valid base64 / not UTF-8
  }
}

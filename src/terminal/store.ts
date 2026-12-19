import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { Unicode11Addon } from "@xterm/addon-unicode11";
import { addEventListener, removeEventListener } from "@decky/api";
import { restartTerminal, resizeTerminal, sendInput, subscribeTerminal, unsubscribeTerminal } from "../backend";
import { currentConfig, effectiveFont, subscribeConfig } from "../config";
import { THEMES } from "../themes";
import { copySelection, copyText } from "./clipboard";
import { decodeOsc52 } from "./osc52";

/**
 * Module-level store: each xterm instance lives here, keyed by terminal id. The route page only
 * attaches/detaches `session.host`, so leaving and re-entering keeps the exact scrollback.
 * The backend buffer is replayed only when a session is first created (e.g. after a Steam UI reload).
 */
export interface Session {
  id: string;
  term: Terminal;
  fit: FitAddon;
  host: HTMLDivElement;
  title: string;
  alive: boolean;
  exitCode: number | null;
  gotOutput: boolean;
  opened: boolean;
  /** Called when title/alive changes so the UI can refresh. */
  listeners: Set<() => void>;
  dispose: () => void;
}

const sessions = new Map<string, Session>();
// Debug handle: inspect from CDP in SharedJSContext (`__deckTerminal.sessions`).
(globalThis as any).__deckTerminal = { ...(globalThis as any).__deckTerminal, sessions };

export function getSession(id: string): Session {
  const existing = sessions.get(id);
  if (existing) return existing;

  const cfg = currentConfig();
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;inset:0;overflow:hidden;";
  const term = new Terminal({
    fontFamily: effectiveFont(cfg),
    fontSize: cfg.fontSize,
    lineHeight: cfg.lineHeight,
    scrollback: cfg.scrollback,
    cursorBlink: cfg.cursorBlink,
    cursorStyle: cfg.cursorStyle,
    // xterm is never DOM-focused here (gamepad focus), so it would draw only the thin "outline" cursor.
    cursorInactiveStyle: cfg.cursorStyle,
    allowProposedApi: true,
    theme: THEMES[cfg.theme]?.colors ?? THEMES.dark.colors,
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  // xterm counts emoji as one cell (Unicode 6) while TUIs such as Claude Code lay them out as two, so a status line with
  // emoji drifted and left garbage whenever part of the row was redrawn. Unicode 11 widths match what those programs assume.
  term.loadAddon(new Unicode11Addon());
  term.unicode.activeVersion = "11";
  const s: Session = {
    id,
    term,
    fit,
    host,
    title: "",
    alive: true,
    exitCode: null,
    gotOutput: false,
    opened: false,
    listeners: new Set(),
    dispose: () => {},
  };
  const notify = () => s.listeners.forEach((fn) => fn());

  // Events can arrive before the subscribe reply is processed: hold them until the replay is written.
  let ready = false;
  const pending: Array<() => void> = [];
  const run = (fn: () => void) => (ready ? fn() : pending.push(fn));

  const onOutput = (text: string) =>
    run(() => {
      s.gotOutput = true;
      term.write(text);
    });
  const onTitle = (title: string) =>
    run(() => {
      s.title = title;
      notify();
    });
  const onExit = (code: number) =>
    run(() => {
      s.alive = false;
      s.exitCode = code;
      term.write(`\r\n\x1b[2m[process exited with code ${code}]\x1b[0m\r\n`);
      notify();
    });
  const evOut = `terminal_output#${id}`;
  const evTitle = `terminal_title#${id}`;
  const evExit = `terminal_exit#${id}`;
  addEventListener(evOut, onOutput);
  addEventListener(evTitle, onTitle);
  addEventListener(evExit, onExit);

  const dataSub = term.onData((d) => {
    if (s.alive) sendInput(id, d);
  });
  const resizeSub = term.onResize(({ rows, cols }) => resizeTerminal(id, rows, cols));

  subscribeTerminal(id)
    .then((info) => {
      s.title = info.title;
      s.alive = info.alive;
      s.exitCode = info.exit_code;
      if (info.buffer) {
        s.gotOutput = true;
        term.write(info.buffer);
      }
      ready = true;
      pending.splice(0).forEach((fn) => fn());
      notify();
    })
    .catch((e) => {
      console.error("[deck-terminal] subscribe failed", e);
      ready = true;
      pending.splice(0).forEach((fn) => fn());
    });

  s.dispose = () => {
    removeEventListener(evOut, onOutput);
    removeEventListener(evTitle, onTitle);
    removeEventListener(evExit, onExit);
    dataSub.dispose();
    resizeSub.dispose();
    unsubscribeTerminal(id).catch(() => {});
    term.dispose();
    host.remove();
  };
  sessions.set(id, s);
  return s;
}

/**
 * xterm must be opened once its host is inside the page's own document (not SharedJSContext's),
 * so it binds to the right window for rAF, measurements and events.
 */
export function ensureOpen(s: Session): void {
  if (!s.opened) {
    s.term.open(s.host);
    s.opened = true;
    showCursor(s.term);
    wireClipboard(s);
  }
}

/**
 * Mouse-driven clipboard (Steam button + right trackpad gives a cursor; R2 = left click; Steam sends no right click here,
 * so pasting is a button: the `paste` action). A finished selection is copied, and so is an app's own OSC 52 copy. The copy
 * waits for the drag to settle, since the selection changes on every mouse move.
 */
function wireClipboard(s: Session): void {
  const win = s.host.ownerDocument.defaultView ?? window;
  let timer: number | undefined;
  const sub = s.term.onSelectionChange(() => {
    win.clearTimeout(timer);
    if (!currentConfig().copyOnSelect || !s.term.hasSelection()) return;
    timer = win.setTimeout(() => void copySelection(s.term), 200);
  });
  // Apps that select on their own (they asked for mouse events: Claude Code, for one) copy with OSC 52. Same switch
  // as copy on select: it is the same "a selection finished, copy it" behaviour.
  const osc = s.term.parser.registerOscHandler(52, (data) => {
    const text = currentConfig().copyOnSelect ? decodeOsc52(data) : null;
    if (text) void copyText(s.term, text);
    return true; // handled either way: never echo it or answer a read request
  });
  const prev = s.dispose;
  s.dispose = () => {
    win.clearTimeout(timer);
    sub.dispose();
    osc.dispose();
    prev();
  };
}

/**
 * xterm draws no cursor until its core marks it "initialized", which normally happens on DOM focus or
 * when a program switches to the alternate screen (why Claude Code shows one and a plain shell never did).
 * Our xterm is never DOM-focused (gamepad focus), so mark it ourselves. The same goes for blinking: the DOM renderer only
 * animates the cursor (`xterm-cursor-blink` under `.xterm-focus`) while xterm believes it has focus, so it is told it
 * does. Internal fields: guarded.
 */
function showCursor(term: Terminal): void {
  const core = (term as any)._core;
  if (core?.coreService && "isCursorInitialized" in core.coreService) core.coreService.isCursorInitialized = true;
  const browser = core?._coreBrowserService;
  if (browser && "isFocused" in browser) Object.defineProperty(browser, "isFocused", { get: () => true, configurable: true });
  core?._renderService?.handleFocus?.(); // adds `.xterm-focus` to the rows and redraws
  term.refresh(0, term.rows - 1);
}

/** Push the current appearance settings into a live terminal. */
export function applyOptions(s: Session): void {
  const c = currentConfig();
  const o = s.term.options;
  o.fontFamily = effectiveFont(c);
  o.fontSize = c.fontSize;
  o.lineHeight = c.lineHeight;
  o.scrollback = c.scrollback;
  o.cursorBlink = c.cursorBlink;
  o.cursorStyle = c.cursorStyle;
  o.cursorInactiveStyle = c.cursorStyle;
  o.theme = THEMES[c.theme]?.colors ?? THEMES.dark.colors;
  refit(s);
}

// Settings changes show up in every open terminal immediately.
subscribeConfig(() => sessions.forEach(applyOptions));

/** Start an exited terminal's process again (same as pressing A inside its page): clears the screen and marks it alive. */
export async function restartSession(id: string): Promise<void> {
  const s = sessions.get(id);
  if (s) {
    s.term.reset();
    s.alive = true;
    s.exitCode = null;
    s.listeners.forEach((fn) => fn());
  }
  await restartTerminal(id);
}

export function dropSession(id: string): void {
  const s = sessions.get(id);
  if (s) {
    s.dispose();
    sessions.delete(id);
  }
}

export function disposeAllSessions(): void {
  sessions.forEach((s) => s.dispose());
  sessions.clear();
}

/** Fit to the host size, then make sure the pty knows even if the grid did not change. */
export function refit(s: Session): void {
  if (!s.opened) return;
  try {
    s.fit.fit();
  } catch {
    /* host not laid out yet */
  }
}

/** Force a SIGWINCH (cols-1 then cols) when nothing was drawn, so the shell repaints its prompt. */
export function nudge(s: Session): void {
  const { rows, cols } = s.term;
  if (!s.opened || cols < 2) return;
  resizeTerminal(s.id, rows, cols - 1).then(() => resizeTerminal(s.id, rows, cols));
}

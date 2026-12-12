import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { addEventListener, removeEventListener } from "@decky/api";
import { resizeTerminal, sendInput, subscribeTerminal, unsubscribeTerminal } from "../backend";
import { currentConfig } from "../config";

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
  /** Called when title/alive changes so the UI can refresh. */
  listeners: Set<() => void>;
  dispose: () => void;
}

const sessions = new Map<string, Session>();

const THEME = {
  background: "#000000",
  foreground: "#e6e6e6",
  cursor: "#e6e6e6",
};

export function getSession(id: string): Session {
  const existing = sessions.get(id);
  if (existing) return existing;

  const cfg = currentConfig();
  const host = document.createElement("div");
  host.style.cssText = "position:absolute;inset:0;overflow:hidden;";
  const term = new Terminal({
    fontFamily: cfg.fontFamily,
    fontSize: cfg.fontSize,
    scrollback: 10000,
    cursorBlink: false,
    allowProposedApi: true,
    theme: THEME,
  });
  const fit = new FitAddon();
  term.loadAddon(fit);
  term.open(host);

  const s: Session = {
    id,
    term,
    fit,
    host,
    title: "",
    alive: true,
    exitCode: null,
    gotOutput: false,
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
  try {
    s.fit.fit();
  } catch {
    /* host not laid out yet */
  }
}

/** Force a SIGWINCH (cols-1 then cols) when nothing was drawn, so the shell repaints its prompt. */
export function nudge(s: Session): void {
  const { rows, cols } = s.term;
  if (cols < 2) return;
  resizeTerminal(s.id, rows, cols - 1).then(() => resizeTerminal(s.id, rows, cols));
}

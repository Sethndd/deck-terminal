import type { Terminal } from "@xterm/xterm";
import { Btn } from "./buttons";
import { currentConfig } from "../config";

/**
 * Controller -> terminal input. Auto-repeat is done here (Steam's is_repeat events are ignored).
 * M1 covers the base mapping only; mapping editor, wheel and scroll come in later milestones.
 */
const REPEAT_CAP_MS = 30_000;

export interface ControllerHooks {
  term: () => Terminal;
  send: (data: string) => void;
  exit: () => void;
  /** Window the page lives in: timers must run there, not in the hidden SharedJSContext. */
  win: () => Window;
  /** Open Steam's keyboard; `position` undefined = last used. */
  wheel: {
    open: () => void;
    select: (slot: number | null, insertOnly: boolean) => void;
    page: (delta: number) => void;
    close: (commit: boolean, insertOnly: boolean) => void;
  };
  /** Scroll the scrollback by N lines (negative = up). */
  scroll: (lines: number) => void;
  scrollTo: (where: "top" | "bottom") => void;
  openKeyboard: (position?: "top" | "bottom") => void;
  /** B hold started / ended without reaching the exit threshold / short tap sent Escape. */
  onHold: (holding: boolean) => void;
  onTap: () => void;
}

interface Repeater {
  stop: () => void;
}

export function createController(h: ControllerHooks) {
  const W = () => h.win();
  const repeaters = new Map<number, Repeater>();
  let bTimer: number | undefined;
  let bHeld = false;
  let bFired = false;
  // X: tap = Backspace, hold = keyboard, hold + D-pad Up/Down = keyboard at top/bottom.
  let xTimer: number | undefined;
  let xHeld = false;
  let xUsed = false;
  // R2 held turns the D-pad into scroll controls (Up/Down lines, Left/Right top/bottom).
  let r2Held = false;

  const arrow = (letter: string) => {
    const app = h.term().modes.applicationCursorKeysMode;
    return (app ? "\x1bO" : "\x1b[") + letter;
  };

  const startRepeat = (button: number, produce: () => string, capMs = REPEAT_CAP_MS) =>
    repeatAction(button, () => h.send(produce()), capMs);

  const repeatAction = (button: number, fire: () => void, capMs = REPEAT_CAP_MS) => {
    stopRepeat(button);
    const cfg = currentConfig();
    fire();
    let interval: number | undefined;
    const delay = W().setTimeout(() => {
      interval = W().setInterval(fire, cfg.repeatInterval);
    }, cfg.repeatDelay);
    const cap = W().setTimeout(() => stopRepeat(button), capMs);
    repeaters.set(button, {
      stop: () => {
        W().clearTimeout(delay);
        W().clearTimeout(cap);
        if (interval !== undefined) W().clearInterval(interval);
      },
    });
  };

  const stopRepeat = (button: number) => {
    repeaters.get(button)?.stop();
    repeaters.delete(button);
  };

  const stopAll = () => {
    repeaters.forEach((r) => r.stop());
    repeaters.clear();
    W().clearTimeout(bTimer);
    if (bHeld) h.onHold(false);
    bHeld = false;
    resetX();
    r2Held = false;
    closeWheel(false);
  };

  // L2 held opens the quick-command wheel; D-pad / left stick (they arrive as D-pad events) pick one of 8 slots.
  let wheelActive = false;
  let wheelSel: number | null = null;
  let wheelInsertOnly = false;
  let wheelTimer: number | undefined;
  const dpadHeld = new Set<number>();
  const SLOT_BY_XY: Record<string, number> = { "0,-1": 0, "1,-1": 1, "1,0": 2, "1,1": 3, "0,1": 4, "-1,1": 5, "-1,0": 6, "-1,-1": 7 };
  const isDpad = (b: number) => b === Btn.UP || b === Btn.DOWN || b === Btn.LEFT || b === Btn.RIGHT;
  // Debounced so that Up then Right (a stick diagonal) lands on NE, and so that returning the stick to
  // center keeps the last slot instead of drifting through intermediate directions.
  const scheduleWheelSelect = () => {
    W().clearTimeout(wheelTimer);
    wheelTimer = W().setTimeout(() => {
      const x = (dpadHeld.has(Btn.RIGHT) ? 1 : 0) - (dpadHeld.has(Btn.LEFT) ? 1 : 0);
      const y = (dpadHeld.has(Btn.DOWN) ? 1 : 0) - (dpadHeld.has(Btn.UP) ? 1 : 0);
      const slot = SLOT_BY_XY[`${x},${y}`];
      if (slot !== undefined) {
        wheelSel = slot;
        h.wheel.select(wheelSel, wheelInsertOnly);
      }
    }, 70);
  };
  const closeWheel = (commit: boolean) => {
    W().clearTimeout(wheelTimer);
    if (!wheelActive) return;
    wheelActive = false;
    dpadHeld.clear();
    h.wheel.close(commit && wheelSel !== null, wheelInsertOnly);
  };

  const SCROLL_LINES = 3;

  const resetX = () => {
    W().clearTimeout(xTimer);
    xHeld = false;
    xUsed = false;
  };

  const down = (button: number): boolean => {
    if (wheelActive) {
      // While the wheel is open every button belongs to it.
      if (isDpad(button)) {
        dpadHeld.add(button);
        scheduleWheelSelect();
      } else if (button === Btn.X) {
        wheelInsertOnly = true;
        h.wheel.select(wheelSel, true);
      } else if (button === Btn.L1) h.wheel.page(-1);
      else if (button === Btn.R1) h.wheel.page(1);
      else if (button === Btn.B) closeWheel(false);
      return true;
    }
    if (xHeld && (button === Btn.UP || button === Btn.DOWN || button === Btn.LEFT || button === Btn.RIGHT)) {
      // X + D-pad is a chord: Up/Down pick the keyboard position, nothing is sent to the terminal.
      if (!xUsed && (button === Btn.UP || button === Btn.DOWN)) {
        xUsed = true;
        W().clearTimeout(xTimer);
        h.openKeyboard(button === Btn.UP ? "top" : "bottom");
      }
      return true;
    }
    if (r2Held && (button === Btn.UP || button === Btn.DOWN || button === Btn.LEFT || button === Btn.RIGHT)) {
      if (button === Btn.UP) repeatAction(button, () => h.scroll(-SCROLL_LINES));
      else if (button === Btn.DOWN) repeatAction(button, () => h.scroll(SCROLL_LINES));
      else h.scrollTo(button === Btn.LEFT ? "top" : "bottom");
      return true;
    }
    switch (button) {
      case Btn.R2: r2Held = true; return true;
      case Btn.L2:
        wheelActive = true;
        wheelSel = null;
        wheelInsertOnly = false;
        dpadHeld.clear();
        h.wheel.open();
        return true;
      case Btn.UP: startRepeat(button, () => arrow("A")); return true;
      case Btn.DOWN: startRepeat(button, () => arrow("B")); return true;
      case Btn.RIGHT: startRepeat(button, () => arrow("C")); return true;
      case Btn.LEFT: startRepeat(button, () => arrow("D")); return true;
      case Btn.A: h.send("\r"); return true;
      case Btn.X:
        W().clearTimeout(xTimer);
        xHeld = true;
        xUsed = false;
        xTimer = W().setTimeout(() => {
          if (!xUsed) {
            xUsed = true;
            h.openKeyboard();
          }
        }, currentConfig().xHoldMs);
        return true;
      // Temporary until the quick-command wheel (M4): Ctrl+C and Shift+Tab are needed to work in Claude Code.
      case Btn.VIEW: h.send("\x03"); return true;
      case Btn.MENU: h.send("\x1b[Z"); return true;
      case Btn.L1: h.send("\t"); return true;
      case Btn.R1: startRepeat(button, () => "\x7f"); return true;
      // Single Space per press: Claude Code voice is in "tap" mode (tap starts, tap stops and sends).
      case Btn.Y: h.send(" "); return true;
      case Btn.B:
        // Always restart: a lost B-up (focus moved while held) must not block later holds.
        W().clearTimeout(bTimer);
        {
          bHeld = true;
          bFired = false;
          h.onHold(true);
          bTimer = W().setTimeout(() => {
            bFired = true;
            h.onHold(false);
            h.exit();
          }, currentConfig().bHoldMs);
        }
        return true;
      default:
        return false;
    }
  };

  const up = (button: number): boolean => {
    if (button === Btn.L2) {
      closeWheel(true);
      return true;
    }
    if (wheelActive) {
      if (isDpad(button)) {
        dpadHeld.delete(button);
        scheduleWheelSelect();
      }
      return true;
    }
    switch (button) {
      case Btn.UP: case Btn.DOWN: case Btn.LEFT: case Btn.RIGHT:
      case Btn.R1:
        stopRepeat(button);
        return true;
      case Btn.X:
        W().clearTimeout(xTimer);
        if (xHeld && !xUsed) h.send("\x7f"); // short tap: Backspace
        xHeld = false;
        xUsed = false;
        return true;
      case Btn.R2:
        r2Held = false;
        return true;
      case Btn.A: case Btn.L1: case Btn.Y: case Btn.VIEW: case Btn.MENU:
        return true;
      case Btn.B:
        W().clearTimeout(bTimer);
        if (bHeld && !bFired) {
          h.onHold(false);
          h.send("\x1b");
          h.onTap();
        }
        bHeld = false;
        return true;
      default:
        return false;
    }
  };

  /**
   * Raw digital source ids from SteamClient.Input.RegisterForControllerInputMessages. Unlike the Focusable
   * events, this channel reports every D-pad direction independently, so diagonals reach the wheel.
   */
  const DPAD_SOURCES: Record<number, number> = { 20: Btn.UP, 21: Btn.DOWN, 22: Btn.LEFT, 23: Btn.RIGHT };
  const feedRaw = (sourceId: number, pressed: boolean) => {
    const btn = DPAD_SOURCES[sourceId];
    if (btn === undefined || !wheelActive) return;
    if (pressed) dpadHeld.add(btn);
    else dpadHeld.delete(btn);
    scheduleWheelSelect();
  };

  return { down, up, stopAll, resetX, feedRaw };
}

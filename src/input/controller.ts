import type { Terminal } from "@xterm/xterm";
import { Btn } from "./buttons";
import { currentConfig } from "../config";

/**
 * Controller -> terminal input. Auto-repeat is done here (Steam's is_repeat events are ignored).
 * M1 covers the base mapping only; mapping editor, wheel and scroll come in later milestones.
 */
const HOLD_EXIT_MS = 1000;
const REPEAT_CAP_MS = 30_000;
const SPACE_CAP_MS = 10 * 60_000;

export interface ControllerHooks {
  term: () => Terminal;
  send: (data: string) => void;
  exit: () => void;
}

interface Repeater {
  stop: () => void;
}

export function createController(h: ControllerHooks) {
  const repeaters = new Map<number, Repeater>();
  let bTimer: number | undefined;
  let bHeld = false;
  let bFired = false;

  const arrow = (letter: string) => {
    const app = h.term().modes.applicationCursorKeysMode;
    return (app ? "\x1bO" : "\x1b[") + letter;
  };

  const startRepeat = (button: number, produce: () => string, capMs = REPEAT_CAP_MS) => {
    stopRepeat(button);
    const cfg = currentConfig();
    h.send(produce());
    let interval: number | undefined;
    const delay = window.setTimeout(() => {
      interval = window.setInterval(() => h.send(produce()), cfg.repeatInterval);
    }, cfg.repeatDelay);
    const cap = window.setTimeout(() => stopRepeat(button), capMs);
    repeaters.set(button, {
      stop: () => {
        window.clearTimeout(delay);
        window.clearTimeout(cap);
        if (interval !== undefined) window.clearInterval(interval);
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
    window.clearTimeout(bTimer);
    bHeld = false;
  };

  const down = (button: number): boolean => {
    switch (button) {
      case Btn.UP: startRepeat(button, () => arrow("A")); return true;
      case Btn.DOWN: startRepeat(button, () => arrow("B")); return true;
      case Btn.RIGHT: startRepeat(button, () => arrow("C")); return true;
      case Btn.LEFT: startRepeat(button, () => arrow("D")); return true;
      case Btn.A: h.send("\r"); return true;
      case Btn.L1: h.send("\t"); return true;
      case Btn.R1: startRepeat(button, () => "\x7f"); return true;
      case Btn.Y: startRepeat(button, () => " ", SPACE_CAP_MS); return true;
      case Btn.B:
        if (!bHeld) {
          bHeld = true;
          bFired = false;
          bTimer = window.setTimeout(() => {
            bFired = true;
            h.exit();
          }, HOLD_EXIT_MS);
        }
        return true;
      default:
        return false;
    }
  };

  const up = (button: number): boolean => {
    switch (button) {
      case Btn.UP: case Btn.DOWN: case Btn.LEFT: case Btn.RIGHT:
      case Btn.R1: case Btn.Y:
        stopRepeat(button);
        return true;
      case Btn.A: case Btn.L1:
        return true;
      case Btn.B:
        window.clearTimeout(bTimer);
        if (bHeld && !bFired) h.send("\x1b");
        bHeld = false;
        return true;
      default:
        return false;
    }
  };

  return { down, up, stopAll };
}

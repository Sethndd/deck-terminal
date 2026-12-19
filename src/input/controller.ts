import type { Terminal } from "@xterm/xterm";
import { ACTION_BY_ID } from "../actions";
import { doubleTapEscButton, resolveBindings } from "../bindings";
import { currentConfig } from "../config";
import { Btn } from "./buttons";
import { translateKey } from "./keys";
import { isRawHeld } from "./raw";
import { copySelection, pasteClipboard } from "../terminal/clipboard";

/**
 * Controller -> terminal input, driven by the bindings table (bindings.ts / actions.ts).
 * Auto-repeat is done here (Steam's is_repeat events are ignored).
 *
 * Per button: `tap` runs on press (or on release when the button also has a `hold` action); `hold` runs
 * after the global hold time. Modifier actions (wheel, scroll mode) are active while the button is down.
 */
const REPEAT_CAP_MS = 30_000;
/** Two taps of the protected Esc button must come within this time. */
const DOUBLE_TAP_MS = 450;

export interface ControllerHooks {
  term: () => Terminal;
  send: (data: string) => void;
  exit: () => void;
  /** Window the page lives in: timers must run there, not in the hidden SharedJSContext. */
  win: () => Window;
  wheel: {
    open: () => void;
    select: (slot: number | null, insertOnly: boolean) => void;
    page: (delta: number) => void;
    close: (commit: boolean, insertOnly: boolean) => void;
  };
  /** Scroll the scrollback by N lines (negative = up). */
  scroll: (lines: number) => void;
  scrollTo: (where: "top" | "bottom") => void;
  /** Switch to the previous (-1) or next (+1) tab. */
  tab: (delta: -1 | 1) => void;
  /** Close the terminal on screen (it can still be restored for a few seconds). */
  closeTab: () => void;
  /** Bring back the terminal closed last. */
  restoreTab: () => void;
  /** Open Steam's keyboard; `position` undefined = last used. */
  openKeyboard: (position?: "top" | "bottom") => void;
  /** The scroll-mode button (R2 by default) went down or up: the page shows the tab strip for a few seconds (not the whole hold). */
  onScrollMode: (on: boolean) => void;
  /** A hold of the "leave to Steam" button started / was released early. */
  onHold: (holding: boolean) => void;
  /** Short tap of the button that also has the "leave to Steam" hold (to show the hint again). */
  onTap: () => void;
}

interface Pending {
  timer: number | undefined;
  fired: boolean;
  tap: string;
  hold: string;
}

// Raw source id -> button for the triggers that can hold scroll mode (see raw.ts).
const RAW_TRIGGERS: Record<number, number> = { 28: Btn.L2, 29: Btn.R2 };

const isDpad = (b: number) => b === Btn.UP || b === Btn.DOWN || b === Btn.LEFT || b === Btn.RIGHT;

export function createController(h: ControllerHooks) {
  const W = () => h.win();
  const repeaters = new Map<number, { stop: () => void }>();
  const pending = new Map<number, Pending>();
  const modifiers = new Map<number, string>(); // button -> "wheel" | "scroll_mode"
  // A Shift button can also have a hold action ("held alone for the hold time"): button -> its pending timer.
  const modHolds = new Map<number, number | undefined>();
  const lastTap = new Map<number, number>(); // button -> time of its last short press (double-tap Esc)

  const binding = (b: number) => resolveBindings(currentConfig().bindings)[b];

  const arrow = (letter: string) => (h.term().modes.applicationCursorKeysMode ? "\x1bO" : "\x1b[") + letter;

  // ---- repeat -----------------------------------------------------------------------------------------
  const stopRepeat = (button: number) => {
    repeaters.get(button)?.stop();
    repeaters.delete(button);
  };

  /** Forget the held-alone action of a modifier button: cancel its timer and stop it if it is already repeating. */
  const endModHold = (button: number) => {
    if (!modHolds.has(button)) return;
    W().clearTimeout(modHolds.get(button));
    modHolds.delete(button);
    stopRepeat(button);
  };

  /** `firstDelay`: wait before the repeats start (default `repeatDelay`; 0 when the button was already held that long). */
  const repeatAction = (button: number, fire: () => void, capMs = REPEAT_CAP_MS, firstDelay?: number, intervalMs?: number) => {
    stopRepeat(button);
    const cfg = currentConfig();
    fire();
    let interval: number | undefined;
    const delay = W().setTimeout(() => {
      interval = W().setInterval(fire, intervalMs ?? cfg.repeatInterval);
    }, firstDelay ?? cfg.repeatDelay);
    const cap = W().setTimeout(() => stopRepeat(button), capMs);
    repeaters.set(button, {
      stop: () => {
        W().clearTimeout(delay);
        W().clearTimeout(cap);
        if (interval !== undefined) W().clearInterval(interval);
      },
    });
  };

  // ---- actions ----------------------------------------------------------------------------------------
  // Actions that have a DOM key name, so a held "shift" modifier can re-encode them with Shift (xterm style).
  const SHIFTABLE: Record<string, string> = {
    up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight",
    tab: "Tab", home: "Home", end: "End", pgup: "PageUp", pgdn: "PageDown",
    enter: "Enter", backspace: "Backspace", escape: "Escape", space: " ",
  };
  const shiftHeld = () => [...modifiers.values()].includes("shift");

  const perform = (id: string) => {
    const def = ACTION_BY_ID[id];
    if (!def) return;
    if (SHIFTABLE[id] && shiftHeld()) {
      const bytes = translateKey(
        { key: SHIFTABLE[id], shiftKey: true, altKey: false, ctrlKey: false, metaKey: false },
        h.term().modes.applicationCursorKeysMode,
      );
      if (bytes) return h.send(bytes);
    }
    if (def.seq) return h.send(def.seq);
    switch (id) {
      case "up": return h.send(arrow("A"));
      case "down": return h.send(arrow("B"));
      case "right": return h.send(arrow("C"));
      case "left": return h.send(arrow("D"));
      case "scroll_up": return h.scroll(-currentConfig().scrollLines);
      case "scroll_down": return h.scroll(currentConfig().scrollLines);
      case "scroll_top": return h.scrollTo("top");
      case "scroll_bottom": return h.scrollTo("bottom");
      case "tab_prev": return h.tab(-1);
      case "tab_next": return h.tab(1);
      case "copy": return void copySelection(h.term());
      case "paste": return void pasteClipboard(h.term());
      case "keyboard": return h.openKeyboard();
      case "exit": return h.exit();
    }
  };

  const runPress = (button: number, id: string, allowRepeat: boolean, afterHold = false) => {
    const def = ACTION_BY_ID[id];
    if (!def || def.mode !== "press") return;
    if (def.repeat && allowRepeat) repeatAction(button, () => perform(id), REPEAT_CAP_MS, afterHold ? 0 : undefined, def.repeatInterval);
    else perform(id);
  };

  // ---- quick-command wheel ----------------------------------------------------------------------------
  // D-pad / left stick pick one of 8 slots. Directions come from the raw controller channel (feedRaw), which
  // reports D-pad chords (diagonals) that Focusable events do not.
  let wheelActive = false;
  let wheelSel: number | null = null;
  let wheelInsertOnly = false;
  let wheelTimer: number | undefined;
  const dpadHeld = new Set<number>();
  const SLOT_BY_XY: Record<string, number> = { "0,-1": 0, "1,-1": 1, "1,0": 2, "1,1": 3, "0,1": 4, "-1,1": 5, "-1,0": 6, "-1,-1": 7 };

  // Debounced so that Up then Right lands on NE, and so that returning the stick to center keeps the
  // last slot instead of drifting through intermediate directions.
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

  const openWheel = () => {
    wheelActive = true;
    wheelSel = null;
    wheelInsertOnly = false;
    dpadHeld.clear();
    h.wheel.open();
  };

  const closeWheel = (commit: boolean) => {
    W().clearTimeout(wheelTimer);
    if (!wheelActive) return;
    wheelActive = false;
    dpadHeld.clear();
    h.wheel.close(commit && wheelSel !== null, wheelInsertOnly);
  };

  const scrollModeOn = () => [...modifiers.values()].includes("scroll_mode");
  // Tell the page only when scroll mode really changes, from every place that touches `modifiers`.
  let scrollShown = false;
  const syncScrollHint = () => {
    const on = scrollModeOn();
    if (on === scrollShown) return;
    scrollShown = on;
    h.onScrollMode(on);
  };

  /**
   * Re-apply scroll mode when its trigger is still physically held but this page never saw the press (a tab switch
   * remounted the page, or it was reset by stopAll): the plugin-wide raw state is the ground truth.
   */
  const syncHeld = () => {
    for (const [source, btn] of Object.entries(RAW_TRIGGERS)) {
      if (modifiers.has(btn) || !isRawHeld(Number(source))) continue;
      if (binding(btn)?.tap === "scroll_mode") modifiers.set(btn, "scroll_mode");
    }
    syncScrollHint();
  };

  // ---- holds ------------------------------------------------------------------------------------------
  const clearPending = (button: number) => {
    const p = pending.get(button);
    if (p) W().clearTimeout(p.timer);
    pending.delete(button);
  };

  /** Drop every pending hold without firing anything (keyboard opened, focus lost...). */
  const resetHolds = () => {
    lastTap.clear();
    pending.forEach((p, b) => {
      W().clearTimeout(p.timer);
      if (p.hold === "exit" && !p.fired) h.onHold(false);
      pending.delete(b);
    });
  };

  const stopAll = () => {
    [...modHolds.keys()].forEach(endModHold);
    repeaters.forEach((r) => r.stop());
    repeaters.clear();
    resetHolds();
    modifiers.clear();
    syncScrollHint();
    closeWheel(false);
  };

  // ---- events -----------------------------------------------------------------------------------------
  const down = (button: number): boolean => {
    syncHeld();
    // Another button while a Shift button is held: it is a combo (Shift + D-pad...), not "held alone".
    [...modHolds.keys()].filter((b) => b !== button).forEach(endModHold);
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

    // Scroll mode held: L1/R1 switch terminal (like desktops), before their normal bindings apply...
    if ((button === Btn.L1 || button === Btn.R1) && scrollModeOn()) {
      h.tab(button === Btn.L1 ? -1 : 1);
      return true;
    }

    // ...and X closes the terminal on screen, B brings back the one closed last.
    if ((button === Btn.X || button === Btn.B) && scrollModeOn()) {
      if (button === Btn.X) h.closeTab();
      else h.restoreTab();
      return true;
    }

    if (isDpad(button)) {
      if (scrollModeOn()) {
        if (button === Btn.UP) repeatAction(button, () => h.scroll(-currentConfig().scrollLines));
        else if (button === Btn.DOWN) repeatAction(button, () => h.scroll(currentConfig().scrollLines));
        else h.scrollTo(button === Btn.LEFT ? "top" : "bottom");
        return true;
      }
      // A button whose hold action is the keyboard: D-pad Up/Down while it is held pick top/bottom.
      for (const [, p] of pending) {
        if (p.hold !== "keyboard") continue;
        if (!p.fired && (button === Btn.UP || button === Btn.DOWN)) {
          p.fired = true;
          W().clearTimeout(p.timer);
          h.openKeyboard(button === Btn.UP ? "top" : "bottom");
        }
        return true;
      }
    }

    const b = binding(button);
    if (!b) return false;
    const tap = b.tap ?? "none";
    const hold = b.hold && b.hold !== "none" ? b.hold : undefined;
    if (tap === "steam" && !hold) return false;

    const def = ACTION_BY_ID[tap];
    if (def?.mode === "modifier") {
      modifiers.set(button, tap);
      syncScrollHint();
      if (tap === "wheel") openWheel();
      // Shift held alone for the hold time runs its hold action (R1: keep deleting). Deliberately the global hold time,
      // not the short key-repeat delay: Shift is also held while pausing before a combo, and a stray Backspace deletes text.
      else if (tap === "shift" && hold && ACTION_BY_ID[hold]?.mode === "press") {
        endModHold(button);
        modHolds.set(
          button,
          W().setTimeout(() => runPress(button, hold, !!ACTION_BY_ID[hold]?.repeat, true), currentConfig().holdMs),
        );
      }
      return true;
    }

    if (hold) {
      clearPending(button); // always restart: a lost release must not block later holds
      const p: Pending = { timer: undefined, fired: false, tap, hold };
      if (hold === "exit") h.onHold(true);
      // A hold action that repeats by nature (Backspace, Delete, arrows) is a "hold to keep going": it starts after the
      // short key-repeat delay instead of the global hold time, and repeats until the button is released.
      const holdRepeats = !!ACTION_BY_ID[hold]?.repeat;
      p.timer = W().setTimeout(() => {
        if (p.fired) return;
        p.fired = true;
        if (hold === "exit") h.onHold(false);
        runPress(button, hold, holdRepeats, true);
      }, holdRepeats ? currentConfig().repeatDelay : currentConfig().holdMs);
      pending.set(button, p);
      return true;
    }

    if (tap === "none") return true;
    runPress(button, tap, true);
    return true;
  };

  const up = (button: number): boolean => {
    const mod = modifiers.get(button);
    if (mod) {
      modifiers.delete(button);
      syncScrollHint();
      endModHold(button);
      if (mod === "wheel") closeWheel(true);
      return true;
    }
    if (wheelActive) {
      if (isDpad(button)) {
        dpadHeld.delete(button);
        scheduleWheelSelect();
      }
      return true;
    }
    const p = pending.get(button);
    if (p) {
      W().clearTimeout(p.timer);
      pending.delete(button);
      if (p.fired) stopRepeat(button); // a repeating hold action ends with the release
      else {
        if (p.hold === "exit") h.onHold(false);
        if (doubleTapEscButton(resolveBindings(currentConfig().bindings), currentConfig().escDoubleTap) === button) {
          // Esc is easy to hit by mistake: a first tap only arms it, a second one within the window sends it.
          const now = Date.now();
          const prev = lastTap.get(button);
          if (prev !== undefined && now - prev <= DOUBLE_TAP_MS) {
            lastTap.delete(button);
            runPress(button, p.tap, false);
          } else lastTap.set(button, now);
        } else runPress(button, p.tap, false); // short press
        if (p.hold === "exit") h.onTap();
      }
      return true;
    }
    stopRepeat(button);
    const b = binding(button);
    return !!b && ((b.tap ?? "none") !== "steam" || !!b.hold);
  };

  /**
   * Raw digital source ids from SteamClient.Input.RegisterForControllerInputMessages. Unlike the Focusable
   * events, this channel reports every D-pad direction independently, so diagonals reach the wheel.
   */
  const DPAD_SOURCES: Record<number, number> = { 20: Btn.UP, 21: Btn.DOWN, 22: Btn.LEFT, 23: Btn.RIGHT };
  const feedRaw = (sourceId: number, pressed: boolean) => {
    // Safety net: a trigger released while no focusable saw it must not leave scroll mode stuck on.
    const trigger = RAW_TRIGGERS[sourceId];
    if (trigger !== undefined && !pressed && modifiers.get(trigger) === "scroll_mode") {
      modifiers.delete(trigger);
      syncScrollHint();
    }
    const btn = DPAD_SOURCES[sourceId];
    if (btn === undefined || !wheelActive) return;
    if (pressed) dpadHeld.add(btn);
    else dpadHeld.delete(btn);
    scheduleWheelSelect();
  };

  return { down, up, stopAll, resetHolds, feedRaw };
}

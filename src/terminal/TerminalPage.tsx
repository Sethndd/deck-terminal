import { Focusable, Navigation, useParams } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { getTerminals, restartTerminal, sendInput } from "../backend";
import { currentConfig, setConfigValue } from "../config";
import { createController } from "../input/controller";
import { hideFocusRing, uncoverStacking } from "../steam/chrome";
import xtermCss from "@xterm/xterm/css/xterm.css";
import symbolsFont from "../../assets/DeckTerminalSymbols.woff2";
import { dropSession, ensureOpen, getSession, nudge, refit } from "./store";
import { scrollSession, scrollSessionTo } from "./scroll";
import { TabStrip } from "./TabStrip";
import { CloseToast } from "./CloseToast";
import { Toast } from "./Toast";
import { clearActiveTab, closeTerminal, currentPath, goLibrary, goTab, listTabs, onPluginRoute, registerPage, restoreLastClosed, setActiveTab, TERMINAL_ROUTE } from "./tabs";
import { Btn } from "../input/buttons";
import { buttonName, buttonWithHold, doubleTapEscButton, resolveBindings } from "../bindings";
import { placeKeyboard } from "../steam/keyboard";
import { injectStyle } from "../steam/chrome";
import { KeyboardApi, KeyboardBridge } from "./KeyboardBridge";
import { ExitHint, HINT_CSS } from "./ExitHint";
import { Wheel } from "./Wheel";
import { Tutorial } from "./Tutorial";
import { activeWheels, entryOutput } from "../quickCommands";

/** How long the tab strip stays on screen: after entering / switching terminals, and after the scroll-mode button goes down. */
const TAB_STRIP_MS = 5000;

export const ROUTE = TERMINAL_ROUTE;

export function TerminalPage() {
  const { id } = useParams() as { id: string };
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<any>(null);
  const [, bump] = useState(0);
  const kbApi = useRef<KeyboardApi | null>(null);
  // Only one of the two top overlays is shown at a time: the tab strip (while switching) or the exit hint (B).
  const [overlay, setOverlay] = useState<"tabs" | "exit" | null>(null);
  const [holding, setHolding] = useState(false);
  // The scroll-mode button (R2) is down: show the tab strip right away, with a reminder of how to switch. The strip goes
  // away after TAB_STRIP_MS even if the button stays down (it is held for a long time while scrolling); pressing again shows it.
  const [scrollHeld, setScrollHeld] = useState(false);
  const [scrollStrip, setScrollStrip] = useState(false);
  const scrollStripTimer = useRef<number>();
  const [wheel, setWheelState] = useState({ open: false, slot: null as number | null, page: 0, insertOnly: false });
  const wheelRef = useRef(wheel);
  const setWheel = (w: typeof wheel) => {
    wheelRef.current = w;
    setWheelState(w);
  };
  const [tutorial, setTutorial] = useState(!currentConfig().tutorialSeen);
  const tutorialRef = useRef(tutorial);
  tutorialRef.current = tutorial;
  const hintTimer = useRef<number>();
  const pageWin = (): Window => rootRef.current?.ownerDocument.defaultView ?? window;
  const showOverlay = (which: "tabs" | "exit", ms: number) => {
    setOverlay(which);
    pageWin().clearTimeout(hintTimer.current);
    hintTimer.current = pageWin().setTimeout(() => setOverlay(null), ms);
  };
  const cfg = currentConfig();
  const session = getSession(id);
  // The component instance can be re-used for another terminal id: hooks created once must read the latest one.
  const live = useRef({ id, session });
  live.current = { id, session };
  const takeFocusRef = useRef<() => void>(() => {});
  const releaseChromeRef = useRef<() => void>(() => {});
  const placeKbRef = useRef<(pos: "top" | "bottom") => () => void>(() => () => {});
  const sendData = (d: string) => {
    const { id: cur, session: sess } = live.current;
    if (sess.alive) sendInput(cur, d).catch((e) => console.error(e));
  };

  useEffect(() => {
    const root = rootRef.current!;
    const area = areaRef.current!;
    // Everything below must target the document/window the page really lives in.
    const doc = root.ownerDocument;
    const win = doc.defaultView ?? window;
    const undoStacking = uncoverStacking(root);
    releaseChromeRef.current = undoStacking;
    setActiveTab(id);
    // This component instance is reused when switching tabs: re-read whether the first-run guide is still pending.
    setTutorial(!currentConfig().tutorialSeen);
    const unregisterPage = registerPage({ release: () => releaseChromeRef.current(), exit: leaveToSteam });
    const undoRing = hideFocusRing(doc);
    const place = (pos: "top" | "bottom") => placeKeyboard(doc, pos, currentConfig().insetTop, currentConfig().insetBottom);
    placeKbRef.current = place;
    const undoKb = place(currentConfig().keyboardPosition);
    const undoHintCss = injectStyle(doc, "deck-terminal-hint", HINT_CSS);
    const undoXtermCss = injectStyle(doc, "deck-terminal-xterm-css", xtermCss);
    // Bundled icon fallback (Nerd Fonts symbols subset). Re-fit once it is ready so cell sizes are measured with it.
    const undoFont = injectStyle(doc, "deck-terminal-font", `@font-face { font-family: 'Deck Terminal Symbols'; src: url(${symbolsFont}) format('woff2'); }`);
    doc.fonts?.load("14px 'Deck Terminal Symbols'").then(() => refit(session)).catch(() => {});
    // On entering a terminal (or switching tabs) show the tab strip when there is more than one tab,
    // otherwise the exit hint.
    let mounted = true;
    // A route can outlive its terminal (stale history entry): there is no backend session to show, so do not stay
    // on a blank page; leave without adding history.
    let ghost = false;
    getTerminals()
      .then((list) => {
        if (!mounted || list.some((x) => x.id === id)) return;
        ghost = true; // its frontend-only session is dropped on unmount: a re-render before that would recreate it
        releaseChromeRef.current();
        goLibrary();
      })
      .catch(() => {});
    listTabs()
      .then((tabs) => mounted && showOverlay(tabs.length + (currentConfig().newTerminalOnRight ? 1 : 0) >= 2 ? "tabs" : "exit", TAB_STRIP_MS))
      .catch(() => mounted && showOverlay("exit", TAB_STRIP_MS));
    area.appendChild(session.host);
    ensureOpen(session);

    let raf = 0;
    const doFit = () => {
      win.cancelAnimationFrame(raf);
      raf = win.requestAnimationFrame(() => refit(session));
    };
    const ro = new win.ResizeObserver(doFit);
    ro.observe(area);

    takeFocusRef.current = () => {
      try {
        navRef.current?.TakeFocus?.();
      } catch (e) {
        console.error("[deck-terminal] TakeFocus failed", e);
      }
    };
    const takeFocus = takeFocusRef.current;
    // The page animates in; re-fit and re-take focus while it settles.
    const timers = [0, 300, 1000, 2000].map((ms) =>
      win.setTimeout(() => {
        refit(session);
        takeFocus();
      }, ms),
    );
    const nudgeTimer = win.setTimeout(() => {
      if (!session.gotOutput && session.alive) nudge(session);
    }, 1500);

    const refresh = () => bump((n) => n + 1);
    session.listeners.add(refresh);

    // Raw controller channel (reports D-pad chords, which Focusable events do not).
    let rawReg: { unregister?: () => void } | undefined;
    try {
      rawReg = (globalThis as any).SteamClient?.Input?.RegisterForControllerInputMessages?.(
        (_controller: number, source: number, pressed: boolean) => ctrl.current?.feedRaw(source, pressed),
      );
    } catch (e) {
      console.warn("[deck-terminal] raw controller channel unavailable", e);
    }

    const onBlur = () => ctrl.current?.stopAll();
    win.addEventListener("blur", onBlur);

    return () => {
      mounted = false;
      if (ghost) dropSession(id);
      rawReg?.unregister?.();
      unregisterPage();
      clearActiveTab(id);
      win.removeEventListener("blur", onBlur);
      session.listeners.delete(refresh);
      ctrl.current?.stopAll();
      timers.forEach((t) => win.clearTimeout(t));
      win.clearTimeout(nudgeTimer);
      win.cancelAnimationFrame(raf);
      ro.disconnect();
      session.host.remove(); // detach only: the xterm instance stays alive in the store
      win.clearTimeout(hintTimer.current);
      win.clearTimeout(scrollStripTimer.current);
      undoHintCss();
      undoXtermCss();
      undoFont();
      undoKb();
      undoRing();
      undoStacking();
    };
  }, [id]);

  const leaveToSteam = () => {
    // Steam waits for its page animation to end before unmounting us on exit. Our wrapper overrides
    // (animation: none, transform: none) would stall that, so release them first.
    releaseChromeRef.current();
    Navigation.NavigateBack();
    // If history is odd and we are still on a plugin route shortly after, go to the library instead (a replace, so no
    // new entry to loop back into), and as a last resort hide the page so it can never cover Steam. The route is
    // what counts: this component instance is re-used across terminal ids, so `isConnected` alone says nothing.
    const stuck = () => !!rootRef.current?.isConnected && (currentPath() === "" || onPluginRoute());
    pageWin().setTimeout(() => {
      if (stuck()) goLibrary();
    }, 600);
    pageWin().setTimeout(() => {
      const r = rootRef.current;
      if (r && stuck()) r.style.display = "none";
    }, 1800);
  };

  const ctrl = useRef<ReturnType<typeof createController>>();
  if (!ctrl.current) {
    ctrl.current = createController({
      term: () => live.current.session.term,
      send: sendData,
      win: pageWin,
      exit: leaveToSteam,
      tab: (delta) => {
        goTab(delta);
      },
      closeTab: () => {
        closeTerminal(live.current.id).catch((e) => console.error(e));
      },
      restoreTab: restoreLastClosed,
      openKeyboard: (pos) => {
        if (pos) setConfigValue({ keyboardPosition: pos }); // remembered for the next opening
        placeKbRef.current(pos ?? currentConfig().keyboardPosition);
        kbApi.current?.open();
      },
      wheel: {
        open: () => setWheel({ open: true, slot: null, page: 0, insertOnly: false }),
        select: (slot, insertOnly) => setWheel({ ...wheelRef.current, slot, insertOnly }),
        page: (delta) => {
          const pages = Math.max(1, activeWheels(currentConfig().wheels).length);
          setWheel({ ...wheelRef.current, page: (wheelRef.current.page + delta + pages) % pages, slot: null });
        },
        close: (commit, insertOnly) => {
          const w = wheelRef.current;
          if (commit && w.slot !== null) {
            const aw = activeWheels(currentConfig().wheels);
            const entry = aw[w.page % aw.length]?.slots[w.slot];
            if (entry) {
              const def = currentConfig().quickCommandsSubmit;
              for (const step of entryOutput(entry, insertOnly, def)) {
                if ("paste" in step) live.current.session.term.paste(step.paste);
                else sendData(step.send);
              }
            }
          }
          setWheel({ ...w, open: false, slot: null });
        },
      },
      scroll: (n) => scrollSession(live.current.session, n),
      scrollTo: (w) => scrollSessionTo(live.current.session, w),
      onHold: setHolding,
      onScrollMode: (on) => {
        setScrollHeld(on);
        setScrollStrip(on);
        pageWin().clearTimeout(scrollStripTimer.current);
        if (on) scrollStripTimer.current = pageWin().setTimeout(() => setScrollStrip(false), TAB_STRIP_MS);
        // Letting go hides the strip at once, also the one a tab switch made while the button was down.
        else setOverlay((o) => (o === "tabs" ? null : o));
      },
      onTap: () => showOverlay("exit", 3500),
    });
  }

  const handle = (evt: any, isDown: boolean) => {
    const detail = evt.detail ?? {};
    if (detail.is_repeat) {
      evt.preventDefault?.();
      evt.stopPropagation?.();
      return;
    }
    // Ring buffer of recent events for post-mortem debugging via CDP: __deckTerminal.trace
    const dbg = ((globalThis as any).__deckTerminal ??= {});
    (dbg.trace ??= []).push(`${Math.round(performance.now())} ${isDown ? "down" : "up"} ${detail.button}`);
    if (dbg.trace.length > 120) dbg.trace.shift();
    if (cfg.debugButtons || (globalThis as any).__deckTerminal?.debug) console.log("[deck-terminal] button", isDown ? "down" : "up", detail.button);
    // First-run guide: A dismisses it and nothing else reaches the terminal meanwhile.
    if (tutorialRef.current) {
      if (isDown && detail.button === Btn.A) {
        setConfigValue({ tutorialSeen: true });
        setTutorial(false);
      }
      evt.preventDefault?.();
      evt.stopPropagation?.();
      return;
    }
    // Exited process: A restarts it.
    if (!session.alive && isDown && detail.button === Btn.A) {
      session.term.reset();
      session.alive = true;
      restartTerminal(id).catch((e) => console.error(e));
      evt.preventDefault?.();
      evt.stopPropagation?.();
      return;
    }
    const handled = isDown ? ctrl.current!.down(detail.button) : ctrl.current!.up(detail.button);
    if (handled) {
      evt.preventDefault?.();
      evt.stopPropagation?.();
    }
  };

  const FocusableAny = Focusable as any;
  return (
    <div
      ref={rootRef}
      style={{
        position: "fixed",
        left: 0,
        right: 0,
        top: cfg.insetTop,
        bottom: cfg.insetBottom,
        zIndex: 7100,
        background: "#000",
      }}
    >
      <FocusableAny
        style={{ position: "absolute", inset: 0 }}
        noFocusRing
        autoFocus
        preferredFocus
        focusableIfEmpty
        navRef={navRef}
        onButtonDown={(e: any) => handle(e, true)}
        onButtonUp={(e: any) => handle(e, false)}
      >
        <div ref={areaRef} style={{ position: "absolute", inset: 0 }} />
        {wheel.open && activeWheels(cfg.wheels).length > 0 && (
          <Wheel
            slots={activeWheels(cfg.wheels)[wheel.page % activeWheels(cfg.wheels).length].slots}
            name={activeWheels(cfg.wheels)[wheel.page % activeWheels(cfg.wheels).length].name}
            selected={wheel.slot}
            page={wheel.page}
            pages={activeWheels(cfg.wheels).length}
            insertOnly={wheel.insertOnly}
          />
        )}
        {tutorial && <Tutorial />}
        {!tutorial && <CloseToast />}
        {!tutorial && <Toast />}
        <TabStrip current={id} visible={(overlay === "tabs" || scrollStrip) && !holding && !tutorial} position={cfg.tabStripPosition} hint={scrollHeld && cfg.tabSwitchHint} />
        <ExitHint position={cfg.hintPosition} visible={overlay === "exit" && !tutorial && !scrollHeld} holding={holding} holdMs={cfg.holdMs} button={buttonName(buttonWithHold(resolveBindings(cfg.bindings), "exit") ?? Btn.B)} doubleTapEsc={doubleTapEscButton(resolveBindings(cfg.bindings), cfg.escDoubleTap) !== undefined} />
      </FocusableAny>
      <KeyboardBridge
        apiRef={kbApi}
        getTerm={() => live.current.session.term}
        send={sendData}
        debug={() => currentConfig().debugButtons}
        onClosed={() => {
          ctrl.current?.resetHolds(); // the release goes to Steam's keyboard, not to us
          takeFocusRef.current();
        }}
        onOpenChange={() => ctrl.current?.resetHolds()}
      />
    </div>
  );
}

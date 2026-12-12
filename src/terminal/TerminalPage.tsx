import { Focusable, Navigation, useParams } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { restartTerminal, sendInput } from "../backend";
import { currentConfig } from "../config";
import { createController } from "../input/controller";
import { hideFocusRing, resolveClasses, uncoverStacking } from "../steam/chrome";
import xtermCss from "@xterm/xterm/css/xterm.css";
import { ensureOpen, getSession, nudge, refit } from "./store";
import { Btn } from "../input/buttons";
import { pinKeyboardToTop } from "../steam/keyboard";
import { injectStyle } from "../steam/chrome";
import { KeyboardApi, KeyboardBridge } from "./KeyboardBridge";
import { ExitHint, HINT_CSS } from "./ExitHint";

export const ROUTE = "/deck-terminal/terminals/:id";

export function TerminalPage() {
  const { id } = useParams() as { id: string };
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<any>(null);
  const [, bump] = useState(0);
  const kbApi = useRef<KeyboardApi | null>(null);
  const [hintVisible, setHintVisible] = useState(true);
  const [holding, setHolding] = useState(false);
  // Space taken at the top by Steam's keyboard while it is open, so the prompt stays visible below it.
  const [kbTop, setKbTop] = useState(0);
  const [kbOpen, setKbOpen] = useState(false);
  const hintTimer = useRef<number>();
  const pageWin = (): Window => rootRef.current?.ownerDocument.defaultView ?? window;
  const showHint = (ms: number) => {
    setHintVisible(true);
    pageWin().clearTimeout(hintTimer.current);
    hintTimer.current = pageWin().setTimeout(() => setHintVisible(false), ms);
  };
  const cfg = currentConfig();
  const session = getSession(id);
  const takeFocusRef = useRef<() => void>(() => {});
  const sendData = (d: string) => {
    if (session.alive) sendInput(id, d).catch((e) => console.error(e));
  };

  useEffect(() => {
    const root = rootRef.current!;
    const area = areaRef.current!;
    // Everything below must target the document/window the page really lives in.
    const doc = root.ownerDocument;
    const win = doc.defaultView ?? window;
    const undoStacking = uncoverStacking(root);
    const undoRing = hideFocusRing(doc);
    const undoKb = pinKeyboardToTop(doc, currentConfig().insetTop);
    const undoHintCss = injectStyle(doc, "deck-terminal-hint", HINT_CSS);
    const undoXtermCss = injectStyle(doc, "deck-terminal-xterm-css", xtermCss);
    showHint(5000);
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

    const onBlur = () => ctrl.current?.stopAll();
    win.addEventListener("blur", onBlur);

    return () => {
      win.removeEventListener("blur", onBlur);
      session.listeners.delete(refresh);
      ctrl.current?.stopAll();
      timers.forEach((t) => win.clearTimeout(t));
      win.clearTimeout(nudgeTimer);
      win.cancelAnimationFrame(raf);
      ro.disconnect();
      session.host.remove(); // detach only: the xterm instance stays alive in the store
      win.clearTimeout(hintTimer.current);
      undoHintCss();
      undoXtermCss();
      undoKb();
      undoRing();
      undoStacking();
    };
  }, [id]);

  useEffect(() => {
    if (!kbOpen) {
      setKbTop(0);
      return;
    }
    const doc = rootRef.current!.ownerDocument;
    const win = doc.defaultView ?? window;
    const sel = resolveClasses("VirtualKeyboardContainer").map((c) => "." + c).join(",");
    const measure = () => {
      let bottom = 0;
      if (sel) doc.querySelectorAll(sel).forEach((el) => (bottom = Math.max(bottom, el.getBoundingClientRect().bottom)));
      setKbTop(Math.round(bottom));
    };
    measure();
    const t = win.setInterval(measure, 120);
    return () => win.clearInterval(t);
  }, [kbOpen]);

  const ctrl = useRef<ReturnType<typeof createController>>();
  if (!ctrl.current) {
    ctrl.current = createController({
      term: () => session.term,
      send: sendData,
      win: pageWin,
      exit: () => {
        Navigation.NavigateBack();
        // If history is odd and we are still on the page shortly after, go to the library instead.
        pageWin().setTimeout(() => {
          if (rootRef.current?.isConnected) Navigation.Navigate("/library/home");
        }, 600);
      },
      toggleKeyboard: () => kbApi.current?.toggle(),
      onHold: setHolding,
      onTap: () => showHint(3500),
    });
  }

  const handle = (evt: any, isDown: boolean) => {
    const detail = evt.detail ?? {};
    if (detail.is_repeat) {
      evt.preventDefault?.();
      evt.stopPropagation?.();
      return;
    }
    if (cfg.debugButtons || (globalThis as any).__deckTerminal?.debug) console.log("[deck-terminal] button", isDown ? "down" : "up", detail.button);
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
        top: Math.max(cfg.insetTop, kbTop),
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
        <ExitHint position={cfg.hintPosition} visible={hintVisible} holding={holding} />
      </FocusableAny>
      <KeyboardBridge
        apiRef={kbApi}
        getTerm={() => session.term}
        send={sendData}
        debug={() => currentConfig().debugButtons}
        onClosed={() => takeFocusRef.current()}
        onOpenChange={setKbOpen}
      />
    </div>
  );
}

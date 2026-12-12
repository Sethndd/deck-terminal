import { Focusable, Navigation, useParams } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { restartTerminal } from "../backend";
import { currentConfig } from "../config";
import { createController } from "../input/controller";
import { hideFocusRing, uncoverStacking } from "../steam/chrome";
import { getSession, nudge, refit } from "./store";
import { Btn } from "../input/buttons";

export const ROUTE = "/deck-terminal/terminals/:id";

export function TerminalPage() {
  const { id } = useParams() as { id: string };
  const rootRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<any>(null);
  const [, bump] = useState(0);
  const cfg = currentConfig();
  const session = getSession(id);

  useEffect(() => {
    const root = rootRef.current!;
    const area = areaRef.current!;
    const undoStacking = uncoverStacking(root);
    const undoRing = hideFocusRing();
    area.appendChild(session.host);

    let raf = 0;
    const doFit = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => refit(session));
    };
    const ro = new ResizeObserver(doFit);
    ro.observe(area);

    const takeFocus = () => {
      try {
        navRef.current?.TakeFocus?.();
      } catch (e) {
        console.error("[deck-terminal] TakeFocus failed", e);
      }
    };
    // The page animates in; re-fit and re-take focus while it settles.
    const timers = [0, 300, 1000, 2000].map((ms) =>
      window.setTimeout(() => {
        refit(session);
        takeFocus();
      }, ms),
    );
    const nudgeTimer = window.setTimeout(() => {
      if (!session.gotOutput && session.alive) nudge(session);
    }, 1500);

    const refresh = () => bump((n) => n + 1);
    session.listeners.add(refresh);

    const onBlur = () => ctrl.current?.stopAll();
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("blur", onBlur);
      session.listeners.delete(refresh);
      ctrl.current?.stopAll();
      timers.forEach(window.clearTimeout);
      window.clearTimeout(nudgeTimer);
      cancelAnimationFrame(raf);
      ro.disconnect();
      session.host.remove(); // detach only: the xterm instance stays alive in the store
      undoRing();
      undoStacking();
    };
  }, [id]);

  const ctrl = useRef<ReturnType<typeof createController>>();
  if (!ctrl.current) {
    ctrl.current = createController({
      term: () => session.term,
      send: (d) => session.alive && import("../backend").then((b) => b.sendInput(id, d)),
      exit: () => Navigation.NavigateBack(),
    });
  }

  const handle = (evt: any, isDown: boolean) => {
    const detail = evt.detail ?? {};
    if (detail.is_repeat) {
      evt.preventDefault?.();
      evt.stopPropagation?.();
      return;
    }
    if (cfg.debugButtons) console.log("[deck-terminal] button", isDown ? "down" : "up", detail.button);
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
      </FocusableAny>
    </div>
  );
}

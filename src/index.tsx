import { definePlugin, routerHook } from "@decky/api";
import { DialogButton, Focusable, Menu, MenuItem, Navigation, PanelSection, PanelSectionRow, showContextMenu } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { getTerminals, removeTerminal, TermInfo } from "./backend";
import { Btn } from "./input/buttons";
import { startRawInput, stopRawInput } from "./input/raw";
import { addTerminal, closedTerminals, closeTerminal, getOrderedTerminals, openSettingsPage, openTerminal, restoreClosed, subscribeClosing } from "./terminal/tabs";
import { moveId } from "./terminal/orderLogic";
import { loadConfig, setConfigValue } from "./config";
import { launcherLabel } from "./launchers";
import { useConfigValue } from "./settings/useConfig";
import { terminalLabel } from "./terminal/labels";
import { dropSession, disposeAllSessions, restartSession } from "./terminal/store";
import { SETTINGS_ROUTE, SettingsPage } from "./settings/Settings";
import { t as tr } from "./i18n";
import { ROUTE, TerminalPage } from "./terminal/TerminalPage";
import { GlyphText } from "./ui/Glyph";
import { DragHandleIcon, GearIcon, PlusIcon, RestartIcon } from "./ui/icons";
import { HintText } from "./ui/Text";
import { color, radius, space } from "./ui/tokens";

// The two actions share one card: each row is a full-width button with an icon, separated by a thin line.
const groupStyle = { display: "flex", flexDirection: "column", gap: 2, marginBottom: space.md, borderRadius: radius.md, overflow: "hidden", background: "rgba(0,0,0,0.3)" } as const;
const actionStyle = { display: "flex", alignItems: "center", justifyContent: "flex-start", gap: space.md, width: "100%", height: 48, padding: `0 ${space.lg}px`, borderRadius: 0 } as const;

// Focusable's typings omit navRef and the cancel-button props; they exist at runtime.
const FocusableAny = Focusable as any;

function Panel() {
  const [terms, setTerms] = useState<TermInfo[]>([]);
  const refresh = () => getOrderedTerminals().then(setTerms).catch((e) => console.error(e));
  // The list also follows what happens without a click here (a terminal exits, a title changes) while the panel is open.
  // Skipped while one is picked up for reordering, and the list is replaced only when something changed.
  const pickedRef = useRef<string | null>(null);
  const shown = useRef("");
  const poll = () =>
    getOrderedTerminals()
      .then((list) => {
        const key = JSON.stringify(list.map((x) => [x.id, x.title, x.command, x.alive]));
        if (pickedRef.current || key === shown.current) return;
        shown.current = key;
        setTerms(list);
      })
      .catch((e) => console.error(e));
  // Reorder (Y picks a terminal up, D-pad moves it, A drops, B cancels); each step is saved in `terminalOrder`.
  const [picked, setPicked] = useState<string | null>(null);
  pickedRef.current = picked;
  const snapshot = useRef<string[]>([]);
  const navRefs = useRef(new Map<string, { current: any }>());
  useEffect(() => {
    if (picked) navRefs.current.get(picked)?.current?.TakeFocus?.();
  }, [picked, terms]);
  const arrange = (ids: string[]) => {
    const byId = new Map(terms.map((x) => [x.id, x] as const));
    setTerms(ids.map((i) => byId.get(i)).filter((x): x is TermInfo => !!x));
    setConfigValue({ terminalOrder: ids });
  };
  const moveTo = (id: string, to: number) => {
    const ids = terms.map((x) => x.id);
    const next = moveId(ids, id, to);
    if (next !== ids) arrange(next);
  };
  const stop = (evt: any) => {
    evt.preventDefault?.();
    evt.stopPropagation?.();
  };
  /** While a terminal is picked up, a press on any of its buttons drops it instead of acting. */
  const act = (fn: () => void) => () => (picked ? setPicked(null) : fn());
  useEffect(() => {
    const timer = setInterval(poll, 2000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    refresh();
    return subscribeClosing(() => {
      refresh();
      setClosed(closedTerminals()); // the list of recoverable terminals changed (closed, restored or really destroyed)
    });
  }, []);
  const [closed, setClosed] = useState(closedTerminals());

  const add = () => addTerminal();
  const launchers = useConfigValue((c) => c.launchers);
  // The menu next to "Add Terminal": one entry per launcher; choosing one opens a terminal running its command. The menu
  // gives focus back to the panel as it closes, so the panel is closed once more after it is gone.
  const launch = (command: string) =>
    addTerminal(command)
      .then(() => setTimeout(() => Navigation.CloseSideMenus(), 300))
      .catch((e) => console.error(e));
  const openLaunchers = (evt: any) =>
    showContextMenu(
      <Menu label={tr("panel.launchers")}>
        {launchers.map((l) => (
          <MenuItem key={l.id} onSelected={() => launch(l.command)}>
            {launcherLabel(l, tr("panel.shell"))}
          </MenuItem>
        ))}
      </Menu>,
      evt?.currentTarget ?? window,
    );
  const close = async (id: string) => {
    await closeTerminal(id);
    refresh();
  };
  const restart = async (id: string) => {
    await restartSession(id).catch((e) => console.error(e));
    refresh();
  };

  return (
    <PanelSection title={tr("panel.terminals")}>
      <PanelSectionRow>
        <Focusable style={groupStyle} flow-children="vertical">
          <Focusable style={{ display: "flex", gap: 2 }} flow-children="horizontal">
            <DialogButton style={{ ...actionStyle, flex: 1, minWidth: 0 }} onClick={add}>
              <PlusIcon />
              {tr("panel.add")}
            </DialogButton>
            {launchers.length > 0 && (
              <DialogButton style={{ ...actionStyle, width: 56, minWidth: 56, padding: 0, justifyContent: "center" }} onClick={openLaunchers} aria-label={tr("panel.launchers")}>
                <DragHandleIcon />
              </DialogButton>
            )}
          </Focusable>
          <DialogButton style={actionStyle} onClick={openSettingsPage}>
            <GearIcon />
            {tr("panel.settings")}
          </DialogButton>
        </Focusable>
      </PanelSectionRow>
      {terms.map((t, index) => {
        let navRef = navRefs.current.get(t.id);
        if (!navRef) navRefs.current.set(t.id, (navRef = { current: null }));
        return (
        <PanelSectionRow key={t.id}>
          <FocusableAny
            style={{ display: "flex", gap: 12, padding: "10px 16px", margin: "0 -16px", outline: picked === t.id ? `2px dashed ${color.accent}` : "none" }}
            flow-children="horizontal"
            navRef={navRef}
            onButtonDown={(evt: any) => {
              const b = evt.detail?.button;
              if (b === Btn.Y) {
                stop(evt);
                if (picked) setPicked(null);
                else if (terms.length > 1) {
                  snapshot.current = terms.map((x) => x.id);
                  setPicked(t.id);
                }
              } else if (picked === t.id) {
                if (b === Btn.UP || b === Btn.DOWN) {
                  stop(evt);
                  moveTo(t.id, index + (b === Btn.UP ? -1 : 1));
                } else if (b === Btn.LEFT || b === Btn.RIGHT) stop(evt);
              }
            }}
            {...(picked ? { onCancelButton: () => { arrange(snapshot.current); setPicked(null); } } : {})}
          >
            <DialogButton style={{ flex: 1, minWidth: 0 }} onClick={act(() => openTerminal(t.id))}>
              {terminalLabel(t, tr("panel.shell"))}
              {t.alive ? "" : " " + tr("panel.exited")}
            </DialogButton>
            {!t.alive && (
              <DialogButton style={{ width: 48, minWidth: 48, padding: 0 }} onClick={act(() => restart(t.id))} aria-label={tr("panel.restart")}>
                <RestartIcon />
              </DialogButton>
            )}
            <DialogButton style={{ width: 48, minWidth: 48, padding: 0 }} onClick={act(() => close(t.id))}>
              ✕
            </DialogButton>
          </FocusableAny>
        </PanelSectionRow>
        );
      })}
      {closed.map((c) => (
        <PanelSectionRow key={c.id}>
          <DialogButton
            onClick={() => {
              restoreClosed(c.id);
              openTerminal(c.id);
            }}
          >
            {tr("panel.restoreClosed", { name: c.title })}
          </DialogButton>
        </PanelSectionRow>
      ))}
      {terms.length > 1 && (
        <HintText pad="4px 0 0" alpha={0.7}>
          <GlyphText text={picked ? tr("cmd.reorderActive") : tr("panel.reorderHint")} />
        </HintText>
      )}
    </PanelSection>
  );
}

const Icon = () => (
  <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="M6 9l3 3-3 3M12 15h5" />
  </svg>
);

export default definePlugin(() => {
  loadConfig();
  startRawInput();
  // Debug handle so CDP can do exactly what the panel button does (do NOT call the Decky API
  // `connect()` from CDP: it hijacks the plugin's event routing).
  (globalThis as any).__deckTerminal = {
    ...(globalThis as any).__deckTerminal,
    add: addTerminal,
    close: closeTerminal,
    destroy: (id: string) => closeTerminal(id, true),
    list: getTerminals,
    closed: closedTerminals,
    setConfig: setConfigValue,
    openSettings: openSettingsPage,
    clearAll: async () => {
      for (const t of await getTerminals()) {
        dropSession(t.id);
        await removeTerminal(t.id);
      }
    },
  };
  routerHook.addRoute(ROUTE, TerminalPage, { exact: true });
  routerHook.addRoute(SETTINGS_ROUTE, SettingsPage, { exact: true });
  return {
    name: "Deck Terminal",
    titleView: <div>Deck Terminal</div>,
    content: <Panel />,
    icon: <Icon />,
    onDismount() {
      routerHook.removeRoute(ROUTE);
      routerHook.removeRoute(SETTINGS_ROUTE);
      disposeAllSessions();
      stopRawInput();
    },
  };
});

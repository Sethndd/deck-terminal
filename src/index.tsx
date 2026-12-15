import { definePlugin, routerHook } from "@decky/api";
import { DialogButton, Focusable, Navigation, PanelSection, PanelSectionRow } from "@decky/ui";
import { useEffect, useState } from "react";
import { getTerminals, removeTerminal, TermInfo } from "./backend";
import { startRawInput, stopRawInput } from "./input/raw";
import { addTerminal, closeTerminal } from "./terminal/tabs";
import { loadConfig, setConfigValue } from "./config";
import { dropSession, disposeAllSessions, restartSession } from "./terminal/store";
import { BUTTONS_ROUTE, ButtonsEditorPage } from "./settings/ButtonsEditor";
import { SETTINGS_ROUTE, SettingsPage } from "./settings/Settings";
import { t as tr } from "./i18n";
import { ROUTE, TerminalPage } from "./terminal/TerminalPage";
import { GearIcon, PlusIcon, RestartIcon } from "./ui/icons";
import { radius, space } from "./ui/tokens";

// The two actions share one card: each row is a full-width button with an icon, separated by a thin line.
const groupStyle = { display: "flex", flexDirection: "column", gap: 2, borderRadius: radius.md, overflow: "hidden", background: "rgba(0,0,0,0.3)" } as const;
const actionStyle = { display: "flex", alignItems: "center", justifyContent: "flex-start", gap: space.md, width: "100%", height: 48, padding: `0 ${space.lg}px`, borderRadius: 0 } as const;

const openSettings = () => {
  Navigation.CloseSideMenus();
  Navigation.Navigate(SETTINGS_ROUTE);
};

const open = (id: string) => {
  Navigation.CloseSideMenus();
  Navigation.Navigate(ROUTE.replace(":id", id));
};

function Panel() {
  const [terms, setTerms] = useState<TermInfo[]>([]);
  const refresh = () => getTerminals().then(setTerms).catch((e) => console.error(e));
  useEffect(() => {
    refresh();
  }, []);

  const add = addTerminal;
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
          <DialogButton style={actionStyle} onClick={add}>
            <PlusIcon />
            {tr("panel.add")}
          </DialogButton>
          <DialogButton style={actionStyle} onClick={openSettings}>
            <GearIcon />
            {tr("panel.settings")}
          </DialogButton>
        </Focusable>
      </PanelSectionRow>
      {terms.map((t) => (
        <PanelSectionRow key={t.id}>
          <Focusable style={{ display: "flex", gap: 12, padding: "10px 16px", margin: "0 -16px" }} flow-children="horizontal">
            <DialogButton style={{ flex: 1, minWidth: 0 }} onClick={() => open(t.id)}>
              {t.title || (t.command ? t.command : tr("panel.shell")) + " " + t.id.slice(0, 4)}
              {t.alive ? "" : " " + tr("panel.exited")}
            </DialogButton>
            {!t.alive && (
              <DialogButton style={{ width: 48, minWidth: 48, padding: 0 }} onClick={() => restart(t.id)} aria-label={tr("panel.restart")}>
                <RestartIcon />
              </DialogButton>
            )}
            <DialogButton style={{ width: 48, minWidth: 48, padding: 0 }} onClick={() => close(t.id)}>
              ✕
            </DialogButton>
          </Focusable>
        </PanelSectionRow>
      ))}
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
    setConfig: setConfigValue,
    clearAll: async () => {
      for (const t of await getTerminals()) {
        dropSession(t.id);
        await removeTerminal(t.id);
      }
    },
  };
  routerHook.addRoute(ROUTE, TerminalPage, { exact: true });
  routerHook.addRoute(SETTINGS_ROUTE, SettingsPage, { exact: true });
  routerHook.addRoute(BUTTONS_ROUTE, ButtonsEditorPage, { exact: true });
  return {
    name: "Deck Terminal",
    titleView: <div>Deck Terminal</div>,
    content: <Panel />,
    icon: <Icon />,
    onDismount() {
      routerHook.removeRoute(ROUTE);
      routerHook.removeRoute(SETTINGS_ROUTE);
      routerHook.removeRoute(BUTTONS_ROUTE);
      disposeAllSessions();
      stopRawInput();
    },
  };
});

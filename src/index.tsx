import { definePlugin, routerHook } from "@decky/api";
import { DialogButton, Focusable, ButtonItem, Navigation, PanelSection, PanelSectionRow } from "@decky/ui";
import { useEffect, useState } from "react";
import { createTerminal, getTerminals, removeTerminal, TermInfo } from "./backend";
import { closeTerminal } from "./terminal/tabs";
import { currentConfig, loadConfig, setConfigValue } from "./config";
import { dropSession, disposeAllSessions } from "./terminal/store";
import { BUTTONS_ROUTE, ButtonsEditorPage } from "./settings/ButtonsEditor";
import { SETTINGS_ROUTE, SettingsPage } from "./settings/Settings";
import { t as tr } from "./i18n";
import { ROUTE, TerminalPage } from "./terminal/TerminalPage";

const open = (id: string) => {
  Navigation.CloseSideMenus();
  Navigation.Navigate(ROUTE.replace(":id", id));
};

async function addTerminal() {
  const id = crypto.randomUUID();
  await createTerminal(id, currentConfig().defaultCommand || null, 24, 80);
  open(id);
}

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

  return (
    <PanelSection title={tr("panel.terminals")}>
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={add}>
          {tr("panel.add")}
        </ButtonItem>
      </PanelSectionRow>
      <PanelSectionRow>
        <ButtonItem
          layout="below"
          onClick={() => {
            Navigation.CloseSideMenus();
            Navigation.Navigate(SETTINGS_ROUTE);
          }}
        >
          {tr("panel.settings")}
        </ButtonItem>
      </PanelSectionRow>
      {terms.map((t) => (
        <PanelSectionRow key={t.id}>
          <Focusable style={{ display: "flex", gap: 12, padding: "10px 16px", margin: "0 -16px" }} flow-children="horizontal">
            <DialogButton style={{ flex: 1, minWidth: 0 }} onClick={() => open(t.id)}>
              {t.title || (t.command ? t.command : "Shell") + " " + t.id.slice(0, 4)}
              {t.alive ? "" : " " + tr("panel.exited")}
            </DialogButton>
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
    },
  };
});

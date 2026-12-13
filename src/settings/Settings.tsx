import { SidebarNavigation } from "@decky/ui";
import { t } from "../i18n";
import { ButtonsSettings } from "./ButtonsEditor";
import { CommandsSettings } from "./CommandsSettings";
import { TerminalSettings } from "./TerminalSettings";

export const SETTINGS_ROUTE = "/deck-terminal/settings";

export function SettingsPage() {
  return (
    // 40px = Steam's top bar.
    <div style={{ marginTop: 40, height: "calc(100% - 40px)" }}>
      <SidebarNavigation
        title={t("settings.title")}
        showTitle
        pages={[
          { title: t("settings.terminal"), content: <TerminalSettings /> },
          { title: t("settings.buttons"), content: <ButtonsSettings /> },
          { title: t("settings.commands"), content: <CommandsSettings /> },
        ]}
      />
    </div>
  );
}

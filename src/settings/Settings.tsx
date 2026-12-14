import { SidebarNavigation } from "@decky/ui";
import { t } from "../i18n";
import { ButtonsSettings } from "./ButtonsEditor";
import { CommandsSettings } from "./CommandsSettings";
import { HelpSettings } from "./HelpSettings";
import { TerminalSettings } from "./TerminalSettings";
import { useSettingsTab } from "./useSettingsTab";

export { SETTINGS_ROUTE } from "../terminal/tabs";

export function SettingsPage() {
  useSettingsTab();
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
          { title: t("settings.help"), content: <HelpSettings /> },
        ]}
      />
    </div>
  );
}

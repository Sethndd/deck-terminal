import { SidebarNavigation } from "@decky/ui";
import { t } from "../i18n";
import { ButtonsSettings } from "./ButtonsSettings";
import { CommandsSettings } from "./CommandsSettings";
import { HelpSettings } from "./HelpSettings";
import { TerminalSettings } from "./TerminalSettings";
import { GamepadIcon, HelpIcon, TerminalIcon, WheelIcon } from "../ui/icons";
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
          { title: t("settings.terminal"), icon: <TerminalIcon />, content: <TerminalSettings /> },
          { title: t("settings.buttons"), icon: <GamepadIcon />, content: <ButtonsSettings /> },
          { title: t("settings.commands"), icon: <WheelIcon />, content: <CommandsSettings /> },
          { title: t("settings.help"), icon: <HelpIcon />, content: <HelpSettings /> },
        ]}
      />
    </div>
  );
}

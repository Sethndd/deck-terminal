import { SidebarNavigation } from "@decky/ui";
import { t } from "../i18n";
import { CommandsSettings } from "./CommandsSettings";
import { TerminalSettings } from "./TerminalSettings";

export const SETTINGS_ROUTE = "/deck-terminal/settings";

const Placeholder = ({ text }: { text: string }) => <div style={{ padding: 24, opacity: 0.7 }}>{text}</div>;

export function SettingsPage() {
  return (
    // 40px = Steam's top bar.
    <div style={{ marginTop: 40, height: "calc(100% - 40px)" }}>
      <SidebarNavigation
        title={t("settings.title")}
        showTitle
        pages={[
          { title: t("settings.terminal"), content: <TerminalSettings /> },
          { title: t("settings.buttons"), content: <Placeholder text="Coming next" /> },
          { title: t("settings.commands"), content: <CommandsSettings /> },
        ]}
      />
    </div>
  );
}

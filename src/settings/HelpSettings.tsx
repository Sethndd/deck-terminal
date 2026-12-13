import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui";
import { resolveBindings } from "../bindings";
import { setConfigValue } from "../config";
import { t } from "../i18n";
import { tutorialLines } from "../tutorial";
import { GlyphText } from "../ui/Glyph";
import { useConfig } from "./useConfig";

export function HelpSettings() {
  const cfg = useConfig();
  return (
    <PanelSection title={t("settings.help")}>
      <div style={{ padding: "4px 16px 8px", opacity: 0.8, fontSize: 13 }}>{t("help.intro")}</div>
      {tutorialLines(resolveBindings(cfg.bindings)).map((l, i) => (
        <div key={i} style={{ padding: "4px 16px", fontSize: 14, lineHeight: 1.4 }}>
          • <GlyphText text={l} />
        </div>
      ))}
      <PanelSectionRow>
        <ButtonItem layout="below" onClick={() => setConfigValue({ tutorialSeen: false })}>
          {t("help.replay")}
        </ButtonItem>
      </PanelSectionRow>
    </PanelSection>
  );
}

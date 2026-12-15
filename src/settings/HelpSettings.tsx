import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui";
import { resolveBindings } from "../bindings";
import { setConfigValue } from "../config";
import { t } from "../i18n";
import { tutorialLines } from "../tutorial";
import { GlyphText } from "../ui/Glyph";
import { HintText } from "../ui/Text";
import { useConfigValue } from "./useConfig";

export function HelpSettings() {
  const bindings = useConfigValue((c) => c.bindings);
  return (
    <PanelSection title={t("settings.help")}>
      <HintText pad="4px 16px 8px" alpha={0.8}>{t("help.intro")}</HintText>
      {tutorialLines(resolveBindings(bindings)).map((l, i) => (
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

import { ButtonItem, PanelSection, PanelSectionRow } from "@decky/ui";
import { resolveBindings } from "../bindings";
import { setConfigValue } from "../config";
import { t } from "../i18n";
import { tutorialSections } from "../tutorial";
import { GlyphText } from "../ui/Glyph";
import { HintText, SectionLabel } from "../ui/Text";
import { fontSize } from "../ui/tokens";
import { useConfigValue } from "./useConfig";

export function HelpSettings() {
  const bindings = useConfigValue((c) => c.bindings);
  const escDoubleTap = useConfigValue((c) => c.escDoubleTap);
  return (
    <PanelSection title={t("settings.help")}>
      <HintText pad="4px 16px 8px" alpha={0.8}>{t("help.intro")}</HintText>
      {tutorialSections(resolveBindings(bindings), escDoubleTap).map((sec) => (
        <div key={sec.title}>
          <SectionLabel>{t(sec.title)}</SectionLabel>
          {sec.lines.map((l, i) => (
            <div key={i} style={{ padding: "4px 16px", fontSize: fontSize.base, lineHeight: 1.4 }}>
              <GlyphText text={l} />
            </div>
          ))}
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

import { resolveBindings } from "../bindings";
import { currentConfig } from "../config";
import { t } from "../i18n";
import { tutorialLines } from "../tutorial";
import { GlyphText } from "../ui/Glyph";
import { color, layer } from "../ui/tokens";

/** First-run card shown over the terminal until the user presses A. */
export function Tutorial() {
  const lines = tutorialLines(resolveBindings(currentConfig().bindings), currentConfig().escDoubleTap);
  return (
    <div
      style={{
        position: "absolute", inset: 0, zIndex: layer.guide, display: "flex", alignItems: "center", justifyContent: "center",
        background: color.scrimHeavy, pointerEvents: "none",
      }}
    >
      <div style={{ width: 640, maxWidth: "88%", padding: "22px 28px", borderRadius: 14, background: color.overlayCard, border: "1px solid rgba(26,159,255,0.5)", color: "#fff", fontFamily: "sans-serif" }}>
        <div style={{ fontSize: 22, fontWeight: 700, marginBottom: 14 }}>{t("tut.title")}</div>
        {lines.map((l, i) => (
          <div key={i} style={{ fontSize: 15, lineHeight: 1.45, margin: "7px 0", opacity: i === lines.length - 1 ? 0.7 : 1 }}>
            <GlyphText text={l} />
          </div>
        ))}
        <div style={{ marginTop: 18, textAlign: "right", fontWeight: 700, color: color.accent }}><GlyphText text={t("tut.start")} /></div>
      </div>
    </div>
  );
}

import { useEffect, useState } from "react";
import { t } from "../i18n";
import { GlyphText } from "../ui/Glyph";
import { OverlayCard, positionStyle } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";
import { useFadeOut } from "../ui/useFadeOut";
import { closedTerminals, subscribeClosing } from "./tabs";

/** While a closed terminal can still be restored: says how, with a bar draining the time left. */
export function CloseToast() {
  const [, bump] = useState(0);
  useEffect(() => subscribeClosing(() => bump((n) => n + 1)), []);
  const list = closedTerminals();
  // `left` is measured while the toast is live, so the bar does not jump to empty while the card fades.
  const live = list.length ? { last: list[list.length - 1], left: Math.max(0, list[list.length - 1].until - Date.now()) } : null;
  const fade = useFadeOut(live);
  if (!fade.shown) return null;
  const { last, left } = fade.shown;
  return (
    <OverlayCard leaving={fade.leaving} onGone={fade.onGone} style={{ ...positionStyle("bottom-center"), padding: "8px 14px", color: color.text, fontSize: fontSize.overlay, lineHeight: 1.3, maxWidth: 420 }}>
      <div style={{ fontWeight: 600 }}>
        <GlyphText text={t("toast.closed", { name: last.title })} />
      </div>
      <div style={{ fontSize: fontSize.overlayNote, opacity: 0.75 }}>
        <GlyphText text={t("toast.restore")} />
      </div>
      <div style={{ marginTop: 6, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
        {/* keyed by the deadline so the bar restarts when a newer terminal is closed */}
        <div key={last.until} style={{ height: "100%", background: color.accent, animation: `deck-terminal-drain ${left}ms linear forwards` }} />
      </div>
    </OverlayCard>
  );
}

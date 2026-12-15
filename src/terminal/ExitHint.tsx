import type { CSSProperties } from "react";
import { t } from "../i18n";
import { OverlayCard } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";

export type HintPosition = "top-right" | "top-left" | "bottom-left" | "bottom-right" | "bottom-center" | "hidden";

const POS: Record<Exclude<HintPosition, "hidden">, CSSProperties> = {
  "top-right": { top: 12, right: 12 },
  "top-left": { top: 12, left: 12 },
  "bottom-left": { bottom: 12, left: 12 },
  "bottom-right": { bottom: 12, right: 12 },
  "bottom-center": { bottom: 12, left: "50%", transform: "translateX(-50%)" },
};

export const HINT_CSS = `
@keyframes deck-terminal-hold { from { width: 0 } to { width: 100% } }
`;

const seconds = (ms: number) => {
  const n = ms / 1000;
  return t(n === 1 ? "time.second" : "time.seconds", { n: ms % 1000 === 0 ? String(n) : n.toFixed(1) });
};

export function ExitHint({ position, visible, holding, holdMs, button }: { position: HintPosition; visible: boolean; holding: boolean; holdMs: number; button: string }) {
  if (position === "hidden" || !(visible || holding)) return null;
  return (
    <OverlayCard
      style={{
        padding: "8px 14px",
        color: color.text,
        fontSize: fontSize.overlay,
        lineHeight: 1.3,
        maxWidth: 380,
        ...POS[position],
      }}
    >
      <div style={{ fontWeight: 600 }}>{holding ? t("hint.exitKeep", { button }) : t("hint.exitHold", { button, time: seconds(holdMs) })}</div>
      {!holding && <div style={{ fontSize: fontSize.overlayNote, opacity: 0.75 }}>{t("hint.exitTap", { button })}</div>}
      {holding && (
        <div style={{ marginTop: 6, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
          <div style={{ height: "100%", background: color.accent, animation: `deck-terminal-hold ${holdMs}ms linear forwards` }} />
        </div>
      )}
    </OverlayCard>
  );
}

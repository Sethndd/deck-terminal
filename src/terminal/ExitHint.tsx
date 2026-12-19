import { t } from "../i18n";
import { OverlayCard, OverlayPosition, positionStyle } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";

export type HintPosition = OverlayPosition;

export const HINT_CSS = `
@keyframes deck-terminal-hold { from { width: 0 } to { width: 100% } }
@keyframes deck-terminal-drain { from { width: 100% } to { width: 0 } }
`;

const seconds = (ms: number) => {
  const n = ms / 1000;
  return t(n === 1 ? "time.second" : "time.seconds", { n: ms % 1000 === 0 ? String(n) : n.toFixed(1) });
};

export function ExitHint({ position, visible, holding, holdMs, button, doubleTapEsc }: { position: HintPosition; visible: boolean; holding: boolean; holdMs: number; button: string; doubleTapEsc: boolean }) {
  if (position === "hidden" || !(visible || holding)) return null;
  return (
    <OverlayCard
      style={{
        padding: "8px 14px",
        color: color.text,
        fontSize: fontSize.overlay,
        lineHeight: 1.3,
        maxWidth: 380,
        ...positionStyle(position),
      }}
    >
      <div style={{ fontWeight: 600 }}>{holding ? t("hint.exitKeep", { button }) : t("hint.exitHold", { button, time: seconds(holdMs) })}</div>
      {!holding && <div style={{ fontSize: fontSize.overlayNote, opacity: 0.75 }}>{t(doubleTapEsc ? "hint.escDouble" : "hint.exitTap", { button })}</div>}
      {holding && (
        <div style={{ marginTop: 6, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
          <div style={{ height: "100%", background: color.accent, animation: `deck-terminal-hold ${holdMs}ms linear forwards` }} />
        </div>
      )}
    </OverlayCard>
  );
}

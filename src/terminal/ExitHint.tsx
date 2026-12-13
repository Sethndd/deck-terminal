import type { CSSProperties } from "react";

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

const seconds = (ms: number) => (ms % 1000 === 0 ? `${ms / 1000} second${ms === 1000 ? "" : "s"}` : `${(ms / 1000).toFixed(1)} seconds`);

export function ExitHint({ position, visible, holding, holdMs, button }: { position: HintPosition; visible: boolean; holding: boolean; holdMs: number; button: string }) {
  if (position === "hidden" || !(visible || holding)) return null;
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 8000,
        pointerEvents: "none",
        padding: "8px 14px",
        borderRadius: 10,
        background: "rgba(20,24,32,0.88)",
        color: "#fff",
        fontSize: 14,
        lineHeight: 1.3,
        maxWidth: 320,
        ...POS[position],
      }}
    >
      <div style={{ fontWeight: 600 }}>{holding ? `Keep holding ${button} to exit...` : `Hold ${button} for ${seconds(holdMs)} to exit`}</div>
      {!holding && <div style={{ fontSize: 12, opacity: 0.7 }}>A quick tap of {button} sends its normal action</div>}
      {holding && (
        <div style={{ marginTop: 6, height: 4, borderRadius: 2, background: "rgba(255,255,255,0.2)", overflow: "hidden" }}>
          <div style={{ height: "100%", background: "#1a9fff", animation: `deck-terminal-hold ${holdMs}ms linear forwards` }} />
        </div>
      )}
    </div>
  );
}

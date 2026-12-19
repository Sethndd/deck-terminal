import type { CSSProperties, ReactNode } from "react";
import { color, FADE_MS, layer, radius } from "./tokens";

/** Where a floating overlay sits over the terminal. */
export type OverlayPosition =
  | "top-left" | "top-center" | "top-right"
  | "middle-left" | "middle-right"
  | "bottom-left" | "bottom-center" | "bottom-right"
  | "hidden";

const EDGE = 12;
const POSITION: Record<Exclude<OverlayPosition, "hidden">, CSSProperties> = {
  "top-left": { top: EDGE, left: EDGE },
  "top-center": { top: EDGE, left: "50%", transform: "translateX(-50%)" },
  "top-right": { top: EDGE, right: EDGE },
  "middle-left": { top: "50%", left: EDGE, transform: "translateY(-50%)" },
  "middle-right": { top: "50%", right: EDGE, transform: "translateY(-50%)" },
  "bottom-left": { bottom: EDGE, left: EDGE },
  "bottom-center": { bottom: EDGE, left: "50%", transform: "translateX(-50%)" },
  "bottom-right": { bottom: EDGE, right: EDGE },
};

/** CSS offsets for an overlay position (the caller hides the overlay itself when it is "hidden"). */
export const positionStyle = (pos: Exclude<OverlayPosition, "hidden">): CSSProperties => POSITION[pos];

/**
 * Translucent card that floats over the terminal (tab strip, exit hint). It never takes input
 * (`pointer-events: none`) and is plain DOM above the xterm canvas, so it does not touch the render path.
 * While `leaving` it fades out (keyframes in `HINT_CSS`) and then calls `onGone`; see `useFadeOut`.
 */
export function OverlayCard({ children, style, leaving = false, onGone }: { children: ReactNode; style?: CSSProperties; leaving?: boolean; onGone?: () => void }) {
  return (
    <div
      onAnimationEnd={(e) => {
        if (leaving && e.target === e.currentTarget) onGone?.();
      }}
      style={{
        position: "absolute",
        zIndex: layer.overlay,
        pointerEvents: "none",
        borderRadius: radius.md,
        background: color.overlay,
        ...(leaving ? { animation: `deck-terminal-fade-out ${FADE_MS}ms ease-out forwards` } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

import type { CSSProperties, ReactNode } from "react";
import { color, layer, radius } from "./tokens";

/**
 * Translucent card that floats over the terminal (tab strip, exit hint). It never takes input
 * (`pointer-events: none`) and is plain DOM above the xterm canvas, so it does not touch the render path.
 */
export function OverlayCard({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute",
        zIndex: layer.overlay,
        pointerEvents: "none",
        borderRadius: radius.md,
        background: color.overlay,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

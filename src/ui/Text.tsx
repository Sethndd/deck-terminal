import type { CSSProperties, ReactNode } from "react";
import { color, fontSize, opacity } from "./tokens";

/** Muted explanatory paragraph shown at the top of a settings page or inside a dialog. */
export function HintText({ children, pad = "8px 16px", alpha = opacity.muted, style }: { children: ReactNode; pad?: string; alpha?: number; style?: CSSProperties }) {
  return <div style={{ padding: pad, opacity: alpha, fontSize: fontSize.small, ...style }}>{children}</div>;
}

/** Small uppercase heading above a group of rows (e.g. "WHEELS"). */
export function SectionLabel({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ padding: "12px 16px 4px", fontSize: fontSize.caption, fontWeight: 700, opacity: 0.6, textTransform: "uppercase", ...style }}>
      {children}
    </div>
  );
}

/** Heading inside the full-screen layout editor (a column title such as "DIRECTIONAL PAD"). */
export function ColumnLabel({ children }: { children: ReactNode }) {
  return <div style={{ fontSize: fontSize.caption, fontWeight: 700, letterSpacing: 1, color: color.line, marginBottom: 6 }}>{children}</div>;
}

import { color } from "./tokens";

/** Visual on/off switch (no behavior of its own: put it inside a focusable button that handles the press). */
export function Switch({ on }: { on: boolean }) {
  return (
    <span style={{ position: "relative", display: "inline-block", flex: "none", width: 44, height: 24, borderRadius: 12, background: on ? color.accent : color.lineDim }}>
      <span style={{ position: "absolute", top: 3, left: on ? 23 : 3, width: 18, height: 18, borderRadius: "50%", background: color.text }} />
    </span>
  );
}

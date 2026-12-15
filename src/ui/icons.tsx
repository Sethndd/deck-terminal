import type { CSSProperties } from "react";

/**
 * Small line icons that inherit the text color. The gear, plus and restart icons follow Feather Icons (MIT, Cole Bemis;
 * see THIRD_PARTY_LICENSES); the others are original.
 */
const base = (size: number | string): { width: number | string; height: number | string; viewBox: string; fill: string; stroke: string; strokeWidth: number; strokeLinecap: "round"; strokeLinejoin: "round" } => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round",
});

export function PlusIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** The usual "drag to reorder" handle: three horizontal bars. */
export function DragHandleIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <path d="M4 8h16M4 12h16M4 16h16" />
    </svg>
  );
}

export function RestartIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <path d="M1 4v6h6" />
      <path d="M3.5 15a9 9 0 1 0 2.1-9.4L1 10" />
    </svg>
  );
}

export function GearIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
    </svg>
  );
}

export function TerminalIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M6 9l3 3-3 3M12 15h5" />
    </svg>
  );
}

export function GamepadIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <rect x="2" y="7" width="20" height="10" rx="5" />
      <path d="M7 10v4M5 12h4" />
      <circle cx="16" cy="11" r="0.8" />
      <circle cx="18.5" cy="13" r="0.8" />
    </svg>
  );
}

export function WheelIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v6M12 15v6M3 12h6M15 12h6" />
    </svg>
  );
}

export function HelpIcon({ size = 22, style }: { size?: number | string; style?: CSSProperties }) {
  return (
    <svg {...base(size)} style={{ flex: "none", ...style }}>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01" />
    </svg>
  );
}

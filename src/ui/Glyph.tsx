import { Fragment } from "react";

/** Steam-Deck-style button glyphs for inline use in text. Tokens: [A] [L2] [UP] [DPAD] [LSTICK] ... */
const FACE: Record<string, string> = { A: "#5cb85c", B: "#e0453a", X: "#3b8eea", Y: "#f2b705" };
const PILL = "#e8ebf0";
const INK = "#10141b";
const H = 22;

function Cross({ arm }: { arm?: "UP" | "DOWN" | "LEFT" | "RIGHT" }) {
  const on = (a: string) => (arm === undefined || arm === a ? "#ffffff" : "#6b7385");
  return (
    <svg width={H} height={H} viewBox="0 0 22 22" style={{ verticalAlign: "middle" }}>
      <rect x={8} y={1} width={6} height={9} rx={1.5} fill={on("UP")} />
      <rect x={8} y={12} width={6} height={9} rx={1.5} fill={on("DOWN")} />
      <rect x={1} y={8} width={9} height={6} rx={1.5} fill={on("LEFT")} />
      <rect x={12} y={8} width={9} height={6} rx={1.5} fill={on("RIGHT")} />
    </svg>
  );
}

export function Glyph({ token }: { token: string }) {
  const style = { verticalAlign: "middle", margin: "0 2px" } as const;
  if (FACE[token]) {
    return (
      <svg width={H} height={H} viewBox="0 0 22 22" style={style}>
        <circle cx={11} cy={11} r={10} fill={FACE[token]} />
        <text x={11} y={15.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#fff" fontFamily="sans-serif">{token}</text>
      </svg>
    );
  }
  if (["L1", "R1", "L2", "R2"].includes(token)) {
    return (
      <svg width={32} height={H} viewBox="0 0 32 22" style={style}>
        <rect x={1} y={2} width={30} height={18} rx={6} fill={PILL} />
        <text x={16} y={15.5} textAnchor="middle" fontSize={12} fontWeight={800} fill={INK} fontFamily="sans-serif">{token}</text>
      </svg>
    );
  }
  if (token === "L3" || token === "R3" || token === "LSTICK" || token === "RSTICK") {
    const label = token === "LSTICK" ? "L" : token === "RSTICK" ? "R" : token;
    return (
      <svg width={H} height={H} viewBox="0 0 22 22" style={style}>
        <circle cx={11} cy={11} r={10} fill={PILL} />
        <circle cx={11} cy={11} r={7.5} fill="none" stroke="#9aa3b5" />
        <text x={11} y={15} textAnchor="middle" fontSize={token.length > 2 ? 11 : 9} fontWeight={800} fill={INK} fontFamily="sans-serif">{label}</text>
      </svg>
    );
  }
  if (token === "VIEW" || token === "MENU") {
    return (
      <svg width={28} height={H} viewBox="0 0 28 22" style={style}>
        <rect x={1} y={2} width={26} height={18} rx={9} fill={PILL} />
        {token === "MENU" ? (
          <g fill={INK}><rect x={8} y={7} width={12} height={2} rx={1} /><rect x={8} y={10} width={12} height={2} rx={1} /><rect x={8} y={13} width={12} height={2} rx={1} /></g>
        ) : (
          <g fill="none" stroke={INK} strokeWidth={1.6}><rect x={8} y={6.5} width={12} height={9} rx={1.5} /><path d="M8 10 H20" /></g>
        )}
      </svg>
    );
  }
  if (token === "DPAD") return <span style={style}><Cross /></span>;
  if (token === "UP" || token === "DOWN" || token === "LEFT" || token === "RIGHT") return <span style={style}><Cross arm={token} /></span>;
  return <span>[{token}]</span>;
}

/** Renders a string where [TOKEN] becomes a glyph. */
export function GlyphText({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\[[A-Z0-9]+\])/).map((part, i) => {
        const m = /^\[([A-Z0-9]+)\]$/.exec(part);
        return <Fragment key={i}>{m ? <Glyph token={m[1]} /> : part}</Fragment>;
      })}
    </>
  );
}

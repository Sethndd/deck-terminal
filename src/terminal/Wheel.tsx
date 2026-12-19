import { t } from "../i18n";
import { currentConfig } from "../config";
import { QuickCommand, SLOTS, entryTypeKey, submits } from "../quickCommands";
import { color, layer } from "../ui/tokens";

const R_IN = 70;
const R_OUT = 205;
const SIZE = 440;
const C = SIZE / 2;

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) => `${C + r * Math.cos(rad(deg))},${C + r * Math.sin(rad(deg))}`;

/** Slice i is centered on the compass direction N, NE, E, ... (slot 0 = up). */
function slicePath(i: number): string {
  const mid = -90 + i * 45;
  const a0 = mid - 22.5 + 1.2;
  const a1 = mid + 22.5 - 1.2;
  return `M ${pt(R_IN, a0)} L ${pt(R_OUT, a0)} A ${R_OUT} ${R_OUT} 0 0 1 ${pt(R_OUT, a1)} L ${pt(R_IN, a1)} A ${R_IN} ${R_IN} 0 0 0 ${pt(R_IN, a0)} Z`;
}

const short = (s: string, n = 13) => (s.length > n ? s.slice(0, n - 1) + "…" : s);

export interface WheelProps {
  slots: Array<QuickCommand | null>;
  /** Name of the wheel, shown in the center while nothing is selected. */
  name?: string;
  selected: number | null;
  page: number;
  pages: number;
  insertOnly: boolean;
}

/** The wheel drawing alone (used by the terminal overlay and by the commands editor). */
export function WheelDiagram({
  slots, name, selected, page, pages, insertOnly, size = SIZE, centerHint,
}: WheelProps & { size?: number; centerHint?: string }) {
  const sel = selected !== null ? slots[selected] : null;
  const showType = currentConfig().wheelShowType;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${SIZE} ${SIZE}`} style={{ fontFamily: "sans-serif" }}>
      {Array.from({ length: SLOTS }, (_, i) => {
        const entry = slots[i];
        const mid = -90 + i * 45;
        const lx = C + ((R_IN + R_OUT) / 2) * Math.cos(rad(mid));
        const ly = C + ((R_IN + R_OUT) / 2) * Math.sin(rad(mid));
        const active = selected === i;
        return (
          <g key={i}>
            <path
              d={slicePath(i)}
              fill={active ? color.accent : entry ? "rgba(30,36,48,0.92)" : "rgba(30,36,48,0.4)"}
              stroke={active ? "#fff" : "rgba(255,255,255,0.15)"}
              strokeWidth={active ? 2 : 1}
            />
            {entry && (
              <text x={lx} y={showType ? ly - 8 : ly} textAnchor="middle" dominantBaseline="middle" fontSize={16} fontWeight={active ? 700 : 500} fill="#fff">
                {short(entry.label)}
              </text>
            )}
            {entry && showType && (
              <text x={lx} y={ly + 11} textAnchor="middle" dominantBaseline="middle" fontSize={12} fill="#fff" opacity={0.65}>
                {t(entryTypeKey(entry))}
              </text>
            )}
          </g>
        );
      })}
      <circle cx={C} cy={C} r={R_IN - 6} fill="rgba(14,18,26,0.95)" stroke="rgba(255,255,255,0.2)" />
      <text x={C} y={C - 14} textAnchor="middle" fontSize={16} fill="#fff" fontWeight={700}>
        {sel ? short(sel.label, 16) : (name ? short(name, 16) : t("wheel.choose"))}
      </text>
      <text x={C} y={C + 6} textAnchor="middle" fontSize={14} fill="rgba(255,255,255,0.7)">
        {sel ? (sel.kind !== "text" ? t("wheel.sendKey") : submits(sel, insertOnly, currentConfig().quickCommandsSubmit) ? t("wheel.run") : t("wheel.insertOnly")) : (centerHint ?? t("wheel.hint"))}
      </text>
      {pages > 1 && (
        <text x={C} y={C + 26} textAnchor="middle" fontSize={13} fill="rgba(255,255,255,0.6)">
          L1 ◂ {page + 1}/{pages} ▸ R1
        </text>
      )}
    </svg>
  );
}

export function Wheel(props: WheelProps) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        zIndex: layer.wheel,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: color.scrimLight,
        pointerEvents: "none",
      }}
    >
      <WheelDiagram {...props} />
      <div style={{ position: "absolute", bottom: 14, left: 0, right: 0, textAlign: "center", color: "rgba(255,255,255,0.8)", fontSize: 15 }}>
        {t(currentConfig().quickCommandsSubmit ? "wheel.footerRun" : "wheel.footerInsert")}
      </div>
    </div>
  );
}

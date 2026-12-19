import { ConfirmModal, DialogButton, DropdownItem, Focusable, showModal } from "@decky/ui";
import { useEffect, useRef, useState } from "react";
import { ACTIONS, ACTION_BY_ID, actionShort } from "../actions";
import { Binding, DEFAULT_BINDINGS, resolveBindings } from "../bindings";
import { currentConfig, setConfigValue } from "../config";
import { t, Key } from "../i18n";
import { Btn } from "../input/buttons";
import { ColumnLabel, HintText } from "../ui/Text";
import { color } from "../ui/tokens";
import { useConfigValue } from "./useConfig";

function sameBinding(a: Binding | undefined, b: Binding | undefined): boolean {
  return (a?.tap ?? "none") === (b?.tap ?? "none") && (a?.hold ?? "none") === (b?.hold ?? "none");
}

/** Explicit values for every field: the backend deep-merges dicts, so omitted fields would linger. */
function writeBinding(button: number, b: Binding) {
  const current = currentConfig().bindings ?? {};
  setConfigValue({ bindings: { ...current, [button]: { tap: b.tap ?? "none", hold: b.hold ?? "none" } } });
}

const resetBinding = (button: number) => writeBinding(button, DEFAULT_BINDINGS[button] ?? { tap: "none", hold: "none" });

const GROUPS = ["Basic", "Editing", "Keys", "Function", "Navigation", "Scroll", "Tools", "Special"] as const;
const tapOptions = GROUPS.map((g) => ({
  label: t(`group.${g}` as Key),
  options: ACTIONS.filter((a) => a.group === g).map((a) => ({ data: a.id, label: a.label })),
})).filter((g) => g.options.length);
const holdOptions = [
  { data: "none", label: t("btn.none") },
  ...GROUPS.map((g) => ({
    label: t(`group.${g}` as Key),
    options: ACTIONS.filter((a) => a.group === g && a.mode === "press" && a.id !== "steam" && a.id !== "none").map((a) => ({ data: a.id, label: a.label })),
  })).filter((g) => g.options.length),
];

function BindingModal({ button, name, closeModal }: { button: number; name: string; closeModal?: () => void }) {
  const start = resolveBindings(currentConfig().bindings)[button] ?? { tap: "none" };
  const [tap, setTap] = useState(start.tap ?? "none");
  const [hold, setHold] = useState(start.hold ?? "none");
  const modifier = ACTION_BY_ID[tap]?.mode === "modifier";
  const shift = tap === "shift"; // the one modifier that can also have a hold action (when held alone)

  return (
    <ConfirmModal
      strTitle={`${t("btn.edit")}: ${name}`}
      strOKButtonText={t("cmd.save")}
      strCancelButtonText={t("cmd.cancel")}
      strMiddleButtonText={t("btn.reset")}
      onOK={() => writeBinding(button, { tap, hold: modifier && !shift ? "none" : hold })}
      onMiddleButton={() => {
        resetBinding(button);
        closeModal?.();
      }}
      closeModal={closeModal}
    >
      <DropdownItem label={t("btn.tapAction")} rgOptions={tapOptions} selectedOption={tap} onChange={(o) => setTap(o.data)} />
      {modifier && !shift ? (
        <HintText alpha={0.7}>{t("btn.modifierNote")}</HintText>
      ) : (
        <DropdownItem label={t("btn.holdAction")} rgOptions={holdOptions} selectedOption={hold} onChange={(o) => setHold(o.data)} />
      )}
      {shift && <HintText alpha={0.7}>{t("btn.shiftHoldNote")}</HintText>}
    </ConfirmModal>
  );
}

// ---- layout (CSS px), modeled on Steam's own controller-layout screen ----------------------------------
// The layout is drawn for 1067 x 500 CSS px. Steam's window is 1067 x 667 CSS px (1280 x 800 on screen, device pixel ratio 1.2)
// and the settings pane has about 768 CSS px for content, so the layout is scaled to 768 / 1067 (a bit less, for margin).
// CSS `zoom` is ignored by Steam's browser here, hence a transform inside a box of the scaled size. Sizes below are CSS px
// before scaling: 17 px becomes ~12 CSS px, about 14.5 px on the screen.
const W = 1067;
const LAYOUT_H = 500;
const ZOOM = 0.71;
/** Width of the label rows around the drawing. */
const ROW_W = 300;
const BLUE = color.accent;
const DIM = color.lineDim;
const LINE = color.line;

interface Entry {
  id: number;
  name: string;
  glyph: string;
  round?: boolean;
}

const E = (id: number, name: string, glyph: string, round = false): Entry => ({ id, name, glyph, round });
const L1 = E(Btn.L1, "L1", "L1"), L2 = E(Btn.L2, "L2", "L2"), R1 = E(Btn.R1, "R1", "R1"), R2 = E(Btn.R2, "R2", "R2");
const VIEW = E(Btn.VIEW, "View", "▤"), MENU = E(Btn.MENU, "Menu", "☰");
const UP = E(Btn.UP, t("btn.dpadUp"), "↑"), DOWN = E(Btn.DOWN, t("btn.dpadDown"), "↓"), LEFT = E(Btn.LEFT, t("btn.dpadLeft"), "←"), RIGHT = E(Btn.RIGHT, t("btn.dpadRight"), "→");
const L3 = E(Btn.L3, t("btn.l3"), "L3", true), R3 = E(Btn.R3, t("btn.r3"), "R3", true);
const A = E(Btn.A, "A", "A", true), B = E(Btn.B, "B", "B", true), X = E(Btn.X, "X", "X", true), Y = E(Btn.Y, "Y", "Y", true);

/** Where each button sits on the drawn Deck (also where the highlight line ends). */
const ANCHOR: Record<number, [number, number]> = {
  [Btn.L1]: [380, 113], [Btn.L2]: [380, 102], [Btn.R1]: [686, 113], [Btn.R2]: [686, 102],
  [Btn.VIEW]: [396, 140], [Btn.MENU]: [670, 140],
  [Btn.UP]: [360, 160], [Btn.DOWN]: [360, 190], [Btn.LEFT]: [345, 175], [Btn.RIGHT]: [375, 175],
  [Btn.L3]: [405, 178], [Btn.R3]: [661, 178],
  [Btn.Y]: [712, 156], [Btn.X]: [698, 170], [Btn.B]: [726, 170], [Btn.A]: [712, 184],
};

// Explicit focus graph: Steam's own navigation only moves along one axis here, so we route D-pad moves ourselves.
type Dir = "u" | "d" | "l" | "r";
const NEXT: Record<number, Partial<Record<Dir, number>>> = {
  [Btn.L1]: { d: Btn.L2, r: Btn.R1 },
  [Btn.L2]: { u: Btn.L1, d: Btn.UP, r: Btn.VIEW },
  [Btn.VIEW]: { l: Btn.L2, r: Btn.MENU, d: Btn.L3 },
  [Btn.MENU]: { l: Btn.VIEW, r: Btn.R2, d: Btn.R3 },
  [Btn.R1]: { l: Btn.L1, d: Btn.R2 },
  [Btn.R2]: { u: Btn.R1, l: Btn.MENU, d: Btn.Y },
  [Btn.UP]: { u: Btn.L2, d: Btn.RIGHT, r: Btn.L3 },
  [Btn.RIGHT]: { u: Btn.UP, d: Btn.DOWN, r: Btn.L3 },
  [Btn.DOWN]: { u: Btn.RIGHT, d: Btn.LEFT, r: Btn.L3 },
  [Btn.LEFT]: { u: Btn.DOWN, r: Btn.L3 },
  [Btn.L3]: { l: Btn.UP, r: Btn.R3, u: Btn.VIEW },
  [Btn.R3]: { l: Btn.L3, r: Btn.Y, u: Btn.MENU },
  [Btn.Y]: { u: Btn.R2, d: Btn.B, l: Btn.R3 },
  [Btn.B]: { u: Btn.Y, d: Btn.X, l: Btn.R3 },
  [Btn.X]: { u: Btn.B, d: Btn.A, l: Btn.R3 },
  [Btn.A]: { u: Btn.X, l: Btn.R3 },
};
const DIR_BY_BUTTON: Record<number, Dir> = { [Btn.UP]: "u", [Btn.DOWN]: "d", [Btn.LEFT]: "l", [Btn.RIGHT]: "r" };
const navRefs = new Map<number, { current: any }>();

function Glyph({ e, active }: { e: Entry; active: boolean }) {
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none",
        minWidth: 26, height: 22, padding: "0 5px", boxSizing: "border-box",
        borderRadius: e.round ? 12 : 4, background: active ? BLUE : "#e8ebf0", color: active ? "#fff" : "#10141b",
        fontSize: 14, fontWeight: 800,
      }}
    >
      {e.glyph}
    </span>
  );
}

function Row({ e, align, focus, setFocus, width = ROW_W }: { e: Entry; align: "left" | "right"; focus: number | null; setFocus: (id: number | null) => void; width?: number }) {
  const bindings = useConfigValue((c) => c.bindings);
  const b = resolveBindings(bindings)[e.id];
  const custom = !sameBinding(b, DEFAULT_BINDINGS[e.id]);
  const active = focus === e.id;
  const FocusableAny = Focusable as any;
  const navRef = useRef<any>(null);
  useEffect(() => {
    navRefs.set(e.id, navRef);
    return () => void navRefs.delete(e.id);
  }, [e.id]);
  const hold = b?.hold && b.hold !== "none" ? b.hold : undefined;
  const text = (
    <span style={{ textAlign: align, minWidth: 0, flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
      <span style={{ fontSize: 17, color: active ? "#fff" : "#e6e9ef" }}>{actionShort(b?.tap)}</span>
      {hold && <span style={{ fontSize: 16, opacity: 0.85 }}>{align === "left" ? "  ·  " : "  ·  "}{t("btn.hold")}: {actionShort(hold)}</span>}
      {custom && <span style={{ color: BLUE }}> •</span>}
    </span>
  );
  return (
    <FocusableAny
      noFocusRing
      navRef={navRef}
      onButtonDown={(evt: any) => {
        const dir = DIR_BY_BUTTON[evt.detail?.button];
        const target = dir ? NEXT[e.id]?.[dir] : undefined;
        if (target !== undefined && navRefs.get(target)?.current) {
          navRefs.get(target)!.current.TakeFocus?.();
          evt.preventDefault?.();
          evt.stopPropagation?.();
        }
      }}
      onGamepadFocus={() => setFocus(e.id)}
      onGamepadBlur={() => setFocus(null)}
      onOKButton={() => showModal(<BindingModal button={e.id} name={e.name} />)}
      onOptionsButton={() => resetBinding(e.id)}
      onOKActionDescription={t("btn.change")}
      onOptionsActionDescription={t("btn.reset")}
      style={{
        display: "flex", alignItems: "center", gap: 10, width, height: 32, padding: "0 8px", boxSizing: "border-box",
        borderRadius: 6, background: active ? "rgba(26,159,255,0.2)" : "transparent",
        outline: active ? `1px solid ${BLUE}` : "none",
        flexDirection: align === "left" ? "row" : "row-reverse",
      }}
    >
      <Glyph e={e} active={active} />
      {text}
    </FocusableAny>
  );
}

const Group = ({ title, children, left, width = 240 }: { title: string; children: any; left: number; width?: number }) => (
  <div style={{ position: "absolute", left, top: 330, width }}>
    <ColumnLabel>{title}</ColumnLabel>
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>{children}</div>
  </div>
);

/** Original line drawing of a handheld (not Valve artwork); the focused button turns blue. */
function Deck({ focus }: { focus: number | null }) {
  const hot = (...ids: number[]) => focus !== null && ids.includes(focus);
  const f = (...ids: number[]) => (hot(...ids) ? BLUE : "none");
  const s = (...ids: number[]) => (hot(...ids) ? "#fff" : LINE);
  return (
    <g strokeWidth={1.2}>
      {/* shoulder buttons */}
      <rect x={345} y={96} width={70} height={7} rx={3} fill={f(Btn.L2)} stroke={s(Btn.L2)} />
      <rect x={345} y={106} width={70} height={9} rx={4} fill={f(Btn.L1)} stroke={s(Btn.L1)} />
      <rect x={651} y={96} width={70} height={7} rx={3} fill={f(Btn.R2)} stroke={s(Btn.R2)} />
      <rect x={651} y={106} width={70} height={9} rx={4} fill={f(Btn.R1)} stroke={s(Btn.R1)} />
      {/* body, screen, trackpads (not bindable) */}
      <rect x={313} y={114} width={440} height={170} rx={70} fill="none" stroke={LINE} strokeWidth={1.4} />
      <rect x={443} y={130} width={180} height={140} rx={4} fill="none" stroke={LINE} />
      <rect x={340} y={208} width={52} height={52} rx={8} fill="none" stroke={DIM} strokeDasharray="3 3" />
      <rect x={674} y={208} width={52} height={52} rx={8} fill="none" stroke={DIM} strokeDasharray="3 3" />
      {/* View / Menu */}
      <rect x={388} y={136} width={16} height={8} rx={3} fill={f(Btn.VIEW)} stroke={s(Btn.VIEW)} />
      <rect x={662} y={136} width={16} height={8} rx={3} fill={f(Btn.MENU)} stroke={s(Btn.MENU)} />
      {/* D-pad */}
      <rect x={354} y={154} width={12} height={16} rx={2} fill={f(Btn.UP)} stroke={s(Btn.UP)} />
      <rect x={354} y={180} width={12} height={16} rx={2} fill={f(Btn.DOWN)} stroke={s(Btn.DOWN)} />
      <rect x={338} y={170} width={16} height={12} rx={2} fill={f(Btn.LEFT)} stroke={s(Btn.LEFT)} />
      <rect x={366} y={170} width={16} height={12} rx={2} fill={f(Btn.RIGHT)} stroke={s(Btn.RIGHT)} />
      {/* sticks */}
      <circle cx={405} cy={178} r={13} fill={f(Btn.L3)} stroke={s(Btn.L3)} />
      <circle cx={661} cy={178} r={13} fill={f(Btn.R3)} stroke={s(Btn.R3)} />
      {/* ABXY */}
      <circle cx={712} cy={156} r={8} fill={f(Btn.Y)} stroke={s(Btn.Y)} />
      <circle cx={698} cy={170} r={8} fill={f(Btn.X)} stroke={s(Btn.X)} />
      <circle cx={726} cy={170} r={8} fill={f(Btn.B)} stroke={s(Btn.B)} />
      <circle cx={712} cy={184} r={8} fill={f(Btn.A)} stroke={s(Btn.A)} />
    </g>
  );
}

// Anchor of the top labels (right edge for the left column, left edge for the right column / centre).
// `w`: row width when the default would run into the next label (Menu has 205 px before R2's label starts).
const TOP: Array<{ e: Entry; side: "left" | "right"; x: number; y: number; w?: number }> = [
  { e: L1, side: "left", x: 24, y: 28 }, { e: L2, side: "left", x: 24, y: 62 },
  { e: R1, side: "right", x: 763, y: 28 }, { e: R2, side: "right", x: 763, y: 62 },
  { e: VIEW, side: "left", x: 232, y: 62 }, { e: MENU, side: "right", x: 555, y: 62, w: 205 },
];

function ButtonsLayout() {
  const [focus, setFocus] = useState<number | null>(null);
  const rowProps = { focus, setFocus };
  return (
    <div style={{ width: W * ZOOM, height: LAYOUT_H * ZOOM, overflow: "hidden" }}>
      <div style={{ position: "relative", width: W, height: LAYOUT_H, transform: `scale(${ZOOM})`, transformOrigin: "0 0" }}>
      <svg width={W} height={330} style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
        <Deck focus={focus} />
        {TOP.filter((r) => r.e.id === focus).map((r) => {
          const [ax, ay] = ANCHOR[r.e.id];
          const x0 = r.side === "left" ? r.x + ROW_W : r.x;
          return <path key={r.e.id} d={`M ${x0} ${r.y + 16} H ${ax} V ${ay}`} fill="none" stroke={BLUE} strokeWidth={2} />;
        })}
      </svg>
      {TOP.map(({ e, side, x, y, w }) => (
        <div key={e.id} style={{ position: "absolute", left: x, top: y }}>
          <Row e={e} align={side === "left" ? "right" : "left"} width={w} {...rowProps} />
        </div>
      ))}
      <div style={{ position: "absolute", left: 24, top: 150, width: 270, fontSize: 16, opacity: 0.75, textAlign: "right" }}>{t("lay.rear")}</div>
      <Group title={t("lay.dpad")} left={24} width={220}>
        {[UP, RIGHT, DOWN, LEFT].map((e) => <Row key={e.id} e={e} align="left" width={220} {...rowProps} />)}
      </Group>
      <Group title={t("lay.lstick")} left={260} width={200}>
        <Row e={L3} align="left" width={200} {...rowProps} />
        <div style={{ fontSize: 16, opacity: 0.75, padding: "4px 8px", maxWidth: 195 }}>{t("lay.stickDpad")}</div>
      </Group>
      <Group title={t("lay.rstick")} left={480} width={200}>
        <Row e={R3} align="left" width={200} {...rowProps} />
      </Group>
      <Group title="A, B, X, Y" left={700} width={355}>
        {[Y, B, X, A].map((e) => <Row key={e.id} e={e} align="left" width={355} {...rowProps} />)}
      </Group>
      </div>
    </div>
  );
}

/** Settings > Buttons: the Steam Deck drawing with every button's action around it; A edits a button, Menu resets it. */
export function ButtonsSettings() {
  return (
    <>
      <HintText>{t("btn.intro")}</HintText>
      <ButtonsLayout />
      <div style={{ padding: "8px 8px 16px" }}>
        <DialogButton
          style={{ width: "100%", minHeight: 44 }}
          onClick={() =>
            showModal(
              <ConfirmModal
                strTitle={t("btn.defaults")}
                strDescription={t("btn.defaultsConfirm")}
                strOKButtonText={t("btn.defaults")}
                strCancelButtonText={t("cmd.cancel")}
                bDestructiveWarning
                onOK={() =>
                  setConfigValue({
                    bindings: Object.fromEntries(Object.entries(DEFAULT_BINDINGS).map(([k, v]) => [k, { tap: v.tap ?? "none", hold: v.hold ?? "none" }])),
                  })
                }
              />,
            )
          }
        >
          {t("btn.defaults")}
        </DialogButton>
      </div>
    </>
  );
}

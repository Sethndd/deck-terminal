import { ConfirmModal, DialogButton, DropdownItem, showModal } from "@decky/ui";
import { useState } from "react";
import { ACTIONS, ACTION_BY_ID, actionLabel } from "../actions";
import { Binding, DEFAULT_BINDINGS, buttonName, glyphToken, resolveBindings } from "../bindings";
import { currentConfig, setConfigValue } from "../config";
import { t, Key } from "../i18n";
import { Btn } from "../input/buttons";
import { GlyphText } from "../ui/Glyph";
import { HintText, SectionLabel } from "../ui/Text";
import { color } from "../ui/tokens";
import { useConfigValue } from "./useConfig";

// DialogButton's typings omit the footer-legend props (Menu button = reset); they exist at runtime.
const DialogButtonAny = DialogButton as any;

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

  return (
    <ConfirmModal
      strTitle={`${t("btn.edit")}: ${name}`}
      strOKButtonText={t("cmd.save")}
      strCancelButtonText={t("cmd.cancel")}
      strMiddleButtonText={t("btn.reset")}
      onOK={() => writeBinding(button, { tap, hold: modifier ? "none" : hold })}
      onMiddleButton={() => {
        resetBinding(button);
        closeModal?.();
      }}
      closeModal={closeModal}
    >
      <DropdownItem label={t("btn.tapAction")} rgOptions={tapOptions} selectedOption={tap} onChange={(o) => setTap(o.data)} />
      {modifier ? (
        <HintText alpha={0.7}>{t("btn.modifierNote")}</HintText>
      ) : (
        <DropdownItem label={t("btn.holdAction")} rgOptions={holdOptions} selectedOption={hold} onChange={(o) => setHold(o.data)} />
      )}
    </ConfirmModal>
  );
}

// ---- the page: one long list, a row per button ------------------------------------------------------------
const SECTIONS: Array<{ title: () => string; note?: () => string; buttons: number[] }> = [
  { title: () => t("lay.shoulders"), buttons: [Btn.L1, Btn.L2, Btn.R1, Btn.R2] },
  { title: () => t("lay.center"), buttons: [Btn.VIEW, Btn.MENU] },
  { title: () => t("lay.dpad"), buttons: [Btn.UP, Btn.RIGHT, Btn.DOWN, Btn.LEFT] },
  { title: () => t("lay.sticks"), note: () => t("lay.stickDpad"), buttons: [Btn.L3, Btn.R3] },
  { title: () => "A, B, X, Y", buttons: [Btn.Y, Btn.B, Btn.X, Btn.A] },
];

const rowStyle = { display: "flex", alignItems: "center", gap: 14, width: "100%", minHeight: 46, padding: "4px 16px", textAlign: "left", justifyContent: "flex-start", marginBottom: 4 } as const;

/** One button: its glyph, what a tap does, what a hold does, and a dot when it differs from the default. */
function ButtonRow({ id }: { id: number }) {
  const bindings = useConfigValue((c) => c.bindings);
  const b = resolveBindings(bindings)[id];
  const custom = !sameBinding(b, DEFAULT_BINDINGS[id]);
  const hold = b?.hold && b.hold !== "none" ? b.hold : undefined;
  const glyph = glyphToken(id);
  const name = buttonName(id);
  return (
    <DialogButtonAny
      style={rowStyle}
      onClick={() => showModal(<BindingModal button={id} name={name} />)}
      onOptionsButton={() => resetBinding(id)}
      onOKActionDescription={t("btn.change")}
      onOptionsActionDescription={t("btn.reset")}
    >
      <span style={{ flex: "none", width: 44, display: "inline-flex", justifyContent: "center" }}>
        <GlyphText text={glyph} />
      </span>
      <span style={{ flex: "none", width: 130, opacity: 0.75 }}>{glyph === `[${name}]` ? "" : name}</span>
      <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {actionLabel(b?.tap)}
        {hold && (
          <span style={{ opacity: 0.7, marginLeft: 12, fontSize: 14 }}>
            {t("btn.hold")}: {actionLabel(hold)}
          </span>
        )}
      </span>
      {custom && <span style={{ flex: "none", width: 10, height: 10, borderRadius: 5, background: color.accent }} />}
    </DialogButtonAny>
  );
}

/** Settings > Buttons: every button on one long page. A edits, Menu resets one button. */
export function ButtonsSettings() {
  return (
    <>
      <HintText>{t("btn.intro")}</HintText>
      {SECTIONS.map((section) => (
        <div key={section.title()}>
          <SectionLabel>{section.title()}</SectionLabel>
          <div style={{ padding: "0 8px" }}>
            {section.buttons.map((id) => (
              <ButtonRow key={id} id={id} />
            ))}
          </div>
          {section.note && <HintText pad="0 16px 4px" alpha={0.7}>{section.note()}</HintText>}
        </div>
      ))}
      <HintText pad="8px 16px" alpha={0.7}>{t("lay.rear")}</HintText>
      <div style={{ padding: "0 8px 16px" }}>
        <DialogButton
          style={{ ...rowStyle, justifyContent: "center", marginTop: 8 }}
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

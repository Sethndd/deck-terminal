import { ButtonItem, ConfirmModal, DialogButton, DropdownItem, Focusable, PanelSection, PanelSectionRow, SliderField, TextField, ToggleField, showModal } from "@decky/ui";
import { DEFAULT_CONFIG, setConfigValue } from "../config";
import { Launcher, launcherLabel, moveLauncher, newLauncher, removeLauncher, updateLauncher } from "../launchers";
import { t } from "../i18n";
import { THEMES, ThemeName } from "../themes";
import { useConfig } from "./useConfig";

const SYM = "'Deck Terminal Symbols'";
const FONTS = [
  { data: `'MesloLGS NF', 'DejaVu Sans Mono', ${SYM}, monospace`, label: t("term.font.meslo") },
  { data: `'JetBrainsMono Nerd Font Mono', 'DejaVu Sans Mono', ${SYM}, monospace`, label: t("term.font.jb") },
  { data: `'DejaVu Sans Mono', ${SYM}, monospace`, label: t("term.font.dejavu") },
  { data: `monospace`, label: t("term.font.mono") },
];

const TOP_BOTTOM = [
  { data: "top-left", label: t("hint.topLeft") },
  { data: "top-center", label: t("hint.topCenter") },
  { data: "top-right", label: t("hint.topRight") },
  { data: "bottom-left", label: t("hint.bottomLeft") },
  { data: "bottom-center", label: t("hint.bottomCenter") },
  { data: "bottom-right", label: t("hint.bottomRight") },
];
// The exit hint is a small pill, so it can also sit on the left or right edge; the tab strip is wide and cannot.
const HINT_POSITIONS = [
  ...TOP_BOTTOM.slice(0, 3),
  { data: "middle-left", label: t("hint.middleLeft") },
  { data: "middle-right", label: t("hint.middleRight") },
  ...TOP_BOTTOM.slice(3),
  { data: "hidden", label: t("hint.hidden") },
];
const TAB_POSITIONS = [...TOP_BOTTOM, { data: "hidden", label: t("hint.hidden") }];

/** Keys restored by "reset": every one is written explicitly so the backend's deep merge cannot keep old values. */
const RESET_KEYS = [
  "fontFamily", "fontFamilyCustom", "fontSize", "lineHeight", "theme", "cursorStyle", "cursorBlink", "scrollback",
  "scrollLines", "defaultCommand", "holdMs", "repeatDelay", "repeatInterval", "keyboardPosition", "hintPosition", "tabStripPosition", "tabSwitchHint",
  "insetTop", "insetBottom", "debugButtons", "settingsTab", "newTerminalOnRight", "escDoubleTap", "closeUndoSeconds",
  "copyOnSelect",
] as const;

export function TerminalSettings() {
  const c = useConfig();
  const set = setConfigValue;
  const slider = (label: string, key: "fontSize" | "lineHeight" | "scrollLines" | "holdMs" | "closeUndoSeconds" | "repeatDelay" | "repeatInterval" | "insetTop" | "insetBottom", min: number, max: number, step: number, suffix?: string, description?: string) => (
    <PanelSectionRow>
      <SliderField
        label={label}
        description={description}
        value={c[key]}
        min={min}
        max={max}
        step={step}
        showValue
        valueSuffix={suffix}
        resetValue={DEFAULT_CONFIG[key]}
        onChange={(v: number) => set({ [key]: v })}
      />
    </PanelSectionRow>
  );

  const setLaunchers = (next: Launcher[]) => set({ launchers: next });
  const deleteLauncher = (l: Launcher) => {
    if (!l.name.trim() && !l.command.trim()) return setLaunchers(removeLauncher(c.launchers, l.id));
    showModal(
      <ConfirmModal
        strTitle={t("cmd.delete")}
        strDescription={t("term.launcher.deleteConfirm", { name: launcherLabel(l, t("panel.shell")) })}
        strOKButtonText={t("cmd.delete")}
        strCancelButtonText={t("cmd.cancel")}
        bDestructiveWarning
        onOK={() => setLaunchers(removeLauncher(c.launchers, l.id))}
      />,
    );
  };
  const resetAll = () =>
    showModal(
      <ConfirmModal
        strTitle={t("term.reset")}
        strDescription={t("term.resetConfirm")}
        strOKButtonText={t("term.reset")}
        strCancelButtonText={t("cmd.cancel")}
        bDestructiveWarning
        onOK={() => set(Object.fromEntries(RESET_KEYS.map((k) => [k, DEFAULT_CONFIG[k]])) as never)}
      />,
    );

  return (
    <>
      <PanelSection title={t("term.appearance")}>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.font")}
            rgOptions={FONTS}
            selectedOption={FONTS.find((f) => f.data === c.fontFamily)?.data ?? FONTS[0].data}
            onChange={(o) => set({ fontFamily: o.data })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <TextField
            label={t("term.font.custom")}
            description={t("term.font.custom.desc")}
            value={c.fontFamilyCustom}
            onChange={(e) => set({ fontFamilyCustom: e.target.value })}
          />
        </PanelSectionRow>
        {slider(t("term.fontSize"), "fontSize", 8, 32, 1, " px")}
        {slider(t("term.lineHeight"), "lineHeight", 1, 1.6, 0.05)}
        <PanelSectionRow>
          <DropdownItem
            label={t("term.theme")}
            rgOptions={(Object.keys(THEMES) as ThemeName[]).map((k) => ({ data: k, label: THEMES[k].label }))}
            selectedOption={c.theme}
            onChange={(o) => set({ theme: o.data })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.cursor")}
            rgOptions={[
              { data: "block", label: t("term.block") },
              { data: "bar", label: t("term.bar") },
              { data: "underline", label: t("term.underline") },
            ]}
            selectedOption={c.cursorStyle}
            onChange={(o) => set({ cursorStyle: o.data })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label={t("term.cursorBlink")} checked={c.cursorBlink} onChange={(v) => set({ cursorBlink: v })} />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.scrollback")}
            rgOptions={[1000, 5000, 10000, 50000, 100000].map((n) => ({ data: n, label: n.toLocaleString() }))}
            selectedOption={c.scrollback}
            onChange={(o) => set({ scrollback: o.data })}
          />
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={t("term.input")}>
        {slider(t("term.holdTime"), "holdMs", 300, 2500, 100, ` ${t("ms")}`, t("term.holdTime.desc"))}
        {slider(t("term.repeatDelay"), "repeatDelay", 100, 1000, 50, ` ${t("ms")}`)}
        {slider(t("term.repeatInterval"), "repeatInterval", 10, 200, 5, ` ${t("ms")}`)}
        {slider(t("term.scrollLines"), "scrollLines", 1, 12, 1)}
        <PanelSectionRow>
          <ToggleField label={t("term.escDouble")} description={t("term.escDouble.desc")} checked={c.escDoubleTap} onChange={(v) => set({ escDoubleTap: v })} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label={t("term.copyOnSelect")} description={t("term.copyOnSelect.desc")} checked={c.copyOnSelect} onChange={(v) => set({ copyOnSelect: v })} />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.keyboardPos")}
            rgOptions={[
              { data: "top", label: t("term.top") },
              { data: "bottom", label: t("term.bottom") },
            ]}
            selectedOption={c.keyboardPosition}
            onChange={(o) => set({ keyboardPosition: o.data })}
          />
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={t("term.terminals")}>
        <PanelSectionRow>
          <TextField
            label={t("term.defaultCommand")}
            description={t("term.defaultCommand.desc")}
            value={c.defaultCommand}
            onChange={(e) => set({ defaultCommand: e.target.value })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label={t("term.settingsTab")} description={t("term.settingsTab.desc")} checked={c.settingsTab} onChange={(v) => set({ settingsTab: v })} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label={t("term.newOnRight")} description={t("term.newOnRight.desc")} checked={c.newTerminalOnRight} onChange={(v) => set({ newTerminalOnRight: v })} />
        </PanelSectionRow>
        {slider(t("term.closeUndo"), "closeUndoSeconds", 3, 60, 1, " s", t("term.closeUndo.desc"))}
      </PanelSection>

      <PanelSection title={t("term.launchers")}>
        <PanelSectionRow>
          <div style={{ opacity: 0.7, fontSize: 13, lineHeight: 1.4 }}>{t("term.launchers.desc")}</div>
        </PanelSectionRow>
        {c.launchers.map((l, i) => (
          <PanelSection key={l.id}>
            <PanelSectionRow>
              <TextField label={t("term.launcher.name")} value={l.name} onChange={(e) => setLaunchers(updateLauncher(c.launchers, l.id, { name: e.target.value }))} />
            </PanelSectionRow>
            <PanelSectionRow>
              <TextField label={t("term.launcher.command")} value={l.command} onChange={(e) => setLaunchers(updateLauncher(c.launchers, l.id, { command: e.target.value }))} />
            </PanelSectionRow>
            <PanelSectionRow>
              <Focusable style={{ display: "flex", gap: 8 }} flow-children="horizontal">
                <DialogButton style={{ flex: 1, minWidth: 0 }} disabled={i === 0} onClick={() => setLaunchers(moveLauncher(c.launchers, l.id, -1))}>
                  {t("cmd.moveUp")}
                </DialogButton>
                <DialogButton style={{ flex: 1, minWidth: 0 }} disabled={i === c.launchers.length - 1} onClick={() => setLaunchers(moveLauncher(c.launchers, l.id, 1))}>
                  {t("cmd.moveDown")}
                </DialogButton>
                <DialogButton style={{ flex: 1, minWidth: 0 }} onClick={() => deleteLauncher(l)}>
                  {t("cmd.delete")}
                </DialogButton>
              </Focusable>
            </PanelSectionRow>
          </PanelSection>
        ))}
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => setLaunchers([...c.launchers, newLauncher()])}>
            {t("term.launcher.add")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>

      <PanelSection title={t("term.layout")}>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.hintPos")}
            rgOptions={HINT_POSITIONS}
            selectedOption={c.hintPosition}
            onChange={(o) => set({ hintPosition: o.data })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.tabPos")}
            rgOptions={TAB_POSITIONS}
            selectedOption={c.tabStripPosition}
            onChange={(o) => set({ tabStripPosition: o.data })}
          />
        </PanelSectionRow>
        <PanelSectionRow>
          <ToggleField label={t("term.tabHint")} description={t("term.tabHint.desc")} checked={c.tabSwitchHint} onChange={(v) => set({ tabSwitchHint: v })} />
        </PanelSectionRow>
        {slider(t("term.insetTop"), "insetTop", 0, 80, 1, " px")}
        {slider(t("term.insetBottom"), "insetBottom", 0, 80, 1, " px")}
        <PanelSectionRow>
          <ToggleField label={t("term.debug")} description={t("term.debug.desc")} checked={c.debugButtons} onChange={(v) => set({ debugButtons: v })} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={resetAll}>
            {t("term.reset")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}

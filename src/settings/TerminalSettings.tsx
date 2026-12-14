import { ButtonItem, DropdownItem, PanelSection, PanelSectionRow, SliderField, TextField, ToggleField } from "@decky/ui";
import { DEFAULT_CONFIG, setConfigValue } from "../config";
import { t } from "../i18n";
import { THEMES, ThemeName } from "../themes";
import { useConfig } from "./useConfig";

const SYM = "'Deck Terminal Symbols'";
const FONTS = [
  { data: `'MesloLGS NF', 'DejaVu Sans Mono', ${SYM}, monospace`, label: "MesloLGS NF (if installed)" },
  { data: `'JetBrainsMono Nerd Font Mono', 'DejaVu Sans Mono', ${SYM}, monospace`, label: "JetBrainsMono Nerd Font (if installed)" },
  { data: `'DejaVu Sans Mono', ${SYM}, monospace`, label: "DejaVu Sans Mono + bundled icons" },
  { data: `monospace`, label: "Monospace (system)" },
];

const HINT_POSITIONS = [
  { data: "top-right", label: t("hint.topRight") },
  { data: "top-left", label: t("hint.topLeft") },
  { data: "bottom-left", label: t("hint.bottomLeft") },
  { data: "bottom-right", label: t("hint.bottomRight") },
  { data: "bottom-center", label: t("hint.bottomCenter") },
  { data: "hidden", label: t("hint.hidden") },
];

/** Keys restored by "reset": every one is written explicitly so the backend's deep merge cannot keep old values. */
const RESET_KEYS = [
  "fontFamily", "fontFamilyCustom", "fontSize", "lineHeight", "theme", "cursorStyle", "cursorBlink", "scrollback",
  "scrollLines", "defaultCommand", "holdMs", "repeatDelay", "repeatInterval", "keyboardPosition", "hintPosition",
  "insetTop", "insetBottom", "debugButtons", "settingsTab", "newTerminalOnRight",
] as const;

export function TerminalSettings() {
  const c = useConfig();
  const set = setConfigValue;
  const slider = (label: string, key: "fontSize" | "lineHeight" | "scrollLines" | "holdMs" | "repeatDelay" | "repeatInterval" | "insetTop" | "insetBottom", min: number, max: number, step: number, suffix?: string, description?: string) => (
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

      <PanelSection title={t("term.behavior")}>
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
        {slider(t("term.holdTime"), "holdMs", 300, 2500, 100, ` ${t("ms")}`, t("term.holdTime.desc"))}
        {slider(t("term.repeatDelay"), "repeatDelay", 100, 1000, 50, ` ${t("ms")}`)}
        {slider(t("term.repeatInterval"), "repeatInterval", 10, 200, 5, ` ${t("ms")}`)}
        {slider(t("term.scrollLines"), "scrollLines", 1, 12, 1)}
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

      <PanelSection title={t("term.layout")}>
        <PanelSectionRow>
          <DropdownItem
            label={t("term.hintPos")}
            rgOptions={HINT_POSITIONS}
            selectedOption={c.hintPosition}
            onChange={(o) => set({ hintPosition: o.data })}
          />
        </PanelSectionRow>
        {slider(t("term.insetTop"), "insetTop", 0, 80, 1, " px")}
        {slider(t("term.insetBottom"), "insetBottom", 0, 80, 1, " px")}
        <PanelSectionRow>
          <ToggleField label={t("term.debug")} description={t("term.debug.desc")} checked={c.debugButtons} onChange={(v) => set({ debugButtons: v })} />
        </PanelSectionRow>
        <PanelSectionRow>
          <ButtonItem layout="below" onClick={() => set(Object.fromEntries(RESET_KEYS.map((k) => [k, DEFAULT_CONFIG[k]])) as never)}>
            {t("term.reset")}
          </ButtonItem>
        </PanelSectionRow>
      </PanelSection>
    </>
  );
}

/** Everything a controller button can do. Bindings (see bindings.ts) refer to these ids. */

import { t } from "./i18n";

export type ActionId = string;

export interface ActionDef {
  id: ActionId;
  label: string;
  group: "Basic" | "Keys" | "Editing" | "Function" | "Navigation" | "Scroll" | "Tools" | "Special";
  /** press: runs when triggered. modifier: active while the button is held (wheel, scroll mode). */
  mode: "press" | "modifier";
  /** Auto-repeat while the button is held (when the binding has no hold action). */
  repeat?: boolean;
  /** Shorter name for tight spots (the labels around the Steam Deck drawing in Settings, Buttons). */
  short?: string;
  /** Repeat interval in ms for this action; default is the `repeatInterval` setting (too fast for word-sized steps). */
  repeatInterval?: number;
  /** Byte sequence for plain key actions. */
  seq?: string;
  help?: string;
}

const key = (id: string, label: string, seq: string, group: ActionDef["group"] = "Keys", repeat = false): ActionDef => ({
  id, label, group, mode: "press", seq, repeat,
});

export const ACTIONS: ActionDef[] = [
  { id: "none", label: t("act.none"), group: "Special", mode: "press", help: "The button does nothing and Steam does not see it." },
  { id: "steam", label: t("act.steam"), group: "Special", mode: "press", help: "Let Steam handle the button as usual." },
  key("enter", "Enter", "\r", "Basic"),
  key("escape", "Escape", "\x1b", "Basic"),
  key("backspace", "Backspace", "\x7f", "Basic", true),
  key("space", "Space", " ", "Basic"),
  key("tab", "Tab", "\t", "Basic"),
  key("shift_tab", "Shift+Tab", "\x1b[Z", "Basic"),
  key("ctrl_c", "Ctrl+C", "\x03"),
  key("ctrl_d", "Ctrl+D", "\x04"),
  key("ctrl_l", "Ctrl+L", "\x0c"),
  key("esc_esc", "Esc Esc", "\x1b\x1b"),
  // Line editing (readline / most shells and TUIs)
  key("ctrl_a", "Ctrl+A (line start)", "\x01", "Editing"),
  key("ctrl_e", "Ctrl+E (line end)", "\x05", "Editing"),
  key("ctrl_k", "Ctrl+K (cut to end)", "\x0b", "Editing"),
  key("ctrl_u", "Ctrl+U (cut to start)", "\x15", "Editing"),
  { ...key("ctrl_w", "Ctrl+W (delete word)", "\x17", "Editing", true), short: "Delete word", repeatInterval: 150 },
  key("ctrl_r", "Ctrl+R (history search)", "\x12", "Editing"),
  key("ctrl_z", "Ctrl+Z (suspend)", "\x1a", "Editing"),
  key("alt_b", "Alt+B (word left)", "\x1bb", "Editing"),
  key("alt_f", "Alt+F (word right)", "\x1bf", "Editing"),
  key("alt_d", "Alt+D (delete word)", "\x1bd", "Editing"),
  key("alt_enter", "Alt+Enter (newline)", "\x1b\r", "Editing"),
  key("insert", "Insert", "\x1b[2~"),
  key("delete", "Delete", "\x1b[3~", "Keys", true),
  key("f1", "F1", "\x1bOP", "Function"),
  key("f2", "F2", "\x1bOQ", "Function"),
  key("f3", "F3", "\x1bOR", "Function"),
  key("f4", "F4", "\x1bOS", "Function"),
  key("f5", "F5", "\x1b[15~", "Function"),
  key("f6", "F6", "\x1b[17~", "Function"),
  key("f7", "F7", "\x1b[18~", "Function"),
  key("f8", "F8", "\x1b[19~", "Function"),
  key("f9", "F9", "\x1b[20~", "Function"),
  key("f10", "F10", "\x1b[21~", "Function"),
  key("f11", "F11", "\x1b[23~", "Function"),
  key("f12", "F12", "\x1b[24~", "Function"),
  key("home", "Home", "\x1b[H"),
  key("end", "End", "\x1b[F"),
  key("pgup", "Page Up", "\x1b[5~"),
  key("pgdn", "Page Down", "\x1b[6~"),
  // Arrows are special: application cursor mode decides the sequence, so no `seq` here.
  { id: "up", label: t("act.up"), group: "Navigation", mode: "press", repeat: true },
  { id: "down", label: t("act.down"), group: "Navigation", mode: "press", repeat: true },
  { id: "left", label: t("act.left"), group: "Navigation", mode: "press", repeat: true },
  { id: "right", label: t("act.right"), group: "Navigation", mode: "press", repeat: true },
  { id: "scroll_up", label: t("act.scroll_up"), group: "Scroll", mode: "press", repeat: true },
  { id: "scroll_down", label: t("act.scroll_down"), group: "Scroll", mode: "press", repeat: true },
  { id: "scroll_top", label: t("act.scroll_top"), group: "Scroll", mode: "press" },
  { id: "scroll_bottom", label: t("act.scroll_bottom"), group: "Scroll", mode: "press" },
  { id: "shift", label: "Shift", group: "Keys", mode: "modifier",
    help: "While held, other buttons send their key with Shift (D-pad = Shift+arrows, Tab = Shift+Tab, ...). Held alone for the hold time, it runs its hold action if it has one." },
  { id: "scroll_mode", label: t("act.scroll_mode"), group: "Scroll", mode: "modifier",
    help: "While held: D-pad Up/Down scroll, Left/Right jump to top/bottom, L1/R1 switch terminal (also scrolls full-screen apps like Claude Code)." },
  { id: "wheel", label: t("act.wheel"), group: "Tools", mode: "modifier",
    help: "While held: D-pad or left stick picks an entry; release to run it." },
  { id: "keyboard", label: t("act.keyboard"), group: "Tools", mode: "press",
    help: "As a hold action, D-pad Up/Down while held opens it at the top/bottom." },
  { id: "copy", label: t("act.copy"), short: t("act.copy.short"), group: "Tools", mode: "press",
    help: "Copy the selected text to the system clipboard (select with Steam + right trackpad, R2 to drag)." },
  { id: "paste", label: t("act.paste"), group: "Tools", mode: "press",
    help: "Paste the system clipboard into the terminal." },
  { id: "tab_prev", label: t("act.tab_prev"), group: "Tools", mode: "press" },
  { id: "tab_next", label: t("act.tab_next"), group: "Tools", mode: "press" },
  { id: "exit", label: t("act.exit"), group: "Tools", mode: "press" },
];

export const ACTION_BY_ID: Record<string, ActionDef> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

/** The short name when the action has one, else its label. */
export const actionShort = (id: string | undefined): string => (id ? ACTION_BY_ID[id]?.short ?? actionLabel(id) : "—");

export const actionLabel = (id: string | undefined): string => (id ? ACTION_BY_ID[id]?.label ?? id : "—");

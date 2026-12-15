/** Everything a controller button can do. Bindings (see bindings.ts) refer to these ids. */

import { t } from "./i18n";

export type ActionId = string;

export interface ActionDef {
  id: ActionId;
  label: string;
  group: "Basic" | "Keys" | "Navigation" | "Scroll" | "Tools" | "Special";
  /** press: runs when triggered. modifier: active while the button is held (wheel, scroll mode). */
  mode: "press" | "modifier";
  /** Auto-repeat while the button is held (when the binding has no hold action). */
  repeat?: boolean;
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
    help: "While held, other buttons send their key with Shift (D-pad = Shift+arrows, Tab = Shift+Tab, ...)." },
  { id: "scroll_mode", label: t("act.scroll_mode"), group: "Scroll", mode: "modifier",
    help: "While held: D-pad Up/Down scroll, Left/Right jump to top/bottom, L1/R1 switch terminal (also scrolls full-screen apps like Claude Code)." },
  { id: "wheel", label: t("act.wheel"), group: "Tools", mode: "modifier",
    help: "While held: D-pad or left stick picks an entry; release to run it." },
  { id: "keyboard", label: t("act.keyboard"), group: "Tools", mode: "press",
    help: "As a hold action, D-pad Up/Down while held opens it at the top/bottom." },
  { id: "tab_prev", label: t("act.tab_prev"), group: "Tools", mode: "press" },
  { id: "tab_next", label: t("act.tab_next"), group: "Tools", mode: "press" },
  { id: "exit", label: t("act.exit"), group: "Tools", mode: "press" },
];

export const ACTION_BY_ID: Record<string, ActionDef> = Object.fromEntries(ACTIONS.map((a) => [a.id, a]));

export const actionLabel = (id: string | undefined): string => (id ? ACTION_BY_ID[id]?.label ?? id : "—");

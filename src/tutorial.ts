import { Bindings, glyphToken } from "./bindings";
import { t } from "./i18n";

/** Lines of the quick guide, built from the user's current bindings (so they stay true after remapping). */
export function tutorialLines(b: Bindings): string[] {
  const entries = Object.entries(b).map(([id, v]) => ({ id: Number(id), ...v }));
  const byTap = (a: string) => entries.find((e) => e.tap === a);
  const byHold = (a: string) => entries.find((e) => e.hold === a);
  const lines: string[] = [];
  const wheel = byTap("wheel");
  if (wheel) {
    lines.push(t("tut.wheel", { btn: glyphToken(wheel.id) }));
    lines.push(t("tut.wheelKeys"));
  }
  const kb = byHold("keyboard");
  if (kb) lines.push(t("tut.keyboard", { btn: glyphToken(kb.id) }));
  const scroll = byTap("scroll_mode");
  if (scroll) {
    lines.push(t("tut.scroll", { btn: glyphToken(scroll.id) }));
    lines.push(t("tut.tabs", { btn: glyphToken(scroll.id) }));
  }
  const exit = byHold("exit");
  if (exit) lines.push(t("tut.exit", { btn: glyphToken(exit.id) }));
  lines.push(t("tut.settings"));
  return lines;
}

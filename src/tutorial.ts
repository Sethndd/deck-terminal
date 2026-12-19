import { Bindings, glyphToken } from "./bindings";
import { Key, t } from "./i18n";

export interface GuideSection {
  title: Key;
  lines: string[];
}

/** The quick guide grouped by topic, built from the user's current bindings (so it stays true after remapping). */
export function tutorialSections(b: Bindings, escDoubleTap = false): GuideSection[] {
  const entries = Object.entries(b).map(([id, v]) => ({ id: Number(id), ...v }));
  const byTap = (a: string) => entries.find((e) => e.tap === a);
  const byHold = (a: string) => entries.find((e) => e.hold === a);
  const sections: GuideSection[] = [];
  const add = (title: Key, lines: string[]) => lines.length && sections.push({ title, lines });

  const wheel = byTap("wheel");
  add("help.sec.wheel", wheel ? [t("tut.wheel", { btn: glyphToken(wheel.id) }), t("tut.wheelKeys")] : []);
  const kb = byHold("keyboard");
  add("help.sec.keyboard", kb ? [t("tut.keyboard", { btn: glyphToken(kb.id) })] : []);
  const scroll = byTap("scroll_mode");
  const exit = byHold("exit");
  add("help.sec.terminals", [
    ...(scroll ? [t("tut.scroll", { btn: glyphToken(scroll.id) }), t("tut.tabs", { btn: glyphToken(scroll.id) })] : []),
    ...(exit ? [t("tut.exit", { btn: glyphToken(exit.id) })] : []),
    ...(exit && escDoubleTap && exit.tap === "escape" ? [t("tut.escDouble", { btn: glyphToken(exit.id) })] : []),
  ]);
  const shift = entries.find((e) => e.tap === "shift" && (e.hold === "backspace" || e.hold === "ctrl_w"));
  const paste = byTap("paste");
  const copy = byHold("copy") ?? byTap("copy");
  add("help.sec.more", [
    ...(shift ? [t(shift.hold === "ctrl_w" ? "tut.shiftDeleteWord" : "tut.shiftDelete", { btn: glyphToken(shift.id) })] : []),
    t("tut.clipboard"),
    ...(paste ? [t("tut.paste", { btn: glyphToken(paste.id) })] : []),
    ...(copy ? [t("tut.copy", { btn: glyphToken(copy.id) })] : []),
    t("tut.settings"),
  ]);
  return sections;
}

/** Flat list of the same lines (the first-run card shows them without headings). */
export const tutorialLines = (b: Bindings, escDoubleTap = false): string[] => tutorialSections(b, escDoubleTap).flatMap((s) => s.lines);

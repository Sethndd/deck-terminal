import { Fragment, useEffect, useState } from "react";
import { currentConfig } from "../config";
import { t } from "../i18n";
import { Glyph } from "../ui/Glyph";
import { GearIcon, PlusIcon } from "../ui/icons";
import { OverlayCard, OverlayPosition, positionStyle } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";
import { useFadeOut } from "../ui/useFadeOut";
import { getOrderedTerminals, SETTINGS_TAB } from "./tabs";

// The gear (Settings) and the plus (new terminal) are actions, not terminals: icons of the same size, each with a thin bar
// on the side facing the terminals.
const ICON_PILL = { display: "flex", alignItems: "center", justifyContent: "center", flex: "none" } as const;
const BAR = { flex: "none", alignSelf: "stretch", width: 2, margin: "2px 0", borderRadius: 1, background: "rgba(255,255,255,0.3)" } as const;

/** Small pill listing the tabs with the current one highlighted; shown briefly after switching. */
export function TabStrip({ current, visible, position, hint = false }: { current: string; visible: boolean; position: OverlayPosition; hint?: boolean }) {
  const [tabs, setTabs] = useState<Array<{ key: string; label: string }>>([]);
  useEffect(() => {
    if (!visible) return;
    let live = true;
    getOrderedTerminals()
      .then((list) => {
        if (!live) return;
        const items = list.map((x, i) => ({ key: x.id, label: x.title || `${t("panel.shell")} ${i + 1}` }));
        if (currentConfig().settingsTab) items.unshift({ key: SETTINGS_TAB, label: t("panel.settings") });
        setTabs(items);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [visible, current]);

  const plus = currentConfig().newTerminalOnRight;
  const show = position !== "hidden" && visible && tabs.length + (plus ? 1 : 0) >= 2;
  // The highlighted tab and the L1 / R1 glyphs stay as they were while the strip fades.
  const fade = useFadeOut(show ? { current, hint } : null);
  if (!fade.shown || position === "hidden") return null;
  current = fade.shown.current;
  hint = fade.shown.hint;
  return (
    <OverlayCard
      leaving={fade.leaving}
      onGone={fade.onGone}
      style={{
        ...positionStyle(position),
        maxWidth: 680,
        display: "flex",
        gap: 6,
        alignItems: "center",
        padding: "6px 8px",
        fontSize: fontSize.overlay,
      }}
    >
      {/* While the scroll-mode button is held, L1 / R1 flank the strip like the shoulders they are. They are fixed in that
          chord (not rebindable), so the glyphs are literal. */}
      {hint && <Glyph token="L1" />}
      {tabs.map((x) => {
        const isSettings = x.key === SETTINGS_TAB;
        return (
          <Fragment key={x.key}>
            <div
              style={{
                padding: "4px 12px",
                borderRadius: 6,
                color: color.text,
                opacity: x.key === current ? 1 : 0.55,
                background: x.key === current ? color.accent : "transparent",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                maxWidth: 190,
                ...(isSettings ? ICON_PILL : {}),
              }}
            >
              {isSettings ? <GearIcon size={18} /> : x.label}
            </div>
            {/* A bar on the inner side marks the gear as a function, not a terminal. */}
            {isSettings && tabs.length > 1 && <div style={BAR} />}
          </Fragment>
        );
      })}
      {plus && (
        <>
          {tabs.length > 0 && <div style={BAR} />}
          <div style={{ padding: "4px 12px", borderRadius: 6, color: color.text, opacity: 0.55, ...ICON_PILL }}>
            <PlusIcon size={18} />
          </div>
        </>
      )}
      {hint && <Glyph token="R1" />}
    </OverlayCard>
  );
}

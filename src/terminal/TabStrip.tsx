import { useEffect, useState } from "react";
import { getTerminals } from "../backend";
import { currentConfig } from "../config";
import { t } from "../i18n";
import { OverlayCard, OverlayPosition, positionStyle } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";
import { SETTINGS_TAB } from "./tabs";

/** Small pill listing the tabs with the current one highlighted; shown briefly after switching. */
export function TabStrip({ current, visible, position }: { current: string; visible: boolean; position: OverlayPosition }) {
  const [tabs, setTabs] = useState<Array<{ key: string; label: string }>>([]);
  useEffect(() => {
    if (!visible) return;
    let live = true;
    getTerminals()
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
  if (position === "hidden" || !visible || tabs.length + (plus ? 1 : 0) < 2) return null;
  return (
    <OverlayCard
      style={{
        ...positionStyle(position),
        maxWidth: 680,
        display: "flex",
        gap: 6,
        padding: "6px 8px",
        fontSize: fontSize.overlay,
      }}
    >
      {tabs.map((x) => (
        <div
          key={x.key}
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
          }}
        >
          {x.label}
        </div>
      ))}
      {plus && <div style={{ padding: "4px 12px", borderRadius: 6, color: color.text, opacity: 0.55 }}>+</div>}
    </OverlayCard>
  );
}

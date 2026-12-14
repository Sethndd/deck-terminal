import { useEffect, useState } from "react";
import { getTerminals } from "../backend";
import { currentConfig } from "../config";
import { t } from "../i18n";
import { SETTINGS_TAB } from "./tabs";

/** Small pill listing the tabs with the current one highlighted; shown briefly after switching. */
export function TabStrip({ current, visible }: { current: string; visible: boolean }) {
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
  if (!visible || tabs.length + (plus ? 1 : 0) < 2) return null;
  return (
    <div
      style={{
        position: "absolute",
        zIndex: 8000,
        pointerEvents: "none",
        top: 12,
        left: "50%",
        transform: "translateX(-50%)",
        maxWidth: 560,
        display: "flex",
        gap: 6,
        padding: "6px 8px",
        borderRadius: 10,
        background: "rgba(20,24,32,0.88)",
        fontSize: 13,
      }}
    >
      {tabs.map((x) => (
        <div
          key={x.key}
          style={{
            padding: "3px 10px",
            borderRadius: 6,
            color: "#fff",
            opacity: x.key === current ? 1 : 0.55,
            background: x.key === current ? "#1a9fff" : "transparent",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: 150,
          }}
        >
          {x.label}
        </div>
      ))}
      {plus && <div style={{ padding: "3px 10px", borderRadius: 6, color: "#fff", opacity: 0.55 }}>+</div>}
    </div>
  );
}

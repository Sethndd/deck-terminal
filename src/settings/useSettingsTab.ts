import { useEffect } from "react";
import { clearActiveTab, goTab, setActiveTab, SETTINGS_TAB } from "../terminal/tabs";

// Raw digital source ids (see docs/HANDOFF.md): R2 29, L1 30, R1 31.
const R2 = 29;
const L1 = 30;
const R1 = 31;

/**
 * Marks the Settings page as the current tab and lets R2 + L1/R1 switch tabs from here too.
 * The raw channel is used because Steam's own focus tree, not our code, owns the buttons on this page.
 */
export function useSettingsTab(): void {
  useEffect(() => {
    setActiveTab(SETTINGS_TAB);
    let r2 = false;
    let reg: { unregister?: () => void } | undefined;
    try {
      reg = (globalThis as any).SteamClient?.Input?.RegisterForControllerInputMessages?.(
        (_controller: number, source: number, pressed: boolean) => {
          if (source === R2) r2 = pressed;
          else if (pressed && r2 && (source === L1 || source === R1)) goTab(source === L1 ? -1 : 1);
        },
      );
    } catch (e) {
      console.warn("[deck-terminal] raw controller channel unavailable", e);
    }
    return () => {
      reg?.unregister?.();
      clearActiveTab(SETTINGS_TAB);
    };
  }, []);
}

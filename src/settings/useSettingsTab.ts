import { useEffect } from "react";
import { isRawHeld, RAW, subscribeRaw } from "../input/raw";
import { clearActiveTab, goTab, setActiveTab, SETTINGS_TAB } from "../terminal/tabs";

/**
 * Marks the Settings page as the current tab and lets R2 + L1/R1 switch tabs from here too.
 * The raw channel is used because Steam's own focus tree, not our code, owns the buttons on this page.
 * R2 is read from the plugin-wide raw state, so keeping it held across page changes keeps working.
 */
export function useSettingsTab(): void {
  useEffect(() => {
    setActiveTab(SETTINGS_TAB);
    const off = subscribeRaw((source, pressed) => {
      if (pressed && isRawHeld(RAW.R2) && (source === RAW.L1 || source === RAW.R1)) goTab(source === RAW.L1 ? -1 : 1);
    });
    return () => {
      off();
      clearActiveTab(SETTINGS_TAB);
    };
  }, []);
}

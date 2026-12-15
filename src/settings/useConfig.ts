import { useEffect, useState } from "react";
import { Config, currentConfig, subscribeConfig } from "../config";

/** Re-render when settings change; returns the live config. Prefer `useConfigValue` for a single field. */
export function useConfig(): Config {
  const [, bump] = useState(0);
  useEffect(() => subscribeConfig(() => bump((n) => n + 1)), []);
  return currentConfig();
}

/**
 * Re-render only when the selected part of the config changes (compared with `Object.is`), so a slider moving
 * elsewhere does not redraw this component. `select` must return an existing reference (e.g. `c.wheels`), not a
 * freshly built object, or it will always count as changed.
 */
export function useConfigValue<T>(select: (c: Config) => T): T {
  const [value, setValue] = useState(() => select(currentConfig()));
  useEffect(() => {
    const sync = () => setValue((prev) => {
      const next = select(currentConfig());
      return Object.is(prev, next) ? prev : next;
    });
    sync();
    return subscribeConfig(sync);
  }, []);
  return value;
}

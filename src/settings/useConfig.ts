import { useEffect, useState } from "react";
import { Config, currentConfig, subscribeConfig } from "../config";

/** Re-render when settings change; returns the live config. */
export function useConfig(): Config {
  const [, bump] = useState(0);
  useEffect(() => subscribeConfig(() => bump((n) => n + 1)), []);
  return currentConfig();
}

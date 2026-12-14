import { Navigation } from "@decky/ui";
import { getTerminals, removeTerminal } from "../backend";
import { currentConfig } from "../config";
import { dropSession } from "./store";

/**
 * Tabs, like desktops: an optional Settings tab on the far left, then the terminals in creation order
 * (the backend keeps insertion order). Switching never wraps around.
 */
export const TERMINAL_ROUTE = "/deck-terminal/terminals/:id";
export const SETTINGS_ROUTE = "/deck-terminal/settings";
export const SETTINGS_TAB = "settings";

/** What the terminal page offers so that code outside it can leave the page safely. */
export interface PageHandle {
  /** Release the stacking override: Steam never unmounts the page otherwise (see CLAUDE.md). */
  release: () => void;
  /** Leave to Steam (same path as holding the exit button). */
  exit: () => void;
}

let active: string | null = null;
let page: PageHandle | null = null;

export const setActiveTab = (tab: string) => {
  active = tab;
};
export const clearActiveTab = (tab: string) => {
  if (active === tab) active = null;
};
export const registerPage = (h: PageHandle): (() => void) => {
  page = h;
  return () => {
    if (page === h) page = null;
  };
};

const terminalPath = (id: string) => TERMINAL_ROUTE.replace(":id", id);

export async function listTabs(): Promise<string[]> {
  const ids = (await getTerminals()).map((t) => t.id);
  return currentConfig().settingsTab ? [SETTINGS_TAB, ...ids] : ids;
}

/** Go to the next (+1) or previous (-1) tab. Does nothing at either end. */
export async function goTab(delta: number): Promise<void> {
  if (!active) return;
  const tabs = await listTabs();
  const from = tabs.indexOf(active);
  if (from < 0) return;
  const target = tabs[from + delta];
  if (target === undefined) return;
  if (target === SETTINGS_TAB) {
    page?.release(); // leaving the terminal page for another route
    Navigation.Navigate(SETTINGS_ROUTE);
  } else {
    Navigation.Navigate(terminalPath(target));
  }
}

/**
 * Close a terminal for good. If it is the one on screen, first move to a neighbour (previous, else next, else
 * leave to Steam): destroying the session under a mounted page left a black screen.
 */
export async function closeTerminal(id: string): Promise<void> {
  if (active === id) {
    const ids = (await getTerminals()).map((t) => t.id);
    const i = ids.indexOf(id);
    const target = ids[i - 1] ?? ids[i + 1];
    if (target) Navigation.Navigate(terminalPath(target));
    else page?.exit();
    // Let the page switch away before its session is destroyed.
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  dropSession(id);
  await removeTerminal(id);
}

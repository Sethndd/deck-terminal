import { Navigation } from "@decky/ui";
import { createTerminal, getTerminals, removeTerminal, TermInfo } from "../backend";
import { currentConfig } from "../config";
import { applyOrder } from "./orderLogic";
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

/** Every route this plugin owns starts with this. */
export const PLUGIN_PREFIX = "/deck-terminal/";

interface RouterHistory {
  location?: { pathname?: string };
  replace?: (path: string) => void;
}

/** Steam's router history of the main Game Mode window (same object `Navigation` pushes to). Null if Steam changed. */
const steamHistory = (): RouterHistory | null => {
  const win = (globalThis as any).SteamUIStore?.WindowStore?.GamepadUIMainWindowInstance;
  return win?.m_history ?? win?.History ?? null;
};

/** The route on screen, or "" when it cannot be read. */
export const currentPath = (): string => steamHistory()?.location?.pathname ?? "";

export const onPluginRoute = (): boolean => currentPath().startsWith(PLUGIN_PREFIX);

/**
 * Go to a route. From Steam it pushes (so "back" returns to Steam); between plugin routes it replaces the entry,
 * so the history never piles up terminal routes (a pile made "leave to Steam" land on another terminal, and Steam's own
 * back then re-opened one: a loop).
 */
export function navigate(path: string): void {
  const h = steamHistory();
  if (h?.replace && onPluginRoute()) h.replace(path);
  else Navigation.Navigate(path);
}

/** Go to the library without adding a history entry when we are on a plugin route. */
export function goLibrary(): void {
  navigate("/library/home");
}

/** How long a closed terminal can still be brought back before it is destroyed for real (setting `closeUndoSeconds`). */
const closeUndoMs = (): number => Math.max(1, currentConfig().closeUndoSeconds) * 1000;

export interface ClosedTerm {
  id: string;
  title: string;
  /** Epoch ms when it will really be destroyed. */
  until: number;
}
const closing: Array<ClosedTerm & { timer: number }> = [];
const closingListeners = new Set<() => void>();
const notifyClosing = () => closingListeners.forEach((fn) => fn());

/** Terminals closed but still recoverable, oldest first. */
export const closedTerminals = (): ClosedTerm[] => closing.map(({ id, title, until }) => ({ id, title, until }));
export const subscribeClosing = (fn: () => void): (() => void) => {
  closingListeners.add(fn);
  return () => void closingListeners.delete(fn);
};

/** The terminals in the order the user arranged them (panel reorder), then any newer ones; closed-but-recoverable ones are hidden. */
export const getOrderedTerminals = async (): Promise<TermInfo[]> =>
  applyOrder(await getTerminals(), currentConfig().terminalOrder ?? []).filter((x) => !closing.some((c) => c.id === x.id));

export async function listTabs(): Promise<string[]> {
  const ids = (await getOrderedTerminals()).map((t) => t.id);
  return currentConfig().settingsTab ? [SETTINGS_TAB, ...ids] : ids;
}

/**
 * Create a terminal and show it (same path as the panel's "Add Terminal"). `command` is a launcher's command; without it
 * the default command runs. An empty string is a plain login shell.
 */
export async function addTerminal(command?: string): Promise<void> {
  const id = crypto.randomUUID();
  await createTerminal(id, (typeof command === "string" ? command : currentConfig().defaultCommand) || null, 24, 80);
  active = id;
  Navigation.CloseSideMenus();
  navigate(terminalPath(id));
}

let creating = false;

/**
 * Go to the next (+1) or previous (-1) tab. Past the left end nothing happens; past the right end a new terminal is
 * opened (when `newTerminalOnRight` is on). Several quick presses create only one.
 */
export async function goTab(delta: number): Promise<void> {
  if (!active || creating) return;
  const tabs = await listTabs();
  const from = tabs.indexOf(active);
  if (from < 0) return;
  const target = tabs[from + delta];
  if (target === undefined) {
    if (delta > 0 && currentConfig().newTerminalOnRight) {
      creating = true;
      try {
        await addTerminal();
      } finally {
        creating = false;
      }
    }
    return;
  }
  active = target; // before the page mounts, so quick repeated presses keep moving
  if (target === SETTINGS_TAB) {
    page?.release(); // leaving the terminal page for another route
    navigate(SETTINGS_ROUTE);
  } else {
    navigate(terminalPath(target));
  }
}

/**
 * Close a terminal, with a way back: it disappears from the tabs at once (moving to a neighbour, else leaving to Steam, if
 * it is the one on screen) but only is destroyed after `closeUndoSeconds`, so `restoreClosed` can bring it back with its
 * scrollback and its process. Destroying the session under a mounted page left a black screen, hence the move first.
 */
export async function closeTerminal(id: string, immediate = false): Promise<void> {
  if (closing.some((c) => c.id === id)) return;
  const all = await getOrderedTerminals();
  const info = all.find((x) => x.id === id);
  if (!info) return;
  if (active === id) {
    const ids = all.map((x) => x.id);
    const i = ids.indexOf(id);
    const target = ids[i - 1] ?? ids[i + 1];
    if (target) navigate(terminalPath(target));
    else page?.exit();
  }
  if (immediate) {
    // For scripts: no way back. Let the page switch away before its session is destroyed.
    await new Promise((resolve) => setTimeout(resolve, 300));
    dropSession(id);
    await removeTerminal(id);
    return;
  }
  const ms = closeUndoMs();
  const until = Date.now() + ms; // the toast drains until this same moment
  const timer = window.setTimeout(() => void destroyClosed(id), ms);
  closing.push({ id, title: info.title || `${info.command || "shell"}`, until, timer });
  notifyClosing();
}

async function destroyClosed(id: string): Promise<void> {
  const i = closing.findIndex((c) => c.id === id);
  if (i < 0) return;
  closing.splice(i, 1);
  dropSession(id);
  await removeTerminal(id).catch((e) => console.error(e));
  notifyClosing();
}

/** Cancel the pending destruction of a closed terminal (the newest one when no id is given). Returns its id. */
export function restoreClosed(id?: string): string | null {
  const i = id ? closing.findIndex((c) => c.id === id) : closing.length - 1;
  if (i < 0) return null;
  const [c] = closing.splice(i, 1);
  window.clearTimeout(c.timer);
  notifyClosing();
  return c.id;
}

/** Bring back the newest closed terminal and show it. */
export function restoreLastClosed(): void {
  const id = restoreClosed();
  if (id) navigate(terminalPath(id));
}

/** Open a terminal from the panel (closes the side menu first). */
export function openTerminal(id: string): void {
  Navigation.CloseSideMenus();
  navigate(terminalPath(id));
}

export function openSettingsPage(): void {
  Navigation.CloseSideMenus();
  navigate(SETTINGS_ROUTE);
}

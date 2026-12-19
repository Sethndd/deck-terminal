/**
 * Launchers: named commands that open a new terminal from the Quick Access panel (the menu next to "Add Terminal").
 * Stored in config.json as `launchers`. Pure helpers only, no Steam or backend imports.
 */
export interface Launcher {
  id: string;
  name: string;
  /** Run by the login shell like the default command, so `cd ~/src/app && claude` works. Empty = a plain login shell. */
  command: string;
}

export const newLauncherId = (): string => Math.random().toString(36).slice(2, 10);

export const newLauncher = (name = "", command = ""): Launcher => ({ id: newLauncherId(), name, command });

/** What the menu shows for a launcher: its name, else its command, else a placeholder. */
export const launcherLabel = (l: Launcher, fallback: string): string => l.name.trim() || l.command.trim() || fallback;

/** A copy of `list` with the launcher `id` moved by `delta` places; the same array when the move is invalid or does nothing. */
export function moveLauncher(list: Launcher[], id: string, delta: number): Launcher[] {
  const from = list.findIndex((l) => l.id === id);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= list.length || delta === 0) return list;
  const out = [...list];
  const [item] = out.splice(from, 1);
  out.splice(to, 0, item);
  return out;
}

/** A copy of `list` with the launcher `id` patched. */
export const updateLauncher = (list: Launcher[], id: string, patch: Partial<Omit<Launcher, "id">>): Launcher[] =>
  list.map((l) => (l.id === id ? { ...l, ...patch } : l));

export const removeLauncher = (list: Launcher[], id: string): Launcher[] => list.filter((l) => l.id !== id);

/** Drops anything in stored config that is not a launcher, so a hand-edited file cannot break the panel. */
export function sanitizeLaunchers(raw: unknown): Launcher[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((x): x is Partial<Launcher> => !!x && typeof x === "object")
    .map((x) => ({ id: typeof x.id === "string" && x.id ? x.id : newLauncherId(), name: String(x.name ?? ""), command: String(x.command ?? "") }));
}

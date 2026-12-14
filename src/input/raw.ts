/**
 * Plugin-wide view of Steam's raw controller channel (SteamClient.Input.RegisterForControllerInputMessages).
 *
 * Pages come and go while the player keeps a button down (R2 + L1/R1 switches tabs and remounts the page), so
 * "which buttons are held" cannot live inside a page. This module keeps it for the whole plugin lifetime.
 * Source ids: see docs/STEAM_FACTS.md (D-pad 20-23, L2 28, R2 29, L1 30, R1 31).
 */
export const RAW = { L2: 28, R2: 29, L1: 30, R1: 31 } as const;

type Listener = (source: number, pressed: boolean) => void;

const held = new Set<number>();
const listeners = new Set<Listener>();
let reg: { unregister?: () => void } | undefined;
let started = false;

export function startRawInput(): void {
  if (started) return;
  started = true;
  held.clear();
  try {
    reg = (globalThis as any).SteamClient?.Input?.RegisterForControllerInputMessages?.(
      (_controller: number, source: number, pressed: boolean) => {
        if (pressed) held.add(source);
        else held.delete(source);
        listeners.forEach((fn) => fn(source, pressed)); // state is updated before anyone is told
      },
    );
  } catch (e) {
    console.warn("[deck-terminal] raw controller channel unavailable", e);
  }
}

export function stopRawInput(): void {
  reg?.unregister?.();
  reg = undefined;
  started = false;
  held.clear();
}

export const isRawHeld = (source: number): boolean => held.has(source);

export function subscribeRaw(fn: Listener): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

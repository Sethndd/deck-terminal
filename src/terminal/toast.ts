/** A short message over the terminal ("Copied to clipboard"). One at a time: a new one replaces the one on screen. */
export interface ToastMsg {
  id: number;
  text: string;
  ms: number;
}

let current: ToastMsg | null = null;
let nextId = 1;
const listeners = new Set<(m: ToastMsg | null) => void>();

export const currentToast = (): ToastMsg | null => current;

export function showToast(text: string, ms = 1800): void {
  current = { id: nextId++, text, ms };
  listeners.forEach((fn) => fn(current));
}

export function subscribeToast(fn: (m: ToastMsg | null) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

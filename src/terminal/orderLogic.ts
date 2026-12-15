/** Pure helpers for the user's terminal order (stored in config `terminalOrder`); no Steam or backend imports. */

/**
 * `items` sorted by their position in `order`; items not listed there (e.g. a terminal created later) keep the backend's
 * order and go after the listed ones. Ids in `order` that no longer exist are ignored.
 */
export function applyOrder<T extends { id: string }>(items: T[], order: string[]): T[] {
  const rank = new Map(order.map((id, i) => [id, i] as const));
  const known = items.filter((x) => rank.has(x.id)).sort((a, b) => rank.get(a.id)! - rank.get(b.id)!);
  return [...known, ...items.filter((x) => !rank.has(x.id))];
}

/** A copy of `ids` with `id` moved to index `to`; the same array when the move is invalid or does nothing. */
export function moveId(ids: string[], id: string, to: number): string[] {
  const from = ids.indexOf(id);
  if (from < 0 || to < 0 || to >= ids.length || to === from) return ids;
  const out = [...ids];
  out.splice(from, 1);
  out.splice(to, 0, id);
  return out;
}

# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log`). Mark an entry *(in progress)* while someone is working on it.

1. **Public release.** README, attributions (`THIRD_PARTY_LICENSES`) and package metadata are done (2026-12-14). Left: screenshots
   in the README, confirm the MIT license, `plugin.json` image, versioning, Decky store layout, then make the repo public.
2. **Translate action names** (`src/actions.ts` labels, wheel overlay text, ExitHint, steam-keyboard strings) to ES via `t()`.
3. **Verify on hardware / not yet tested:** physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), exit hint pill visually, wheel diagonals with a real stick,
   bars covered on every entry (5 tries), `tput cols; tput lines` vs visible grid.
4. Terminal reordering in the panel (switching itself is done, see `docs/STEAM_FACTS.md`).
5. Right-stick scroll or raw sticks: only if a Steam API exposes them (see raw channel notes).
6. Quick commands: richer entry types (multi-line, run in a new terminal), import/export; per-slot icons.
7. Settings polish: restore-all button, keyboard-open delay, per-terminal command presets (e.g. "Claude Code" shortcut button).
8. Backend restart/respawn button for an exited terminal in the panel (A restarts it inside the page today).
9. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).

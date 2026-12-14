# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log`). Mark an entry *(in progress)* while someone is working on it.

1. **Public release (outside the Decky store).** Packaging (`scripts/package.sh`), README install section and metadata are done. Screenshots are in `docs/screenshots/`. Left: a plugin image, confirm the MIT license, make the repo public and attach the ZIP to a GitHub release. The official store
   is closed to us: its policy rejects plugins written mostly with generative AI.
2. **Verify on hardware / not yet tested:** physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), exit hint pill visually, wheel diagonals with a real stick,
   bars covered on every entry (5 tries), `tput cols; tput lines` vs visible grid.
3. Terminal reordering in the panel (switching itself is done, see `docs/STEAM_FACTS.md`).
4. Right-stick scroll or raw sticks: only if a Steam API exposes them (see raw channel notes).
5. Quick commands: richer entry types (multi-line, run in a new terminal), import/export; per-slot icons.
6. Settings polish: restore-all button, keyboard-open delay, per-terminal command presets (e.g. "Claude Code" shortcut button).
7. Backend restart/respawn button for an exited terminal in the panel (A restarts it inside the page today).
8. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).

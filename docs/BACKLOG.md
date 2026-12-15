# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log`). Mark an entry *(in progress)* while someone is working on it.

1. **Redesign the UX** *(important, scope to define)*. Review the whole flow (panel, tabs, wheel, settings) as one coherent experience.
2. **Quick commands rework** *(in progress)*. Done: cohesive default wheels (Claude Code, Shell, Keys), wheels as named units
   (on/off, reorder, duplicate, delete), Enter behavior as a setting plus a per-entry override, X = the opposite once, and key
   chords (Ctrl/Alt/Shift + any key) built in the entry editor with toggles and a key dropdown.
   **Needs more work:** the chord builder is functional but clunky (3 toggles plus a ~75-item dropdown). Research a better way
   to define shortcuts, for example recording the next key from the Steam keyboard (unverified: does its Ctrl emit a real
   modifier?), or typing a syntax such as `{ctrl+z}` inside text entries.
   Left: create/edit entries from the wheel itself with Y and the Steam keyboard (no trip to Settings); optionally save the text
   currently typed in the shell as an entry; wheel import/export; context-aware default wheel (by the terminal title).
3. **Public release (outside the Decky store).** Packaging (`scripts/package.sh`), README install section and metadata are done. Screenshots are in `docs/screenshots/`. Left: a plugin image, confirm the MIT license, make the repo public and attach the ZIP to a GitHub release. The official store
   is closed to us: its policy rejects plugins written mostly with generative AI.
4. **Verify on hardware / not yet tested:** physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), exit hint pill visually, wheel diagonals with a real stick,
   bars covered on every entry (5 tries), `tput cols; tput lines` vs visible grid.
5. Terminal reordering in the panel (switching itself is done, see `docs/STEAM_FACTS.md`).
6. Right-stick scroll or raw sticks: only if a Steam API exposes them (see raw channel notes).
7. Quick commands: richer entry types (multi-line, run in a new terminal); per-slot icons. Known: multi-line text is sent with `term.paste` plus a trailing \r, which a bracketed paste does not treat as Enter.
8. Settings polish: restore-all button, keyboard-open delay, per-terminal command presets (e.g. "Claude Code" shortcut button).
9. Backend restart/respawn button for an exited terminal in the panel (A restarts it inside the page today).
10. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).

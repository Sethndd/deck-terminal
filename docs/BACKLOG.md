# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log`). Mark an entry *(in progress)* while someone is working on it.

1. **Redesign the UX** *(in progress)*. Proposals and real-device captures of the old UI: `docs/audit/` (AUDIT.md, mockups/).
   Shipped: shared tokens/components (`src/ui/`), panel with one card + icons, Settings > Terminal regrouped (reset asks to
   confirm), wheel list with switch + touch drag + Y reorder, overlays at 14-16 px with the exit hint and tab strip never shown
   together. Left, in order: (a) categorised action picker with a much longer action list (Modifiers Shift/Ctrl/Alt, line editing
   Ctrl+A/E/U/W/K/R/Z, Insert/Delete, F1-F12, Alt+Enter, paste/copy/clear) and the unfinished `shift` modifier that is still an
   uncommitted change in `src/actions.ts` + `src/input/controller.ts` (its label/help bypass `t()`); (b) Buttons editor: hold
   labels truncate ("Steam keyb...") and secondary text is 12 px; (c) Help grouped by button; (d) icons in the Settings sidebar
   (`SidebarNavigation` pages accept an `icon`); (e) the wheel list toggle/Options buttons are wider than needed.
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
8. Settings polish: keyboard-open delay, per-terminal command presets (e.g. "Claude Code" shortcut button). (Reset with confirmation shipped.)
9. Backend restart/respawn button for an exited terminal in the panel (A restarts it inside the page today).
10. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).
11. **Refresh `docs/screenshots/` for the redesign** (Seth's request): full-screen captures that keep Steam's top bar (Wi-Fi,
    battery, clock) and the bottom bar with the button glyphs, ideally Steam Deck glyphs instead of Xbox ones. The glyphs follow
    the last controller that sent input, so a real Deck button must be pressed right before each capture (the virtual pad makes
    them Xbox). The panel, Settings tabs, wheel list, wheel overlay and tab strip have all changed.
12. Quick commands tab: the content calls `autoFocus`, so after choosing that tab D-pad Down moves inside the list instead of the
    sidebar (LEFT first). Other tabs do not do this. Also, B on a sub-view returns to the list but leaves the sidebar on the old tab.
13. The first-run guide reads `tutorialSeen` once when the page mounts, and tab switches reuse the mounted page, so the state is
    stale across tabs (only matters if `tutorialSeen` changes while a page is open).
14. `scripts/install.sh` warns that `plugin.json` differs and cannot be copied without sudo (pre-existing; needs a decision).
15. Verify with a real finger: touch drag of the wheel handle (only exercised with synthetic pointer events).

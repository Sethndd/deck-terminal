# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log`). Mark an entry *(in progress)* while someone is working on it.

1. **Redesign the UX** *(mostly shipped)*. Shipped: shared tokens/components (`src/ui/`), panel card with icons, Settings > Terminal
   regrouped (reset asks to confirm), Settings sidebar icons, wheel list (one-unit rows with switch + gear, touch drag, Y reorder),
   overlays at 14-16 px with configurable positions and never shown together, ~30 more bindable actions (line editing,
   Insert/Delete, F1-F12, Shift modifier), Help in titled sections, wider A/B/X/Y column in the buttons editor. Left: a full
   dialog-style action picker (today a grouped dropdown).

2. **Quick commands rework** *(in progress)*. Done: cohesive default wheels (Claude Code, Shell, Keys), wheels as named units
   (on/off, reorder, duplicate, delete), Enter behavior as a setting plus a per-entry override, X = the opposite once, and key
   chords (Ctrl/Alt/Shift + any key) built in the entry editor with toggles and a key dropdown.
   Keys can now also be typed inside a text entry: `git status{enter}`, `{esc}:wq{enter}`, `{ctrl+z}`, `{alt+b}`, `{f5}`, `{up}`
   (named keys work alone; a letter/digit needs a modifier; any other braces stay text). Parser and tests in `quickCommands.ts` /
   `tests/redesign.test.ts`; **not yet tried on the Deck** (editor hint text and the wheel send). Still open: the chord builder
   dialog (3 toggles plus a ~75-item dropdown) could be replaced by this syntax or by recording a key from the Steam keyboard
   (unverified: does its Ctrl emit a real modifier?). Note: with "Press Enter after text commands" on, `...{enter}` sends two
   Enters; set that entry's Enter to "never".
   Left: create/edit entries from the wheel itself with Y and the Steam keyboard (no trip to Settings); optionally save the text
   currently typed in the shell as an entry; wheel import/export; context-aware default wheel (by the terminal title).
3. **Public release (outside the Decky store).** Packaging (`scripts/package.sh`), README install section and metadata are done. Screenshots are in `docs/screenshots/`. Left: a plugin image, confirm the MIT license, make the repo public and attach the ZIP to a GitHub release. The official store
   is closed to us: its policy rejects plugins written mostly with generative AI.
   Status 2026-12-14: README feature list brought up to date; `release/deck-terminal-v0.1.0.zip` rebuilt from the current code and
   checked (valid, one top folder, dist identical to the build, no secrets). The version is still 0.1.0 although a lot changed:
   decide the number (e.g. 0.2.0) before tagging. Verify the ZIP installs through Decky's Manual Plugin Install on the Deck.
4. **Verify on hardware / not yet tested:** physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), exit hint pill visually, wheel diagonals with a real stick,
   bars covered on every entry (5 tries), `tput cols; tput lines` vs visible grid.
5. Terminal reordering in the panel (switching itself is done, see `docs/STEAM_FACTS.md`).
6. Right-stick scroll or raw sticks: only if a Steam API exposes them (see raw channel notes).
7. Quick commands: richer entry types (multi-line, run in a new terminal); per-slot icons. Known: multi-line text is sent with `term.paste` plus a trailing \r, which a bracketed paste does not treat as Enter.
8. Settings polish: keyboard-open delay, per-terminal command presets (e.g. "Claude Code" shortcut button). (Reset with confirmation shipped.)
9. Backend restart/respawn button for an exited terminal in the panel (A restarts it inside the page today).
10. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).
11. **Redo `docs/screenshots/` with Steam Deck glyphs.** Refreshed 2026-12-14 for the redesign (Steam's top and bottom bars
    included), but the footer glyphs are Xbox-style: they follow the last controller that sent input, and the virtual pad made
    them Xbox. Press any real Deck button right before each capture to get Deck glyphs. The terminal and wheel shots use
    the top/bottom margin settings (48 px) so Steam's bars stay visible; reset them afterwards.
14. `scripts/install.sh` warns that `plugin.json` differs and cannot be copied without sudo (pre-existing; needs a decision).
15. Verify with a real finger: touch drag of the wheel handle (only exercised with synthetic pointer events).

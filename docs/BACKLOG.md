# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log`). Mark an entry *(in progress)* while someone is working on it.

2. **Quick commands rework** *(in progress)*. Done: cohesive default wheels (Claude Code, Shell, Keys), wheels as named units
   (on/off, reorder, duplicate, delete), Enter behavior as a setting plus a per-entry override, X = the opposite once, and key
   chords (Ctrl/Alt/Shift + any key) built in the entry editor with toggles and a key dropdown.
   Keys can now also be typed inside a text entry: `git status{enter}`, `{esc}:wq{enter}`, `{ctrl+z}`, `{alt+b}`, `{f5}`, `{up}`
   (named keys work alone; a letter/digit needs a modifier; any other braces stay text). Parser and tests in `quickCommands.ts` /
   `tests/redesign.test.ts`; **not yet tried on the Deck** (editor hint text, the wheel send and the new "insert a key" list
   under the text field, which appends a `{token}` so no braces are typed with the Steam keyboard; 80 tokens, all unit-tested).
   The separate chord entry type and its builder stay: converting stored chords to text would make X (held while releasing the
   wheel) add an Enter to them and change the wheel's centre label ("insert only" instead of "send key"); doing it needs a
   per-entry "never submit, ignore X" flag. Recording a key from the Steam keyboard was dropped (unverified Ctrl). Note: with "Press Enter after text commands" on, `...{enter}` sends two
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
9. Panel: a terminal whose title is empty shows its whole command (long commands make a tall row, up to 6 lines). Clamp or
   shorten it (e.g. first word + id). Also the panel list does not refresh while open (e.g. after a terminal exits).
10. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).
11. **Redo `docs/screenshots/` with Steam Deck glyphs.** Refreshed 2026-12-14 for the redesign (Steam's top and bottom bars
    included), but the footer glyphs are Xbox-style: they follow the last controller that sent input, and the virtual pad made
    them Xbox. Press any real Deck button right before each capture to get Deck glyphs. The terminal and wheel shots use
    the top/bottom margin settings (48 px) so Steam's bars stay visible; reset them afterwards.
14. `scripts/install.sh` warns that `plugin.json` differs and cannot be copied without sudo (pre-existing; needs a decision).
15. Verify with a real finger: touch drag of the wheel handle (only exercised with synthetic pointer events).

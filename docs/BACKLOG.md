# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log` and `CHANGELOG.md`). Mark an entry *(in progress)* while someone is working on it.

1. **Quick commands rework** *(in progress)*. Done: cohesive default wheels (Claude Code, Shell, Keys), wheels as named units
   (on/off, reorder, duplicate, delete), Enter behavior as a setting plus a per-entry override, X = the opposite once, key
   chords (Ctrl/Alt/Shift + any key) built in the entry editor with toggles and a key dropdown, and keys typed inside a text
   entry (`git status{enter}`, `{esc}:wq{enter}`, `{ctrl+z}`, `{alt+b}`, `{f5}`, `{up}`; named keys work alone, a letter or digit
   needs a modifier, any other braces stay text) with an "insert a key" list under the text field (80 tokens, unit-tested in
   `tests/redesign.test.ts`). The list was seen on the Deck and looks right, and sending `{tokens}` from a real wheel was verified on the Deck
   (2026-12-18: tab, Ctrl+A, Esc, F5 and literal braces reach the terminal as the right bytes; multi-line text pastes without a
   final Enter). Note: with "Press Enter after text commands" on, `...{enter}` sends two Enters (confirmed); set that entry's
   Enter to "never".
   The separate chord entry type and its builder stay: converting stored chords to text would make X (held while releasing the
   wheel) add an Enter to them and change the wheel's centre label ("insert only" instead of "send key"); doing it needs a
   per-entry "never submit, ignore X" flag. Recording a key from the Steam keyboard was dropped (unverified Ctrl).
   Left: optionally save the text currently typed in the shell as an entry; wheel import/export; context-aware default wheel
   (by the terminal title). Dropped: editing entries from the wheel itself (Settings already has the full editor; the gain was
   only skipping the trip there).
2. **Button layout, second pass.** Done in 0.4.0: Menu = paste (tap) / copy (hold), R1 = Shift, held alone it deletes word by word (Ctrl+W every 150 ms), copy on select and OSC 52 (Claude Code's own copy) reach the system clipboard. Left: L3 and R3 are still free (`steam`); rethink Y, X, L1 and View for cohesion (e.g. X and R1 no longer overlap on Backspace, View is Ctrl+C only); decide whether L3/R3 get copy/paste or something else; the Shift + hold binding has no editor hint for "held alone" beyond one note. Whatever changes must update the defaults in `src/bindings.ts`, the guide (`src/tutorial.ts`), the README table and `tests/redesign.test.ts`.
3. **Text editor support (vim, nano, ...).** Not worked on yet: what an editor needs from a controller has not been designed or tested. Open points: Esc (B needs a double tap by default, which may be awkward in vim's modes); the Ctrl combinations other editors live on (nano's Ctrl+O, Ctrl+X, Ctrl+K...) beyond what the Keys wheel offers; default wheels for editors (vim: `:w`, `:q`, `:wq`, `:q!`, `u`, `dd`, `/`; nano: save, exit, search) picked from the terminal title, which is the context-aware wheel idea in entry 1; how selection and the mouse behave when an editor asks for mouse events; typing in insert modes with Steam's keyboard. Until this is tested, the README's mentions of `vim` (general terminal, scrolling in full-screen apps) are assumptions, not verified claims.
4. **Public release (outside the Decky store).** Done: packaging (`scripts/package.sh`), README, metadata, screenshots, the public
   repository (MIT), GitHub releases with the ZIP (0.2.0, 0.2.1; steps: `docs/RELEASING.md`) and the Manual Plugin Install check
   on the Deck (0.2.1, Decky 4.0.0). Left: a plugin image (`plugin.json` has an empty `image`).
   The official store is closed to us: its policy rejects plugins written mostly with generative AI.
5. **Verify on hardware / not yet tested:** the Quick Access panel's "Restore ..." row after closing a terminal (R2 + X path and Esc
   double tap were driven with the pad; the panel row and the Esc toggle turned off were not seen), physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), wheel diagonals with a real stick, bars covered on every entry (5 tries),
   `tput cols; tput lines` vs visible grid, and the bytes of the new actions beyond Ctrl+A and F5 (checked with `cat -v`).
6. Right-stick scroll or raw sticks: only if a Steam API exposes them (see raw channel notes in `docs/STEAM_FACTS.md`).
7. **Controller copy mode (no trackpad).** Select text with the D-pad: a button enters a cursor over the buffer (scroll-aware, reuse `src/terminal/scroll.ts`), A marks the start, A again marks the end and copies (`term.select` + the clipboard module), B cancels, L1/R1 select by line; an overlay hint via `OverlayCard`. Low priority while the R2 drag works: Steam + right trackpad + R2 selects, and Claude Code copies its own selection through OSC 52. In apps that ask for mouse events (Claude Code, tmux, vim) xterm hands the drag to the app, so a controller copy mode would only help in plain shells.
8. Quick commands: richer entry types (run in a new terminal); per-slot icons. (Multi-line text already pastes and sends Enter
   separately, so shells run the pasted lines.)
9. Settings polish: keyboard-open delay, per-terminal command presets (e.g. a "Claude Code" shortcut button).
10. Panel: a terminal whose title is empty shows its whole command (long commands make a tall row, up to 6 lines). Clamp or
   shorten it (e.g. first word + id). Also the panel list does not refresh while open (e.g. after a terminal exits).
11. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).
12. `scripts/install.sh` warns that `plugin.json` differs and cannot be copied without sudo (pre-existing; needs a decision).
13. **Intermittent `scripts/test-keyboard.sh` failure, cause unknown.** Seen twice in about 75 runs (2026-12-18): once the Steam
    keyboard did not open (the page saw X's release), once it opened but the gamepad focus was not on it, so A reached the page as
    Enter. Not reproduced in about 70 runs under reload, 7 minutes idle, a freshly created vpad and a hold of only 1.1 s (holdMs is
    1 s), so hold timing is not the cause. The test now prints the page's button events, window blur/focus and the gamepad focus
    when it fails; start from that report if it happens again. Never seen with real hands.

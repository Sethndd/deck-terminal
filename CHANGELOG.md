# Changelog

All notable changes to Deck Terminal. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow
[Semantic Versioning](https://semver.org/) (0.x: the plugin is still young, minor versions may change behavior).

## [Unreleased]

### Added
- **Launchers:** named commands, edited in Settings → Terminal (name, command, move, delete). When there is at least one, the
  Quick Access panel shows a ≡ button next to *Add Terminal* that opens a menu with them; choosing one opens a terminal running
  that command. *Add Terminal*, the "+" of the tab strip and R2 + R1 past the last tab still use the default command.

### Changed
- Quick Access panel: a terminal without a title shows its short command (for example `claude`) plus a short id instead of the
  whole command, so a long command no longer makes a tall row; and the list follows terminals that exit or change title while
  the panel is open (it refreshes every 2 s, except while one is picked up for reordering).
- The tab strip shown while the scroll-mode button (R2) is held now hides after 5 s, like after switching terminals, even if the
  button stays down (it is held while scrolling). Pressing the button again shows it again; letting go hides it at once, even right after a tab switch.
- Floating overlays (toasts, close toast, tab strip, exit hint) fade out in 250 ms instead of vanishing; they still appear at once.
- Docs: README and `docs/RELEASING.md` now say Manual Plugin Install also accepts a local ZIP (file browser), not only a URL.

## [0.4.0] - 2026-12-18

Clipboard support: copy and paste in Game Mode, including Claude Code's own selection, plus buttons and a tab strip reminder
that go with it. Frontend-only (`main.py` is unchanged from 0.3.0). Tested on a Steam Deck in Game Mode; the items not seen on
screen are listed in the release notes.

### Added
- **Clipboard:** a mouse selection (Steam button + right trackpad, R2 to drag) is copied to the system clipboard, and so are
  copies made through the OSC 52 sequence by programs that select on their own, such as Claude Code; read requests are never
  answered. The Quick Access setting "Copy on select" turns both off.
  A toast says "Copied to clipboard". New actions `copy` and `paste`.
- **Hold to repeat:** a hold action that repeats by nature (Backspace, Delete, arrows, Ctrl+W) starts after the key-repeat delay and
  repeats until the button is released. A Shift button can also have a hold action, which runs when it is held alone for the hold
  time (no other button pressed).

### Changed
- **The tab strip appears as soon as R2 is pressed** (the scroll-mode button, wherever it is bound), not only after switching, with the
  L1 and R1 glyphs at its ends (left and right, like the shoulders) as a reminder (setting "Show L1 / R1 on the tab strip", on by default). It hides on release; the exit hint steps aside while it is shown.
- **Menu** pastes on a tap and copies the selection on hold (it was Shift+Tab; hold R1 and press L1 for that).
- **R1** is Shift while held; held alone it deletes word by word (Ctrl+W, repeating every 150 ms) until released. It was Backspace on a tap, a duplicate of X.

### Fixed
- Ctrl+Shift+C / Ctrl+Shift+V used the wrong window's clipboard and always failed.
- **Emoji in full-screen programs drifted:** xterm counted every emoji as one cell while programs such as Claude Code lay them out as
  two, so a status line with emoji came out glued together and, when part of the row was redrawn, garbled ("📦 4%" turned into "🔥▓4%").
  Terminals now use Unicode 11 widths (new dependency: `@xterm/addon-unicode11`, MIT).
- Settings, Buttons: the labels of Menu and R1 no longer run into R2's label or get cut off; the drawing uses short names ("Copy",
  "Delete word") where space is tight.

### Documentation
- The README no longer carries a version or status line, and everything about using Claude Code with the plugin moved to
  `docs/CLAUDE_CODE.md` (voice setup, copying out of Claude Code, the Claude Code settings used on the Deck). The status line used
  with it has its own repository, [claude-code-statusline](https://github.com/Sethndd/claude-code-statusline).

## [0.3.0] - 2026-12-18

Wheel editor and tab-switching improvements, a safer Esc, a way back from closing a terminal, and fixes for the "stuck in a
terminal" navigation loop. Tested on a Steam Deck in Game Mode (unverified items are listed in `docs/BACKLOG.md`).

### Added
- **Close the current terminal with R2 + X, with a way back:** the terminal leaves the tabs at once and a toast says
  "Hold R2 and press B to restore it", but it is only destroyed after 10 seconds (setting "Restore window for closed terminals", 3 to 60 s; the toast lasts as long). R2 + B brings back the one closed last
  (scrollback and process included); the Quick Access panel lists the pending ones as "Restore ..." rows (the way back when the
  closed terminal was the last one). The panel's close button works the same way.
- **Entry type on the wheel:** a small note under each label says what the entry is (Text, Keys, Text + keys). It can be turned
  off in Settings, Quick commands, "Show the type of each entry".

### Changed
- **Tab strip:** Settings is a gear icon and "new terminal" a plus icon, the same size, each with a thin bar on the side facing
  the terminals, so the two actions read as buttons and not as terminals.
- **Esc on B needs a double tap** (setting "Esc needs a double tap", on by default): one tap does nothing, two quick taps send
  Esc, holding still leaves to Steam. It applies to the button that sends Esc and leaves on hold; Esc bound to another button
  stays a single tap. The exit hint and the guide say so.
- **Reorder the entries of a wheel like the wheels themselves:** Y picks an entry up, the D-pad moves it, A drops it, B cancels;
  on the touchscreen drag the handle on the right. The "Position in the wheel" dropdown (N, NE, ...) is gone from the entry editor.
- **Quick command entries name themselves:** while you build an entry, its label follows what you enter (the text itself, or
  "Ctrl+A" for a key combination). Type your own label and it stops following; clear the label and it follows again.
- **Default wheels** are now the maintainer's own: Claude Code (`/clear /rewind /exit /rc /resume /usage /model /help`),
  Shell (`claude`, `claude --continue` and `claude --resume` are labelled "CC", "CC continue" and "CC resume"; adds `ls -la` and
  Shift+Tab, drops `git log --oneline -10`) and Keys (adds Ctrl+C and Ctrl+V, drops Ctrl+L). Only new
  installs and "Reset" use them; saved wheels are untouched.

### Fixed
- **Cursor blink setting ignored:** the cursor bar was drawn but never blinked, whatever "Cursor blink" said, because xterm only
  animates the cursor in a DOM-focused terminal. It now follows the setting, live.
- **Leaving to Steam after many tab switches:** switching terminals pushed a history entry each time, so the exit button could
  land on another terminal and Steam's own back button then re-opened one (a loop). Plugin routes now replace each other in the
  history, so one "back" always returns to Steam.
- **Blank terminal after closing one from the Quick Access panel:** a stale route to a closed terminal showed an empty page.
  A page whose terminal no longer exists now leaves to the library by itself.

## [0.2.1] - 2026-12-18

Compatibility release for Decky Loader 4.0.0 and the current Steam client (Steam Deck Stable build 1797451042), where
the Steam keyboard could no longer be opened from a terminal. Tested on a Steam Deck in Game Mode.

### Fixed
- **Steam keyboard with Decky Loader 4.0 / the new Steam client:** the keyboard opened underneath the terminal page and was
  closed by a 3 s timeout, because the `VirtualKeyboardContainer` class it was found by no longer exists. It is now found by its
  React `navID` ("virtual keyboard"), and "open" is read from Steam's `VirtualKeyboardVisible` class.
- **Cursor in a plain shell:** xterm draws no cursor until it is marked initialized (DOM focus or the alternate screen), so only
  full-screen programs such as Claude Code showed one. It is initialized on open and the inactive style follows the cursor style
  setting.
- **Focus ring:** the helper that hides Steam's focus ring looked its class up by name too and had silently stopped working; it now also
  uses Decky's static export.

### Added
- `scripts/test-keyboard.sh`: a Deck smoke test for the shell cursor and the Steam keyboard (open, floats, stays open, types, closes),
  to run after Steam or Decky updates. It only opens and closes its own terminal.

## [0.2.0] - 2026-12-14

A frontend redesign: one coherent look across the panel, Settings and the in-terminal overlays, plus quality-of-life features
found while using the plugin on the Deck.

### Added
- **Panel:** terminals can be reordered (Y picks one up, D-pad moves it, A drops, B cancels). The order is used by the panel,
  the tab strip and R2 + L1/R1. An exited terminal gets a restart button.
- **Wheels:** each wheel is a single row with an on/off switch (X on the gamepad), a drag handle for touch and Y reordering with
  the D-pad. Wheels that are off sit in their own group. Every wheel has a detail view (slots editor plus name, duplicate and
  delete) and "Press Enter after text commands" lives in its own section below the list.
- **Keys inside text entries:** `git status{enter}`, `{esc}:wq{enter}`, `{ctrl+z}`, `{alt+b}`, `{f5}`, `{up}`... plus an
  "insert a key" list in the entry editor (80 tokens), so no braces need typing with the Steam keyboard.
- **56 bindable actions** (was about 30): Shift as a held modifier, line editing (Ctrl+A/E/K/U/W/R/Z, Alt+B/F/D, Alt+Enter),
  Insert, Delete and F1-F12, in a grouped picker.
- **Overlay positions:** the tab strip and the exit hint can sit in any corner, top/bottom centre, or (the hint) on a side edge.
  The hint names the button currently bound to Exit.
- **Settings:** sidebar icons; Terminal tab regrouped into Appearance, Input, Terminals and Layout and advanced; Help in
  titled sections; the Buttons tab shows the Steam Deck drawing with every button's action around it, editable in place.
- Confirmation before "Reset terminal settings" and "Reset all buttons".
- `tests/redesign.test.ts` (action table, guide, overlay positions, wheel and terminal order, key tokens, entry sending),
  `CHANGELOG.md` and `docs/RELEASING.md`.

### Changed
- The tab strip and the exit hint are never shown at the same time (switching tabs showed both before).
- Overlay and wheel text is 14-16 px instead of 11-13 px; the exit hint is translated (EN/ES).
- Shared design tokens and components (`src/ui/`); fewer re-renders through `useConfigValue`.
- Quick commands: the sidebar keeps the D-pad focus when the tab opens.
- Multi-line text entries are pasted and their Enter is sent as a separate step (before, the Enter was part of the paste and the
  lines were typed but never run).
- Screenshots in the README are full-screen captures with Steam's bars and Steam Deck button glyphs.

### Removed
- The full-screen button layout editor and its separate route; its drawing is now the Buttons tab itself.

### Fixed
- The first-run guide state was only read when the terminal page first mounted.
- Copyright notice: the gear, plus and restart icons follow Feather Icons (MIT); added to `THIRD_PARTY_LICENSES`.

## [0.1.0] - 2026-12-12

First working version (never published).

- Controller-first full-screen terminal for Game Mode: PTY backend, xterm.js page covering Steam's bars, several terminals that
  stay alive in the background.
- Steam's on-screen keyboard bridge (floating, top or bottom) and physical keyboard translation.
- Every controller button is a binding (tap and optional hold), edited in a button-layout screen.
- L2 quick-command wheels (D-pad or left stick), R2 + D-pad scrolling that works in full-screen apps (Claude Code, `less`, `vim`),
  R2 + L1/R1 terminal tabs, exit by holding B with a hint.
- Settings (fonts, themes, cursor, scrollback, timing), first-run guide and Help, English and Spanish UI.
- Voice-ready environment for Claude Code's `/voice`; bundled Nerd Font symbols for prompts.

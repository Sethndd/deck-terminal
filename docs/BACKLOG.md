# Backlog

Pending features and improvements, most important first. When a feature ships, delete its entry in the same commit
(history lives in `git log` and `CHANGELOG.md`). Mark an entry *(in progress)* while someone is working on it.

1. **Text editor support (vim, nano, ...).** Not worked on yet: what an editor needs from a controller has not been designed or tested. Open points: Esc (B needs a double tap by default, which may be awkward in vim's modes); the Ctrl combinations other editors live on (nano's Ctrl+O, Ctrl+X, Ctrl+K...) beyond what the Keys wheel offers; default wheels for editors (vim: `:w`, `:q`, `:wq`, `:q!`, `u`, `dd`, `/`; nano: save, exit, search) picked from the terminal title (a context-aware default wheel); how selection and the mouse behave when an editor asks for mouse events; typing in insert modes with Steam's keyboard. Until this is tested, the README's mentions of `vim` (general terminal, scrolling in full-screen apps) are assumptions, not verified claims.
2. **Verify on hardware / not yet tested:** the Quick Access panel's "Restore ..." row after closing a terminal (R2 + X path and Esc
   double tap were driven with the pad; the panel row and the Esc toggle turned off were not seen), physical keyboard (Ctrl/Alt/F-keys/Home/End), Claude Code running inside the
   terminal (status line row, `/voice` toggle with Y), wheel diagonals with a real stick, bars covered on every entry (5 tries),
   `tput cols; tput lines` vs visible grid, and the bytes of the new actions beyond Ctrl+A and F5 (checked with `cat -v`).
3. Quick commands: richer entry types (run in a new terminal); per-slot icons. (Multi-line text already pastes and sends Enter
   separately, so shells run the pasted lines.)
4. Known harmless noise in `journalctl -u plugin_loader`: tracebacks from other plugins (MangoPeel, DeckMTP).
5. `scripts/install.sh` warns that `plugin.json` differs and cannot be copied without sudo (pre-existing; needs a decision).

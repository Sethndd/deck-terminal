# Releasing

Deck Terminal is distributed as a ZIP for Decky's **Manual Plugin Install** (the official store is closed to it, see the README).
Run everything from the repository root; builds and tests run in the node container (commands in `CLAUDE.md`).

## Checklist

0. **Branch:** release work happens on `develop`; `main` only receives the release pull request (step 5).
1. **Version and notes**
   - Bump `version` in `package.json` (the README no longer carries a version or status line).
   - Move the entries under *Unreleased* in `CHANGELOG.md` to a new `## [x.y.z] - date` section.
   - Update `docs/BACKLOG.md` (remove what shipped).
2. **Checks (no Deck needed)**
   - Typecheck: `npx --yes tsc --noEmit -p .` · unit tests: `tests/chords.test.ts`, `tests/redesign.test.ts`, `python3 tests/backend_smoke.py`.
   - Build: `npx --yes pnpm@latest build`. `scripts/package.sh` warns if `src/` is newer than `dist/`.
3. **On the Deck** (needs a Game Mode session; do not run `scripts/test-controls.sh` with a live terminal open)
   - `scripts/install.sh`, reload the Steam UI, walk through the panel, Settings (all tabs), a wheel, tab switching.
   - `scripts/test-keyboard.sh` (vpad daemon running): shell cursor and Steam keyboard. Run it again whenever Decky or Steam updates.
   - If `main.py` changed: `sudo systemctl restart plugin_loader` (closes every terminal).
4. **Package:** `scripts/package.sh` writes `release/deck-terminal-vX.Y.Z.zip` (one `deck-terminal/` folder with `dist/`,
   `plugin.json`, `package.json`, `main.py`, licenses and `py_modules`). Check it: `python3 -m zipfile -l release/*.zip`; there must
   be no `config.json`, `.env` or credentials.
5. **Publish** (outward-facing: do it deliberately)
   - Open a pull request `develop` into `main` and merge it with a **merge commit** (not squash, or the branches diverge).
   - Tag `main`: `git tag -a vX.Y.Z -m "Deck Terminal X.Y.Z"` and push the tag (or let a draft release create it on publish).
   - Merge `main` back into `develop` if the merge commit is missing there.
   - Create a GitHub release for the tag, paste the matching `CHANGELOG.md` section as the notes and attach the ZIP.
   - Install check: in Decky, Settings, *Manual Plugin Install*, paste the release asset's URL, or pick the local ZIP
     with the file browser (copy `release/deck-terminal-vX.Y.Z.zip` to `~/Downloads` first).
     Reinstalling restarts the plugin's backend and closes every terminal, including a Claude Code session running inside one:
     do it when nothing important is open, and save any pending work first.
     Last checked with 0.2.1 on Decky Loader v4.0.0 (2026-12-18): the files were replaced with the ZIP's, one "Deck Terminal" entry
     stayed loaded, the backend restarted and no duplicate folder appeared. Decky logs a harmless `ConnectionResetError` from its own
     `localsocket.py` while it unloads the old backend.

## Not done yet (see `docs/BACKLOG.md`)
- A plugin image (`plugin.json` `image` is empty).

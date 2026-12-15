# Contributing to Deck Terminal

Thanks for helping out. Deck Terminal is a Decky Loader plugin: a controller-first terminal for Steam Deck Game Mode.

## Setup
- You need a Steam Deck (or a Big Picture device) with [Decky Loader](https://decky.xyz), plus Podman/Docker or Node.js + pnpm.
- Build, install and test commands are in the "Build, install, test" section of [`CLAUDE.md`](CLAUDE.md).
  Despite its name, that file is a plain architecture and workflow reference and is useful without an AI assistant.
- Pending work: [`docs/BACKLOG.md`](docs/BACKLOG.md). Verified Steam/Decky behaviour: [`docs/STEAM_FACTS.md`](docs/STEAM_FACTS.md).

## Guidelines
- Code, comments, docs and commit messages are in English. User-facing strings go through `t()` in `src/i18n.ts` (EN + ES).
- Never use hashed Steam class names directly; resolve them through `classMap` / `resolveClasses()`.
- When a feature ships, remove it from `docs/BACKLOG.md` in the same commit. New Steam/Decky findings go in `docs/STEAM_FACTS.md`.
- Keep changes focused. Typecheck, build and run the unit tests (`tests/chords.test.ts`, `tests/redesign.test.ts`,
  `tests/backend_smoke.py`; commands in `CLAUDE.md`) before opening a pull request. Releases: see `docs/RELEASING.md`.
- Do not copy code from the original Decky Terminal plugin.
- Tests that drive the real UI (`scripts/test-controls.sh`) kill every open terminal: do not run them while a live session is open.

## Personal AI-assistant settings
Machine- or person-specific instructions go in `CLAUDE.local.md` (gitignored), not in `CLAUDE.md`.

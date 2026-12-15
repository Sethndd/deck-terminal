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

## Branches and pull requests
- `main` is always a released state: it only changes through a pull request from `develop` when a release is cut, and every
  release is tagged `vX.Y.Z` on `main`. Never push to `main` directly.
- `develop` is the working branch and the default target of pull requests. Day-to-day commits go straight to it (maintainer)
  or arrive through pull requests (everyone else).
- Contributors: fork, branch from `develop` with a prefix (`feat/`, `fix/`, `docs/`, `chore/`), and open the pull request
  against `develop`. Small, focused pull requests are merged by **squash**; delete the branch afterwards.
- The release pull request (`develop` into `main`) is merged with a **merge commit**, not a squash, so `main` and `develop`
  keep a shared history. See `docs/RELEASING.md`.
- Hotfix on a released version: branch from `main` (`fix/...`), pull request into `main`, then merge `main` back into `develop`.

## Reporting problems and ideas
Use the issue templates (bug report, feature idea). For a bug, say your Decky Loader version and what the terminal showed.

## Personal AI-assistant settings
Machine- or person-specific instructions go in `CLAUDE.local.md` (gitignored), not in `CLAUDE.md`.

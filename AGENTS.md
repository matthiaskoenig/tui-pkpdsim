# Agent instructions

Guidance for coding agents working in this repository. The human-facing documentation is the
site under `docs/`; this file is the short version plus the rules an agent cannot read off the
code.

`CLAUDE.md` is a symlink to this file.

## What this repository is

`tui-pkpdsim` is the tangible table application: four touchable tables built on the PBPK/PD
models of [pkpdsim](https://github.com/matthiaskoenig/pkpdsim). A physical object on a
multitouch table is recognised by its marker, carries a value in its angle and acts on what it
lies next to. The input protocol is [TUIO](https://tuio.org/); a mouse implements the same
interface, so everything also runs on a laptop.

The repository is an npm workspace (`packages/*`, `apps/*`). Packages ship TypeScript source and
are consumed as source: one type check and one build for the whole tree. There is one
application, `apps/table`, and a table of `packages/*-table` is a module it loads when `?app`
names it.

## Commands

```bash
npm install            # and the models and voice clips of this release
npm run dev            # table on 5173, TUIO simulator on 3344
npm run dev:lobes      # the same, and prints the address of that one table
npm run dev:app        # the table alone, on no tracker, which is the mouse
npm run table          # the table with the tracker and the markers of this exhibition
npm run simulator      # the simulator alone: tracker on 3333, control page on 3344
npm test               # vitest
npm run typecheck      # tsc --noEmit
npm run build          # the production bundle
npm run docs           # the documentation site, served
npm run docs:build     # the same, strict
```

One test file, one test:

```bash
npx vitest run test/release.test.ts
npx vitest run -t "the version of every workspace"
```

Flags go to the script, never to `npm run`, because npm keeps the flags of a command for
itself: `node scripts/dev.mjs --port 8080`. Every script of `package.json` is one such line with
its options written out, so nothing anybody types carries a `--`. `test/scripts.test.ts` keeps
that true.

The assets a table needs (68 MB of compiled models and 2253 voice clips) are not in the
repository. They travel with a GitHub release and `npm install` takes them. See
[Development](docs/development.md#the-resources-of-a-release).

## Architecture

Read `docs/development.md` for the full layout. The parts that take several files to see:

- **One input interface.** `@tui-core/input` reduces TUIO 2.0 and TUIO 1.1 to one
  `TableInput`: markers, positions as fractions of the sensor, and an angle that keeps counting
  past 2 pi (`turn`). `createMockTableInput` implements the same interface from mouse, touch and
  keyboard. An application never learns which input it is drawing. `openTableInput` decides.
- **One surface.** Every table is drawn on 1920 by 1080 and scaled to the glass. The furniture
  of the page is in `rem`; a scene lays itself out in `surfaceViewport()` and gives that to its
  `viewBox`, so lengths inside a scene are the pixels of the surface. A length in `px` in the
  page, or in `rem` in a scene, is a bug that only shows on other hardware.
- **Models never live here.** A model is exported by pkpdsim or compiled from its own
  repository, and a port of one is held to its exported reference by a test. `packages/*-sim` is
  the model layer, `packages/core-runtime` solves a compiled SBML model with SUNDIALS IDA in a
  Web Worker, `packages/*-table` is the scene and the words.
- **The input layer, the kit and the simulator are not here.** They are
  [tui-core](https://github.com/matthiaskoenig/tui-core): `@tui-core/input`, `@tui-core/kit` and
  `@tui-core/simulator`, taken from the registry at a released version. That repository is the
  reference copy of the setup all three repositories share, so a workflow, a ruleset or the
  shape of this file changes there first. A change of the kit that type-checks there can still
  break a scene here, which is what the checks of this repository are for.
- **Dependency direction.** `core-runtime` depends on nothing of ours. A `*-sim` depends on
  `core-runtime`. A `*-table` depends on its own `*-sim` and on `@tui-core/kit` and
  `@tui-core/input`. `apps/table` depends on the four tables.
- **The table and the simulator are two apps.** Neither carries the other: a table at an
  exhibition has no simulator in it, and the simulator drives the table of this repository as
  readily as somebody else's application. `npm run dev` starts one of each.
- **One version for the whole repository.** The root `package.json`, every workspace and the
  line the about page shows. `test/release.test.ts` fails when they disagree or when
  `release-notes/<version>.md` is missing.

Adding a table is a numbered recipe in
[Development](docs/development.md#adding-a-table). Follow it rather than inventing a path.

## Conventions

- Never use the em dash character. Use a plain dash.
- No attribution of agents anywhere: no `Co-Authored-By`, no "Generated with" line, badge or
  link in commit messages, pull requests, issues, code, comments, documentation or release
  notes.
- Never edit `CHANGELOG.md` or any generated file by hand. `apps/table/src/qr.ts` is generated
  by `node scripts/qr.mjs`.
- Our own libraries are used at their latest release (pymetadata, sbmlutils, sbmlode, sbmlsim,
  pkpdutils, pkpdsim, pkdb_models). When one is released, bump the floor in `pyproject.toml` and
  the lock right away and lift any cap holding it back.
- A table application never shows a browser dialog. `alert`, `confirm` and `prompt` block the
  surface and there is no keyboard at a table to dismiss them.
- Every word a visitor reads comes from the `text.ts` of its package, in English, German and
  Spanish, at a child, adult and expert level. A string in the middle of a scene is a word that
  cannot be translated and cannot be read aloud.
- What is not needed at a glance is a note behind the element it belongs to, not another
  paragraph on the surface.
- A solve longer than a frame runs in a Web Worker. The answer on the table stays until the next
  one arrives, and the reference state stays on screen when something fails. An empty table in
  front of an audience is the worst failure mode there is.
- Markdown carries no hard line wraps: a paragraph, a list item or a table row is one line.
- Everything runs on Linux, macOS and Windows. Start a command of a package as the script it is,
  with the running `node`, never through a shim of `node_modules/.bin`.

## Branches and releases

`develop` is the default branch and takes every change through a pull request; the rulesets in
`.github/rulesets/` reject a push straight to it. `main` tracks the latest release and is
fast-forwarded by the `sync-main` job of `ci.yml`, never by hand. The release procedure is
[Branches, the version and a release](docs/development.md#branches-the-version-and-a-release):
notes, version across every workspace, green checks, merge, the release made with its archives
on it, then tag. The archives come last in nobody's hands: the `release` job of `ci.yml` fails
when the release of a tag does not carry all four of them, so a release which installs as an
empty surface never becomes `main`.

## Working style

- Reproduce a bug end to end, the way a visitor at the table would meet it, before fixing it.
- Lint, test failures and flakiness get fixed when seen, even when unrelated to the task.
- Prefer quality, simplicity, robustness and long-term maintainability over development cost.
- Be picky about the surface. If something looks off on the glass, fix it along the way.

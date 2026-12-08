# Three repositories: tui-core, tui-pkpdsim, tui-lobule

2026-12-08

This document is in `specs/` rather than `docs/`, because `docs/` is the published site with a
curated order, and an internal design record does not belong on it.

## Intent

Today one repository holds three things that have nothing to do with each other: a TUIO input
layer and a widget kit that any tangible table application needs, a TUIO tracker that drives any
of them from a laptop, and the four PBPK/PD tables of pkpdsim. A second, unrelated application
is wanted, which puts the slidesim lobule simulation on the glass. It needs the input layer and
the kit and nothing else of what is here.

Split along that seam into three repositories:

| Repository | What it is |
| --- | --- |
| `tui-core` | The TUIO layer: one input interface over TUIO 2.0, TUIO 1.1 and the mouse, the furniture every table application draws with, and the simulator that drives any of them |
| `tui-pkpdsim` | The four PBPK/PD tables of pkpdsim, on `tui-core` |
| `tui-lobule` | The slidesim lobule simulation and its viewer on the glass, on `tui-core` |

The two applications are completely uncoupled. Neither depends on the other, in either
direction, and neither shares a word, an asset or a package with it. Everything they have in
common is in `tui-core`, which is published and versioned.

## Goals

- `tui-core` is a real published library. Each application depends on a released version of it,
  the way every other library of this author is depended on: a floor in the dependent, bumped
  when a release lands.
- An application repository is a clone, an `npm install` and one command. No sibling checkout,
  no submodule, no toolchain beyond `node`.
- The three repositories look and feel the same: the same `AGENTS.md` shape, the same two CI
  workflows, the same Zensical site with the same page order, the same release ritual, the same
  rulesets, the same line-ending rule.
- The history of the parts that move goes with them. The kit and the input layer keep their 32
  commits, the simulator its 17.
- `tui-lobule` runs the lobule simulation and the viewer from built artifacts. Nobody needs a
  Rust toolchain, wasi-sdk or the native dependencies of slidesim to run it.
- Everything carries the `tui-` prefix. `pkpdsim-tui` becomes `tui-pkpdsim` in every name, scope,
  URL, archive and title.

## Non-goals

- No change to what a visitor sees. The four tables behave exactly as they do today.
- No new table and no new model. `tui-lobule` is a new application, not a fifth table.
- No change to the models, the exported reference data or the voice clips.
- `core-runtime` does not move. Only the four `*-sim` packages of `tui-pkpdsim` use it, and
  slidesim brings its own sbmlsim-core path for the cell model it compiles.
- The application packages of `tui-pkpdsim` and `tui-lobule` are not published. They stay
  private and are consumed as source inside their own workspace, as today.

## Anti-goals

What would make this a failure even if every command exits zero:

- A kit that drifts. Two copies of a dial, or a `tui-core` that an application patches locally,
  is worse than the single repository it replaced.
- A table at an exhibition that cannot be built from a tag because a dependency moved.
- An application that needs the other application checked out beside it.
- A `tui-core` so coupled to the four tables that a second application has to work around it.
- Documentation that answers for one repository and is wrong for the other two.

## Constraints

- **The surface contract.** Every table is drawn on 1920 by 1080 and scaled to the glass. The
  page is in `rem`, a scene is in the pixels of that surface. `tui-core` owns that contract, so
  both applications inherit it.
- **One version per repository.** Root `package.json`, every workspace beside it, and the line
  the about page shows. `test/release.test.ts` enforces it. Each of the three repositories keeps
  its own version, independently.
- **Windows.** A command of a package is started as the script it is, with the running `node`,
  never through a `node_modules/.bin` shim, which is no program under its plain name on Windows.
  `test/bin.test.ts` and `test/scripts.test.ts` keep that true and must keep doing so after the
  split, when the simulator is resolved out of `node_modules`.
- **No flags to `npm run`.** Every script of `package.json` is a full command line with its
  options written out, so nothing anybody types carries a `--`.
- **The current tsconfig cannot emit.** `noEmit: true` and `allowImportingTsExtensions: true`
  are incompatible with producing JavaScript. Publishing `tui-core` therefore needs a second
  tsconfig for the build.
- **Assets live on releases, not in git.** `tui-pkpdsim` needs 68 MB of compiled models and
  voice clips that `scripts/assets.mjs` fetches from the GitHub release of its version.
  `tui-lobule` will use the same mechanism for the slidesim artifacts.
- **slidesim is one repository.** Every `slidesim-*` directory on disk is a branch checkout of
  `github.com/matthiaskoenig/slidesim.git`. The viewer is its `viewer/` subdirectory,
  `@slidesim/viewer`, private, a `<slidesim-viewer>` custom element on Vue 3 and WebGPU reading a
  result/2 Zarr store. The lobule demo is `docs/demo/lobule/`, the same element in `live="./"`
  mode driving `slidesim.wasm`.
- **WebGPU and cross-origin isolation.** The viewer needs WebGPU, and the live demo needs COOP
  and COEP headers for its shared memory. The 3D slabs want 1.8 GiB of wasm memory at 75 um and
  3.6 GiB at 150 um.
- `tui-core`, `tui-lobule` and `tui-simulator` do not exist on GitHub. `tui-pkpdsim` does, and
  `pkpdsim-tui` redirects to it, so the repository was already renamed and only its metadata
  lagged. On npm, `@tui-core/kit` and the unscoped `tui-core`, `tui-kit`, `tuio-input` and
  `tui-lobule` are all free.

## Approaches

Three decisions were open. Each was settled in conversation.

### How the applications get `tui-core`

| Approach | Trades off |
| --- | --- |
| **Publish to npm** (chosen) | Honest versioning across three repositories, a plain `npm install` at a booth, and the dependency discipline already used for every other library here. Costs a build step in `tui-core` that emits JavaScript and `.d.ts`, and an npm token in CI |
| Git dependency on a tag | No registry, keeps consumption as TypeScript source. But an npm git dependency cannot point into a subdirectory, so `tui-core` would have to be one package instead of three |
| Git submodule as a workspace path | Keeps today's single type check exactly. But every clone needs `--recurse-submodules`, and a version becomes a commit rather than a number |

Chosen: publish to npm. It is the only one of the three that gives a version number, and a
version number is what makes two uncoupled applications able to move at different speeds.

### The history of the split

| Approach | Trades off |
| --- | --- |
| **`git subtree split` per path** (chosen) | The moved packages keep their own commits. At 48 commits and 2.9 MB of `.git`, this is nearly free |
| Fresh repositories | Simpler, and loses blame on exactly the two parts most likely to need it |
| Full clone, then prune | Keeps all 48 commits in all three repositories, including every commit that has nothing to do with them |

### How `tui-lobule` gets slidesim

| Approach | Trades off |
| --- | --- |
| **Release artifacts** (chosen) | slidesim publishes the built viewer and the wasm on its releases; `tui-lobule` fetches them with the same `scripts/assets.mjs` mechanism `tui-pkpdsim` already uses. No Rust toolchain to run the application, and the setup of the three repositories stays identical. Needs one addition to slidesim's CI |
| Git submodule of slidesim, built locally | Full control over the wasm, and wasi-sdk plus the native dependencies become a prerequisite for anybody running the lobule application |
| Iframe the published slidesim site | Cheapest, and it defeats the purpose: cross-origin, so no object on the glass can reach into the viewer. Dropped |

## tui-core

One repository, three published packages, an npm workspace like the others.

| Package | From | What it is |
| --- | --- | --- |
| `@tui-core/input` | `packages/tuio-input` | TUIO 2.0 and TUIO 1.1 over WebSocket and the mouse behind one `TableInput`: markers, positions as fractions of the sensor, an angle that keeps counting past 2 pi, the role and target vocabulary, and the hit test of a position against the anchors of an anatomy |
| `@tui-core/kit` | `packages/tui-kit` | What every table application shares: the surface, the dials, the pictures and cards of the objects, the band of numbers, the panel in the corner, the notes behind the elements, the course below the scene, the quiz, the voice and the words |
| `@tui-core/simulator` | `packages/tuio-simulator` | A TUIO 2.0 tracker for development: a control surface in a browser page and the bundles of a tracker on a WebSocket, on plain `node`, in either version of the protocol and over either transport |

The directories are renamed on the way in: `packages/tuio-input` becomes `packages/input`,
`packages/tui-kit` becomes `packages/kit`, and `packages/tuio-simulator` becomes
`packages/simulator`, so a directory and the second half of its published name are the same
word. The subtree split preserves the history under the old paths; the rename of the directory
and the rewrite of the `@pkpdsim-tui/` scope in the moved source go in as new commits on top of
it, rather than as a filter over the history, so the preserved commits stay the commits that
were reviewed.

`@tui-core/input` depends on nothing of ours. `@tui-core/kit` depends on `@tui-core/input`.
`@tui-core/simulator` depends on neither: it is a tracker, and a tracker and a receiver share
only the protocol. `wrapAngle` is deliberately duplicated between the simulator and the input
layer today, and stays duplicated, with the comment that says why.

### Building for publication

The packages are consumed as source today. Published, they must carry JavaScript and types:

- A `tsconfig.build.json` per package, extending the root with `noEmit: false`,
  `declaration: true`, `declarationMap: true`, `allowImportingTsExtensions: false`, and
  `outDir: dist`.
- `exports` maps that name the entry, the types, and the non-TypeScript files a consumer needs:
  `@tui-core/kit` ships `table.css` and `icons.mjs` with its `icons.d.mts`, and both must be
  reachable as `@tui-core/kit/table.css` and `@tui-core/kit/icons.mjs`.
- `files` limited to `dist`, `src` and the license, so the tarball carries the source maps point
  at.
- `@tui-core/simulator` is plain `node` modules with no build, and ships `src` and `public` as
  they are. It exposes a `bin` so a dependent can resolve its server.
- `publishConfig.access: "public"` on all three.

### Publishing

The `publish` job of `ci.yml` runs on a tag and only after the `node` and `windows` jobs have
passed on that tagged tree, so a tree that does not type-check, test and build never reaches the
registry. `test/release.test.ts` runs inside those jobs and fails when the version of a workspace
disagrees with the root, so a version mismatch is caught before a publish rather than between two
of them. The three packages are published in dependency order: `input`, then `kit`, then
`simulator`.

Trusted publishing through npm's OIDC is preferred, because it needs no long-lived secret; an
`NPM_TOKEN` in the repository secrets is the fallback where that is not available. Either way a
publish is idempotent per version: npm refuses a version it already has, so re-running the job
after a partial failure finishes the remaining packages and leaves the published ones alone. A
failure that leaves one of three published is recovered by re-running the job, never by moving a
tag.

### The simulator, resolved rather than pathed

`scripts/dev.mjs` spawns the simulator today by joining
`packages/tuio-simulator/src/server.mjs` onto the repository root. After the split both
applications resolve it out of `node_modules` instead, with the `binScript` of the existing
`scripts/bin.mjs`: it reads the `bin` field of the manifest of an installed package and returns
the absolute path of the script, which is then handed to `process.execPath`. So
`@tui-core/simulator` declares `"bin": {"tui-simulator": "src/server.mjs"}` and an application
calls `binScript("@tui-core/simulator", "tui-simulator")`. Nothing in `bin.mjs` changes.

That keeps the Windows rule intact: no `.bin` shim is ever invoked. `scripts/bin.mjs` stays in
each application rather than moving to `tui-core`, because what each one resolves with it is
`vite`, its own build tool, and a browser kit has no business shipping a node launcher. It is 34
lines with no knowledge of a table in it, and `test/bin.test.ts` keeps covering it in each
repository. `test/scripts.test.ts` keeps asserting that the `table` script carries no simulator
and the `simulator` script does.

## tui-pkpdsim

What stays, renamed throughout: `apps/table` and the nine packages `core-runtime`,
`cardio-sim`, `lobes-sim`, `glimepiride-sim`, `perfusion-sim`, `cardiovascular-table`,
`lobes-table`, `glimepiride-table`, `perfusion-table`. `cardio-sim` stays as it is, including
the fact that `lobes-table` and `glimepiride-table` depend on it.

Their imports of `@pkpdsim-tui/tuio-input` and `@pkpdsim-tui/tui-kit` become
`@tui-core/input` and `@tui-core/kit`, declared as released versions rather than workspace
links. Everything else keeps its shape.

### The rename

`pkpdsim-tui` becomes `tui-pkpdsim` in:

- the root `package.json`: `name`, `repository.url`
- the scope of every workspace package: `@pkpdsim-tui/*` to `@tui-pkpdsim/*`, and every import
  of one
- `pyproject.toml`: the `name` and the description of the documentation build
- `zensical.toml`: `site_name`, `site_url`, `repo_url`, `repo_name`, `site_description`
- `README.md`: the title, every badge URL and every documentation link
- `docs/`: every link and every mention
- the release archives: `pkpdsim-tui-models-<version>.tar.gz` and
  `pkpdsim-tui-voice-<version>.tar.gz` become `tui-pkpdsim-*`, in `scripts/assets.mjs`, in
  `.gitignore` and in the documentation
- the first line of a release notes file, which `test/release.test.ts` looks for and the GitHub
  release is built from: `# Release notes for tui-pkpdsim x.y.z`

Releases 0.1.0 through 0.2.4 carry archives under the old names. `scripts/assets.mjs` falls back
to the `pkpdsim-tui-` prefix for a version below 0.3.0, so an old tag stays installable.

`archiveName(part, version)` is a pure function and `test/assets.test.ts` already asserts it, so
the fallback is tested the same way and reaches no network: `archiveName("models", "0.2.4")` is
`pkpdsim-tui-models-0.2.4.tar.gz` and `archiveName("models", "0.3.0")` is
`tui-pkpdsim-models-0.3.0.tar.gz`.

The GitHub repository is already `tui-pkpdsim` and `pkpdsim-tui` redirects to it, so nothing
moves on GitHub. Its description and homepage are updated to match.

## tui-lobule

A new application repository, built to the shape of `tui-pkpdsim` so that somebody who knows one
knows the other: an npm workspace, one application under `apps/`, the model and scene layer in
`packages/`, the same scripts, the same tests, the same site.

What it shows, which is what the conversation settled and the detail of which is the builder's:

- **The lobule demo**, which is slidesim in the browser: the wasm meshes a parametric lobule as a
  2D sheet or a 3D slab, solves the perfusion and steps the spatial transcriptomics study, with
  the cell model compiled from SBML. No server computes anything.
- **The viewer**, which is the same `<slidesim-viewer>` element reading a finished result/2 Zarr
  store: fields and cell values on the mesh over time.

What the glass adds is the point of the repository. An object on the surface drives the
parameters of the lobule, the slice, the variable on show and the time, through
`@tui-core/input`, and the furniture around the canvas is `@tui-core/kit`: the band of numbers,
the panel in the corner, the notes behind the elements, the words in three languages at three
levels. The scene of this application is a WebGPU canvas rather than an SVG, so it uses the
chrome of the kit and not its scene machinery.

### The artifacts it needs

Fetched from a slidesim release by `scripts/assets.mjs`, checked against a `.sha256` before
anything is unpacked, and gitignored:

- the built viewer, `slidesim-viewer.js`
- `slidesim.wasm` and its JavaScript glue, `slidesim.mjs`, `pool.mjs`, `kernel-worker.mjs`
- the sbmlsim-core `compiler.wasm` and `mathlib.wasm`, and `compile.mjs` with `kernel.mjs`
- the cell model `spt_liver_cell.xml`
- an example `result.zarr` for the viewer, which is 15 MB in 2D and 157 MB in 3D

slidesim builds all of this in CI for its documentation site today but does not publish it on a
release, and its viewer is on the branch `feat/viewer-pins` with no release that carries it.
Decided: the slidesim side is part of this work and comes before `tui-lobule`. Merge the viewer
branch, add a job to its CI that packs the viewer, the wasm and the cell model into one archive
with a `.sha256` beside it, and cut a release. `tui-lobule` then installs from that release and
nothing is planned against an invented layout.

### What its server must send

The live demo needs cross-origin isolation, so the development server and whatever serves the
build must send `Cross-Origin-Opener-Policy: same-origin` and
`Cross-Origin-Embedder-Policy: require-corp`. `scripts/table.mjs` of this repository sets them,
and the documentation says what a machine at a booth has to send. The browser needs WebGPU, and
the application says so plainly on the surface when it is missing rather than showing an empty
canvas.

## The same setup in all three

The shape every repository carries, so that one is the other with different content:

| Thing | The same in all three |
| --- | --- |
| `AGENTS.md` | The same sections in the same order: what this repository is, the commands, the architecture, the conventions, branches and releases, the working style. `CLAUDE.md` is a symlink to it, and both are tracked |
| `.github/workflows/ci.yml` | Jobs `node`, `windows`, `release` and `sync-main`. Type check, test, build on both platforms; a tag builds the GitHub release from `release-notes/<tag>.md` and fast-forwards `main`. `tui-core` adds a `publish` job that pushes the three packages to npm on a tag |
| `.github/workflows/docs.yml` | Zensical built strict with `uv`, deployed to GitHub Pages |
| `.github/rulesets/` | `develop.json`, `main.json`, `tags.json` and `apply.sh`, with the check names of that repository |
| `pyproject.toml` | The documentation build only, named `tui-<name>-docs`. Nothing node imports |
| `zensical.toml` | The same theme and the same `extra.css`. The navigation goes from what a visitor sees to how it is made |
| `docs/` | `index.md`, the application pages, `table.md`, `simulator.md`, `development.md`, `languages.md`, in that order. `tui-core` has no application pages and gains a page per package instead |
| `release-notes/` | One file per version, first line `# Release notes for <repository> x.y.z` |
| `test/` | `release.test.ts` and `scripts.test.ts` in all three; `bin.test.ts` and `assets.test.ts` wherever there is a launcher or a release asset |
| `vitest.config.ts`, `tsconfig.json`, `.gitattributes`, `.gitignore`, `LICENSE` | The same files, with the paths of that repository |
| `scripts/` | `table.mjs`, `dev.mjs` and `bin.mjs` in both applications; `assets.mjs` wherever a release carries assets |

These files are copied, not generated, and they are kept in step by hand. A generator or a
template repository for seven small files in three repositories would be a fourth thing to
maintain and a worse trade. `tui-core` is the reference copy: when one of them changes in a way
that belongs in all three, it changes there first, and the `AGENTS.md` of each application says
so. The drift that matters is drift in the kit, which is a published package with a version and
cannot drift silently; a workflow that falls a step behind is visible the moment it runs.

The release ritual is the one in `docs/development.md` today, in all three: branch off
`develop`, write the notes, set the version across every workspace, green checks, merge, tag.

## The split, in order

0. **Settle the name on the registry before anything moves.** Create the `@tui-core` scope and
   confirm it with a `npm publish --dry-run` of a placeholder. Every import, `exports` map, test
   and documentation page in all three repositories carries this name, so finding out at the
   first real publish that the scope is taken would be a rename across three plans. Until it is
   confirmed the name is a parameter of the work, and the fallbacks are the unscoped `tui-core-*` names or `@konigmatt/tui-core-*`.
1. **`tui-core` first**, because both applications depend on it. Subtree-split
   `packages/tuio-input`, `packages/tui-kit` and `packages/tuio-simulator` out of this
   repository with their history, assemble the workspace around them, add the build and the
   `exports` maps, bring over the shared setup, write the site, and publish 0.1.0 to npm.
2. **`tui-pkpdsim` second.** Remove the three packages, depend on `@tui-core/*` at the released
   version, do the rename, update the documentation, and release 0.3.0 with archives under the
   new names and the fallback for the old ones.
3. **`tui-lobule` last**, once there is a published `tui-core` to build on and slidesim publishes
   its artifacts.

Each of the three is its own plan and its own set of pull requests. Nothing is deleted from this
repository until `tui-core` is published and installable.

## What is left to the builder

- The npm scope. `@tui-core/*` was chosen. The registry answers "Scope not found" for it, so it
  is free, but a scope that is not the publisher's own username has to exist as an npm
  organization, and an organization is created in the web interface and not by the CLI. The
  account is `konigmatt`, so the two fallbacks that need nothing created are the unscoped
  `tui-core-input`, `tui-core-kit` and `tui-core-simulator`, all three free, or
  `@konigmatt/tui-core-*`.
- Whether each `tui-core` package builds with `tsc` alone or with Vite in library mode. `tsc`
  is the simpler answer and the preference unless the CSS or the SVG assets of the kit force
  otherwise.
- The exact `exports` map of each package, and which of today's internal modules become public
  API. The surface should be what `index.ts` exports today and no more.
- The division of `tui-lobule` into packages, its roles and markers, its words in three
  languages at three levels, and its quiz, following the numbered recipe in
  `docs/development.md`.
- Which slidesim release `tui-lobule` pins, and the name and layout of the artifact archive,
  agreed with the slidesim side.
- The content of the example application in `tui-core`. It carries one scene, two roles and the
  full chrome of the kit, in three languages, and exists to be the kit's second caller. Decided
  in: it ships with 0.1.0.

## Calls made in writing this up

These were not decided in conversation. They are the writer's calls and are open to correction:

- `core-runtime` and `cardio-sim` stay in `tui-pkpdsim`.
- The directories in `tui-core` are `input`, `kit` and `simulator`, renamed from their old names
  in a commit on top of the preserved history.
- `@tui-core/simulator` declares a `bin` and is resolved with the existing `binScript`.
  `scripts/bin.mjs` stays in each application for `vite`.
- The `@tui-core` scope is confirmed on the registry as step 0, before any code moves.
- Publishing runs after the platform jobs pass on the tag, in dependency order, with trusted
  publishing preferred over a token, and is recovered by re-running rather than by moving a tag.
- The archive fallback is tested as a pure function, with no network.
- The shared files are copied and kept in step by hand, with `tui-core` as the reference copy.
- This document lives in `specs/` rather than in the published `docs/`.

## Risks

- **A three-repository change is three releases.** Until `tui-core` 0.1.0 is on npm, nothing in
  `tui-pkpdsim` can be cut. The order above is the mitigation; the risk is a half-finished
  state that lasts.
- **The kit was written for the four tables.** Pulling it out will expose places where it knows
  something about them. Decided: `tui-core` 0.1.0 ships the kit as it is, without an audit, and
  what `tui-lobule` finds comes back as 0.2.0. `tui-pkpdsim` is therefore likely to be re-cut
  once 0.2.0 lands, which is accepted. The example application inside `tui-core` is the cheap
  half of the audit: it gives the kit a second caller from the first release, so the worst of
  the coupling is found before either real application depends on it.
- **The published build changes how types are consumed.** Today one `tsc` checks everything.
  After the split an application checks against the `.d.ts` of a release, so a kit change that
  type-checks in `tui-core` can still break an application. The example application in
  `tui-core` and the two applications' own CI are what catch it.
- **slidesim is moving fast.** Its viewer is on a feature branch and its result format is
  versioned at 2. `tui-lobule` pins a release and bumps deliberately.

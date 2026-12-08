# tui-pkpdsim Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Take the input layer, the kit and the simulator out of this repository, depend on the published `@tui-core/*` 0.1.0 instead, rename every `pkpdsim-tui` to `tui-pkpdsim`, and release 0.3.0.

**Architecture:** The workspace keeps `apps/table` and its nine model and table packages. The three removed packages come back as registry dependencies, so the type check now runs against the `.d.ts` of a release rather than against source in the same tree. Nothing a visitor sees changes.

**Tech Stack:** node >=22, TypeScript, Vite, vitest, Zensical on `uv`, GitHub Actions.

**Spec:** `specs/2026-12-08-three-repositories-design.md`

## Global Constraints

- Never the em dash character. A plain dash.
- No attribution of any agent anywhere.
- `@tui-core/input` and `@tui-core/kit` at `^0.1.0`; `@tui-core/simulator` a devDependency of the root.
- The version of the whole repository becomes 0.3.0, in the root, every workspace and `release-notes/0.3.0.md`, whose first line is `# Release notes for tui-pkpdsim 0.3.0`.
- A command of a package is started as the script it is, with the running `node`, never through a `node_modules/.bin` shim.
- No flags to `npm run`.
- Markdown carries no hard line wraps.
- Releases 0.1.0 through 0.2.4 must stay installable: their archives are named `pkpdsim-tui-*`.

## Review Focus

- `npm run assets` on a checkout of 0.2.4 must still find its archives under the old prefix. Pinned in Task 3.
- `npm run dev` must start the simulator from `node_modules`, on Windows too, where a `.bin` shim is not a program. Pinned in Task 1.
- The four tables must still draw after the kit becomes a tarball: a kit change that type-checks can still break a scene. Pinned in Task 4.
- Every visitor's saved stars live under a key the kit renamed, so they are lost on upgrade. Named in the release notes in Task 5.
- The documentation must not describe packages the repository no longer has. Pinned in Task 4.

---

### Task 1: Depend on tui-core instead of carrying it

**Files:**
- Delete: `packages/tuio-input/`, `packages/tui-kit/`, `packages/tuio-simulator/`
- Modify: every `packages/*/package.json` and `apps/table/package.json` that named them; every import of them; `scripts/dev.mjs`; `vitest.config.ts`; root `package.json`
- Test: `test/scripts.test.ts`, `test/bin.test.ts`

- [ ] **Step 1: Remove the three packages and depend on the releases**

`@pkpdsim-tui/tuio-input` becomes `@tui-core/input` and `@pkpdsim-tui/tui-kit` becomes `@tui-core/kit`, at `^0.1.0`, in every manifest that named them and in every import. `@tui-core/simulator` at `^0.1.0` is a devDependency of the root, because only `scripts/dev.mjs` uses it.

- [ ] **Step 2: Resolve the simulator rather than path to it**

`scripts/dev.mjs` joins `packages/tuio-simulator/src/server.mjs` onto the repository root today. It calls `binScript("@tui-core/simulator", "tui-simulator")` instead. The root `simulator` script becomes that same resolution, not a path.

- [ ] **Step 3: Drop the tuio-client alias from `vitest.config.ts`**

`@tui-core/input` names the ES bundle in its own source, so no consumer needs the alias. Nothing in this repository imports `tuio-client` any more.

- [ ] **Step 4: Run the suite**

Run: `npm install && npm test && npm run typecheck && npm run build`
Expected: PASS. `test/scripts.test.ts` still finds a `simulator` script and a `table` script with no simulator in it.

- [ ] **Step 5: Commit**

---

### Task 2: The rename

**Files:**
- Modify: root `package.json`, every `packages/*/package.json`, `pyproject.toml`, `zensical.toml`, `README.md`, `docs/**`, `.gitignore`, `scripts/assets.mjs`

- [ ] **Step 1: `pkpdsim-tui` becomes `tui-pkpdsim` everywhere**

The package name, the repository url, the workspace scope `@pkpdsim-tui/*` to `@tui-pkpdsim/*` with every import of one, the documentation build name, the site name, url and repository, and every link and mention in `README.md` and `docs/`.

- [ ] **Step 2: Run the suite and the strict docs build**

Run: `npm test && npm run typecheck && npm run build && npm run docs:build`

- [ ] **Step 3: Commit**

---

### Task 3: The archives of a release keep the old ones reachable

**Files:**
- Modify: `scripts/assets.mjs`, `.gitignore`
- Test: `test/assets.test.ts`

- [ ] **Step 1: Write the failing test**

```ts
it("names an archive for the repository, and for what the repository used to be called", () => {
  expect(archiveName("models", "0.3.0")).toBe("tui-pkpdsim-models-0.3.0.tar.gz");
  expect(archiveName("voice", "1.0.0")).toBe("tui-pkpdsim-voice-1.0.0.tar.gz");
  // Every release up to 0.2.4 carries archives under the name the repository had then, and a
  // checkout of one of those tags installs itself from them.
  expect(archiveName("models", "0.2.4")).toBe("pkpdsim-tui-models-0.2.4.tar.gz");
  expect(archiveName("voice", "0.1.0")).toBe("pkpdsim-tui-voice-0.1.0.tar.gz");
});
```

- [ ] **Step 2: Run it to see it fail**

- [ ] **Step 3: Implement the fallback in `archiveName(part, version)`**

Below 0.3.0 the prefix is `pkpdsim-tui-`, from 0.3.0 on it is `tui-pkpdsim-`. Compare as three numbers, not as strings, or `0.10.0` sorts below `0.3.0`.

- [ ] **Step 4: Run it to see it pass, and update `.gitignore` for both prefixes**

- [ ] **Step 5: Commit**

---

### Task 4: The documentation, the agent file and the four tables on the glass

**Files:**
- Modify: `AGENTS.md`, `docs/development.md`, `docs/simulator.md`, `docs/index.md`, `.github/workflows/ci.yml`

- [ ] **Step 1: The layout no longer lists packages this repository does not have**

`docs/development.md` describes the nine packages it keeps and says that the input layer, the kit and the simulator come from `tui-core`, with a link. `docs/simulator.md` points at the simulator of that repository. `AGENTS.md` says the same in its architecture section, and that `tui-core` is the reference copy of the shared setup.

- [ ] **Step 2: Carry over the two CI fixes made in tui-core**

The `release` job waits for both platform jobs, not for `node` alone.

- [ ] **Step 3: Look at all four tables in a browser**

Run `npm run dev`, open each of `?app=cardiovascular`, `lobes`, `glimepiride` and `perfusion`, put an object on the surface and confirm the scene, the band, the panel and the notes draw. The kit is a tarball now; a type check cannot tell you a scene is right.

- [ ] **Step 4: Commit**

---

### Task 5: Release 0.3.0

- [ ] **Step 1: Write `release-notes/0.3.0.md`**

First line `# Release notes for tui-pkpdsim 0.3.0`. It says what moved to `tui-core`, that the repository and its archives are renamed with the old ones still reachable, and that the stars a visitor collected are kept under a key the kit renamed and so start again from none.

- [ ] **Step 2: Set the version across every workspace**

Run: `npm version 0.3.0 --workspaces --include-workspace-root --no-git-tag-version`

- [ ] **Step 3: Everything passes**

Run: `npm run typecheck && npm test && npm run build && npm run docs:build`

- [ ] **Step 4: Pull request against `develop`, then tag once merged**

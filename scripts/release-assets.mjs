/**
 * Whether the release of a tag carries the resources of the table.
 *
 * A release of this repository is the tag, the notes and 68 MB of compiled models and voice
 * clips. The archives cannot be built by a workflow: they come from a checkout which has a
 * pkpdsim beside it and from a run of the voice, so they are packed by hand and put on the
 * release by hand. A step done by hand is a step which gets forgotten, and 0.3.0 was released
 * without them.
 *
 * What that costs is not a broken build. The install of a clone falls back to writing the
 * assets from a checkout, so everything passes, the release page looks finished, and the table
 * a visitor stands in front of is empty. This is the check which makes that loud instead: the
 * release of a tag either carries all four files or the workflow of that tag fails.
 *
 * It reads the release through the API rather than the download URLs, so it sees the assets of
 * a draft release as well, which is what the procedure makes first.
 */

import {readFile} from "node:fs/promises";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";

import {PARTS, archiveName} from "./assets.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const REPOSITORY = "matthiaskoenig/tui-pkpdsim";

/**
 * The four files a release carries: an archive of each part, and the sha256 beside it.
 *
 * The sums are not decoration. `scripts/assets.mjs` checks an archive it downloads against the
 * sum published next to it, so an archive which arrives without one is an archive nothing can
 * vouch for.
 */
export function expectedAssets(release) {
  return PARTS.flatMap(part => {
    const archive = archiveName(part.id, release);
    return [archive, `${archive}.sha256`];
  });
}

/** The names of `expectedAssets` which `present` does not hold, in the order they are expected. */
export function missingAssets(release, present) {
  const have = new Set(present);
  return expectedAssets(release).filter(name => !have.has(name));
}

/** The version of this checkout, which on a tagged tree is the version of the tag. */
async function version() {
  const manifest = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  return manifest.version;
}

export function parseOptions(argv) {
  const options = {release: undefined, repository: REPOSITORY};
  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--version") options.release = argv[index += 1];
    else if (argument === "--repository") options.repository = argv[index += 1];
    else if (argument === "--help" || argument === "-h") options.help = true;
    else throw new Error(`unknown option '${argument}'`);
  }
  return options;
}

function usage() {
  return [
    "Whether the release of a version carries the resources of the table.",
    "",
    "  node scripts/release-assets.mjs                      the version of this checkout",
    "  node scripts/release-assets.mjs --version 0.3.1      another version",
    "  node scripts/release-assets.mjs --repository owner/name",
    "",
    "Reads GITHUB_TOKEN, or GH_TOKEN, where it is set. A public release needs no token;",
    "a draft release is only visible with one.",
    "",
  ].join("\n");
}

function headers() {
  const token = process.env["GITHUB_TOKEN"] ?? process.env["GH_TOKEN"];
  return {
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
    // A name is asked for by the API, and this one says what is calling without saying who.
    "user-agent": "tui-pkpdsim-release-check",
    ...(token ? {authorization: `Bearer ${token}`} : {}),
  };
}

async function ask(url, release) {
  const answer = await fetch(url, {headers: headers()});
  if (answer.status === 404) return undefined;
  if (!answer.ok) {
    throw new Error(`the release of ${release} could not be read: ${answer.status} ${answer.statusText}`);
  }
  return answer.json();
}

/**
 * The names of the assets the release of `release` carries, or nothing where there is no release.
 *
 * Twice, because a draft release is not a release of a tag as far as the API is concerned: a
 * draft has no tag yet, so "get a release by tag name" answers 404 for one and it has to be
 * found among the releases by the tag it says it will have. The procedure makes a draft and the
 * workflow of the tag publishes it, so both are the normal case and neither is a fallback.
 */
export async function assetsOf(options, release) {
  const base = `https://api.github.com/repos/${options.repository}/releases`;
  const tagged = await ask(`${base}/tags/${release}`, release);
  if (tagged !== undefined) return (tagged.assets ?? []).map(asset => asset.name);

  const all = (await ask(`${base}?per_page=100`, release)) ?? [];
  const draft = all.find(one => one.tag_name === release);
  if (draft === undefined) return undefined;
  return (draft.assets ?? []).map(asset => asset.name);
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseOptions(argv);
  if (options.help) {
    process.stdout.write(usage());
    return 0;
  }
  const release = options.release ?? (await version());
  const present = await assetsOf(options, release);

  if (present === undefined) {
    process.stderr.write(
      `\nThe tag ${release} has no release.\n\n`
      + "  A release of this repository is made where its resources are, because they cannot\n"
      + "  be built by a workflow. See the release procedure in docs/development.md: pack the\n"
      + "  archives, create the release with them, then push the tag.\n\n");
    return 1;
  }

  const missing = missingAssets(release, present);
  if (missing.length > 0) {
    process.stderr.write(
      `\nThe release of ${release} does not carry the resources of the table.\n\n`
      + `${missing.map(name => `  missing  ${name}\n`).join("")}`
      + "\n  An install of this release writes the assets from a checkout instead of taking\n"
      + "  them, so a clone of it is not a table: it passes every check and shows an empty\n"
      + "  surface. Pack them and put them on the release:\n\n"
      + "    npm run assets:check\n"
      + "    npm run assets:pack\n"
      + `    gh release upload ${release} ${expectedAssets(release).join(" ")}\n\n`);
    return 1;
  }

  process.stdout.write(
    `the release of ${release} carries the resources of the table\n`
    + `${expectedAssets(release).map(name => `  ${name}\n`).join("")}`);
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().then(code => process.exit(code), error => {
    process.stderr.write(`${error.message}\n`);
    process.exit(1);
  });
}

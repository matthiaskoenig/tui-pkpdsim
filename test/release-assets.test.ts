/**
 * Whether the release of a tag carries the resources of the table.
 *
 * A release of this repository is the tag, the notes and 68 MB which no workflow can build. The
 * archives are packed by hand, and 0.3.0 went out without them: nothing failed, because an
 * install falls back to writing the assets from a checkout, so the release page looked finished
 * and a clone of it was an empty surface. This is the check which makes that loud, and these are
 * the cases it has to get right.
 */

import {afterEach, describe, expect, it, vi} from "vitest";

// @ts-expect-error - a script of the repository, which is JavaScript on purpose
import {assetsOf, expectedAssets, missingAssets, parseOptions} from "../scripts/release-assets.mjs";

describe("what a release has to carry", () => {
  it("is an archive of each part and the sum beside it", () => {
    expect(expectedAssets("0.3.1")).toEqual([
      "tui-pkpdsim-models-0.3.1.tar.gz",
      "tui-pkpdsim-models-0.3.1.tar.gz.sha256",
      "tui-pkpdsim-voice-0.3.1.tar.gz",
      "tui-pkpdsim-voice-0.3.1.tar.gz.sha256",
    ]);
  });

  // The sums are not decoration: `scripts/assets.mjs` checks an archive it downloads against
  // the sum published next to it, so an archive which arrives alone is one nothing vouches for.
  it("asks for the sum of every archive", () => {
    const names = expectedAssets("1.0.0") as string[];
    const archives = names.filter(name => name.endsWith(".tar.gz"));
    expect(archives.length).toBeGreaterThan(0);
    for (const archive of archives) {
      expect(names).toContain(`${archive}.sha256`);
    }
  });

  // The archives of 0.1.0 to 0.2.4 lie on those releases under the name the repository had then
  // and cannot be renamed where they lie, so the check of an old tag asks for what is there.
  it("asks an old release for the name it was packed under", () => {
    expect(expectedAssets("0.2.4")).toContain("pkpdsim-tui-models-0.2.4.tar.gz");
    expect(expectedAssets("0.3.0")).toContain("tui-pkpdsim-models-0.3.0.tar.gz");
  });
});

describe("what is missing from a release", () => {
  it("is all of it where the release carries nothing", () => {
    expect(missingAssets("0.3.1", [])).toEqual(expectedAssets("0.3.1"));
  });

  it("is nothing where the release carries all four", () => {
    expect(missingAssets("0.3.1", expectedAssets("0.3.1"))).toEqual([]);
  });

  // The case a half finished upload leaves behind, and the one a release of only the models is:
  // a table with no voice is as broken as a table with no models, and both pass every check.
  it("is the one archive a release was left without", () => {
    const names = expectedAssets("0.3.1") as string[];
    expect(missingAssets("0.3.1", names.filter(name => !name.includes("voice")))).toEqual([
      "tui-pkpdsim-voice-0.3.1.tar.gz",
      "tui-pkpdsim-voice-0.3.1.tar.gz.sha256",
    ]);
  });

  it("is the sum of an archive which arrived without one", () => {
    const names = expectedAssets("0.3.1") as string[];
    expect(missingAssets("0.3.1", names.filter(name => !name.endsWith(".sha256")))).toEqual([
      "tui-pkpdsim-models-0.3.1.tar.gz.sha256",
      "tui-pkpdsim-voice-0.3.1.tar.gz.sha256",
    ]);
  });

  // A release carries the source archives GitHub puts on every one of them, and whatever else
  // somebody attached. None of that is a reason to fail, and none of it stands in for an archive.
  it("ignores what a release carries beside them", () => {
    const names = [...(expectedAssets("0.3.1") as string[]), "Source code (zip)", "notes.pdf"];
    expect(missingAssets("0.3.1", names)).toEqual([]);
  });

  it("is not satisfied by the archive of another version", () => {
    expect(missingAssets("0.3.1", expectedAssets("0.3.0"))).toEqual(expectedAssets("0.3.1"));
  });
});

describe("the options of the check", () => {
  it("is the version of this checkout when none is named", () => {
    expect(parseOptions([]).release).toBeUndefined();
  });

  it("takes a version and a repository", () => {
    const options = parseOptions(["--version", "0.3.1", "--repository", "owner/name"]);
    expect(options.release).toBe("0.3.1");
    expect(options.repository).toBe("owner/name");
  });

  it("refuses an option it does not know, rather than ignoring it", () => {
    expect(() => parseOptions(["--releases", "0.3.1"])).toThrow(/unknown option/u);
  });
});

describe("the release the check reads", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  /** The API, answering `byTag` for a release of a tag and `list` for the releases. */
  function api(byTag: unknown, list: unknown): void {
    vi.stubGlobal("fetch", vi.fn((url: string) => {
      const answer = url.includes("/releases/tags/") ? byTag : list;
      if (answer === undefined) {
        return Promise.resolve({status: 404, ok: false, statusText: "Not Found"});
      }
      return Promise.resolve({status: 200, ok: true, json: () => Promise.resolve(answer)});
    }));
  }

  it("is the release of the tag where there is one", async () => {
    api({assets: [{name: "tui-pkpdsim-models-0.3.1.tar.gz"}]}, []);
    await expect(assetsOf({repository: "owner/name"}, "0.3.1"))
      .resolves.toEqual(["tui-pkpdsim-models-0.3.1.tar.gz"]);
  });

  // The procedure makes a draft and the workflow of the tag publishes it. A draft has no tag
  // yet, so "get a release by tag name" answers 404 for one: a check which stopped there would
  // fail every release made the way the procedure says to make it.
  it("is the draft of that tag, which has no tag yet to be found by", async () => {
    api(undefined, [
      {tag_name: "0.3.0", draft: false, assets: [{name: "tui-pkpdsim-models-0.3.0.tar.gz"}]},
      {tag_name: "0.3.1", draft: true, assets: [{name: "tui-pkpdsim-voice-0.3.1.tar.gz"}]},
    ]);
    await expect(assetsOf({repository: "owner/name"}, "0.3.1"))
      .resolves.toEqual(["tui-pkpdsim-voice-0.3.1.tar.gz"]);
  });

  it("is nothing at all where the tag has neither a release nor a draft", async () => {
    api(undefined, [{tag_name: "0.3.0", draft: false, assets: []}]);
    await expect(assetsOf({repository: "owner/name"}, "0.3.1")).resolves.toBeUndefined();
  });

  it("is empty, and not nothing, where the release carries no asset", async () => {
    api({assets: []}, []);
    await expect(assetsOf({repository: "owner/name"}, "0.3.1")).resolves.toEqual([]);
  });

  // A rate limit, a token which cannot read the repository, a GitHub which is down: none of
  // those mean the archives are missing, and a check which reported them as missing would send
  // somebody packing 68 MB they have already packed.
  it("says so when the release could not be read at all", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.resolve(
      {status: 403, ok: false, statusText: "rate limit exceeded"})));
    await expect(assetsOf({repository: "owner/name"}, "0.3.1"))
      .rejects.toThrow(/could not be read: 403/u);
  });
});

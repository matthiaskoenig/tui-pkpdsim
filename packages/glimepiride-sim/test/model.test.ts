/**
 * The request against the compiled model it is solved on. The model is an asset of the release
 * and not in the repository, so this runs where the assets are, which is every checkout that
 * exports the model or packs a release, and is skipped by the checks of a pull request.
 */

import {existsSync, readFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {describe, expect, it} from "vitest";
import {GLIMEPIRIDE_COLUMNS, glimepirideRequest} from "../src/request.ts";

const MODEL = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..", "apps", "table", "public", "assets", "glimepiride", "solver", "model.json");

interface Symbol {
  readonly id: string;
  readonly settable?: boolean;
}

interface Description {
  readonly states: readonly Symbol[];
  readonly parameters: readonly Symbol[];
  readonly selections: readonly Symbol[];
}

/** The description of the compiled model, read only by a test which runs. */
function described(): Description {
  return JSON.parse(readFileSync(MODEL, "utf8")) as Description;
}

describe.skipIf(!existsSync(MODEL))("the compiled glimepiride model", () => {
  // A column the model does not have fails every solve, and the table stays empty.
  it("has every column the table reads", () => {
    // The time is the one column every model has and no description lists.
    const selections = new Set(["time", ...described().selections.map(selection => selection.id)]);
    const missing = GLIMEPIRIDE_COLUMNS.filter(column => !selections.has(column));
    expect(missing).toEqual([]);
  });

  it("lets the table set every parameter of the individual and of a further tablet", () => {
    const description = described();
    const settable = new Set(
      [...description.states, ...description.parameters]
        .filter(symbol => symbol.settable === true)
        .map(symbol => symbol.id));
    const request = glimepirideRequest({}, undefined, undefined, 2);
    const written = [
      ...(request.preinit ?? []).map(([id]) => id),
      ...request.changes.flatMap(change => change.values.map(([id]) => id)),
    ];
    expect(written.filter(id => !settable.has(id))).toEqual([]);
  });
});

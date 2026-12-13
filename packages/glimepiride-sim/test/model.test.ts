/**
 * The request against the compiled model it is solved on. The model is an asset of the release
 * and not in the repository, so this runs where the assets are, which is every checkout that
 * exports the model or packs a release, and is skipped by the checks of a pull request.
 */

import {existsSync, readFileSync} from "node:fs";
import {dirname, join} from "node:path";
import {fileURLToPath} from "node:url";
import {describe, expect, it} from "vitest";
import {
  GLIMEPIRIDE_CONTROLS, REFERENCE_BODIES, REFERENCE_BSA, REFERENCE_GFR,
} from "../src/individual.ts";
import {GLIMEPIRIDE_COLUMNS, glimepirideRequest} from "../src/request.ts";

const MODEL = join(
  dirname(fileURLToPath(import.meta.url)),
  "..", "..", "..", "apps", "table", "public", "assets", "glimepiride", "solver", "model.json");

interface Symbol {
  readonly id: string;
  readonly kind?: string;
  readonly initial?: number;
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

  // The body of the table is the dose which was swallowed, wherever it has got to, so every
  // amount of the drug the model carries is a column: a state which is not one is a part of the
  // dose which the bubbles leave out. The intravenous doses are never given here.
  it("reads every state of the drug the model carries", () => {
    const columns = new Set(GLIMEPIRIDE_COLUMNS);
    const unread = described().states
      .map(state => state.id)
      .filter(id => !columns.has(id) && !id.startsWith("IVDOSE_"));
    expect(unread).toEqual([]);
  });

  // The healthy GFR of a body is computed here as the model computes `GFR_base`, so the
  // constants of that formula are the ones of the model.
  it("has the reference body and the reference GFR the table computes with", () => {
    const description = described();
    const initial = new Map(
      [...description.states, ...description.parameters].map(symbol => [symbol.id, symbol.initial]));
    expect(initial.get("GFR_ref")).toBeCloseTo(REFERENCE_GFR / 1000, 12);
    expect(initial.get("BSA_ref")).toBeCloseTo(REFERENCE_BSA, 12);
    expect(initial.get("BW")).toBe(REFERENCE_BODIES.male.weight);
    expect(initial.get("HEIGHT")).toBe(REFERENCE_BODIES.male.height);
    expect(initial.get("fage_GFR")).toBe(1);
    expect(initial.get("Ka_dis_gli")).toBe(GLIMEPIRIDE_CONTROLS.absorption.value);
  });
});

/**
 * The bubbles of the body are the dose which was swallowed, wherever it has got to: every amount
 * of the drug the table reads stands on exactly one part of the body, and the parts together are
 * the dose.
 */

import {describe, expect, it} from "vitest";

import {createVoice} from "@tui-core/kit";
import {GLIMEPIRIDE_COLUMNS, TABLET} from "@tui-pkpdsim/glimepiride-sim";
import {amountIn, REGIONS} from "../src/body.ts";
import {glimepirideTraces} from "../src/cards.ts";

/** The columns which are no amount of the drug in a part of the body. */
const NOT_AMOUNTS = new Set([
  "time", "[Cve_gli]", "[Cve_gli_m1]", "[Cve_gli_m2]", "Aurine_gli_m1_m2", "Mr_gli",
]);

describe("the parts of the body", () => {
  it("hold every amount of the drug the table reads, each in one part", () => {
    const placed = REGIONS.flatMap(region => [...region.columns, ...(region.milligrams ?? [])]);
    expect(new Set(placed).size).toBe(placed.length);
    const amounts = GLIMEPIRIDE_COLUMNS.filter(column => !NOT_AMOUNTS.has(column));
    expect([...placed].sort()).toEqual([...amounts].sort());
  });

  it("are the dose together, the tablet counted in millimoles", () => {
    // A row with a millimole of every amount, and 490.616 mg of the tablet, which is one more.
    const sample: Record<string, number> = {Mr_gli: 490.616};
    for (const region of REGIONS) for (const column of region.columns) sample[column] = 1;
    sample[TABLET] = 490.616;
    const total = REGIONS.reduce((sum, region) => sum + amountIn(region, sample), 0);
    const columns = REGIONS.reduce((sum, region) => sum + region.columns.length, 0);
    expect(total).toBeCloseTo(columns + 1, 9);
  });

  it("put the tablet which is still being swallowed into the gut", () => {
    const gut = REGIONS.find(region => region.id === "gut");
    expect(gut?.milligrams).toEqual([TABLET]);
    expect(amountIn(gut!, {[TABLET]: 4, Mr_gli: 490.616})).toBeCloseTo(4 / 490.616, 12);
  });
});

describe("the plot", () => {
  // A trace whose column the request does not ask for is drawn as nothing at all.
  it("draws only columns the table asks the model for", () => {
    const columns = new Set(GLIMEPIRIDE_COLUMNS);
    const traces = glimepirideTraces(createVoice("en", "expert"));
    expect(traces.map(trace => trace.column).filter(column => !columns.has(column))).toEqual([]);
  });
});

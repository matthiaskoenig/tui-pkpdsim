/**
 * That the names of the organs stay off the body.
 *
 * The columns of names stood 31 cm from the middle, inside the reach of the arms, and "Niere",
 * "Haut" and "Milz" (kidney, skin, spleen) sat on the outline of the hands. The columns are set
 * by the silhouette now, outside its widest point.
 */

import {existsSync, readFileSync} from "node:fs";
import {describe, expect, it} from "vitest";

import type {Anatomy} from "@tui-pkpdsim/cardio-sim";
import {NAME_GAP, halfWidth, nameColumns} from "../src/names.ts";

/** A trunk 20 cm wide with arms which spread to 45 cm at the height of the hands. */
const BODY = '<path d="M-10,0 10,0 10,50 45,90 40,95 10,60 10,170 -10,170 -10,60 -40,95 -45.5,90 -10,50 Z" fill="#fff"/>'
  + '<path d="M-3,10 3,10 3,20 -3,20 Z"/>';

/** The anatomy the table is drawn with, which travels with a release and is not in the repository. */
const ANATOMY = new URL("../../../apps/table/public/assets/cardiovascular/cardiovascular-anatomy.json", import.meta.url);

describe("the columns of the names", () => {
  it("reach as far as the farthest point of the outline, the hand", () => {
    expect(halfWidth(BODY)).toBe(45.5);
  });

  it("stand a gap outside it, on both sides, so no name is read on the body", () => {
    const columns = nameColumns({svg: BODY});
    expect(columns.right).toBe(45.5 + NAME_GAP);
    expect(columns.left).toBe(-(45.5 + NAME_GAP));
  });

  it("keep the columns they had for a silhouette which cannot be read", () => {
    expect(nameColumns({svg: ""})).toEqual({left: -31, right: 31});
  });

  it.skipIf(!existsSync(ANATOMY))("clear the hands of every body of the anatomy", () => {
    const anatomy = JSON.parse(readFileSync(ANATOMY, "utf8")) as Anatomy;
    expect(Object.keys(anatomy.bodies).length).toBeGreaterThan(0);
    for (const [name, body] of Object.entries(anatomy.bodies)) {
      const widest = halfWidth(body.svg);
      // the hands of an adult spread far wider than the 31 cm the columns stood at
      expect(widest, name).toBeGreaterThan(40);
      expect(nameColumns(body).right, name).toBeGreaterThan(widest);
    }
  });
});

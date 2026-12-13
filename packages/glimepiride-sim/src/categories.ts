/**
 * The names a value of a dial carries: the CYP2C9 genotype behind an activity, the Child-Pugh
 * class behind a degree of cirrhosis, and the stage behind a creatinine clearance.
 *
 * A dial on the table is continuous, and a clinician reads categories, so the table says both:
 * the number it is set to, and the category it is nearest to.
 */

import {bodySurfaceArea, REFERENCE_BSA} from "./individual.ts";

/**
 * The activity of one allele, as a fraction of the wild type: `cyp2c9_allele_activity` of the
 * simulation experiments of glimepiride-model 0.8.0 (Dai2014, Yang2018), which a genotype averages over its two.
 */
export const ALLELE_ACTIVITY: Readonly<Record<string, number>> = {
  "*1": 1,
  "*2": 0.68,
  "*3": 0.23,
};

export interface Category {
  readonly label: string;
  readonly value: number;
}

/** The genotypes of CYP2C9, by the activity of the pair. */
export const GENOTYPES: readonly Category[] = Object.entries(ALLELE_ACTIVITY)
  .flatMap(([first, left], index, alleles) => alleles.slice(index).map(([second, right]) => ({
    label: `${first}/${second}`,
    value: (left + right) / 2,
  })))
  .sort((left, right) => right.value - left.value);

/**
 * The Child-Pugh classes of cirrhosis, by the severity of the model (`CP_severity`, the
 * `cirrhosis_map` of its simulation experiments): 0 healthy, 1, 2 and 3 the classes A, B and C.
 */
export const CIRRHOSIS_CLASSES: readonly Category[] = [
  {label: "healthy", value: 0},
  {label: "CPT A", value: 1},
  {label: "CPT B", value: 2},
  {label: "CPT C", value: 3},
];

/**
 * The stages of renal impairment, by creatinine clearance in ml/min: the GFR of the classes of
 * `pkpdsim.impairment.RENAL_FUNCTION_GFR` which `renal_map` of the experiments of the model
 * scales (normal 101, mild 50, moderate 35, severe 20 and end stage 10.5 ml/min), the same
 * classes the app of the model labels its clearances with.
 */
export const RENAL_CLASSES: readonly Category[] = [
  {label: "normal", value: 101},
  {label: "mild", value: 50},
  {label: "moderate", value: 35},
  {label: "severe", value: 20},
  {label: "end stage", value: 10.5},
];

/**
 * The clearance a renal stage is read at: the clearance of this body carried to the body
 * surface area of the reference adult of the model, which the clearances of the stages are
 * of. The stages of chronic kidney disease are a GFR per body surface area, so the healthy
 * kidneys of a child of 30 kg, which clear 69 ml/min, are normal and not mild.
 */
export function stageClearance(
  clearance: number, body: {readonly weight: number; readonly height: number},
): number {
  return clearance * REFERENCE_BSA / bodySurfaceArea(body.weight, body.height);
}

/** The category a value is nearest to, which is what the card beside the dial says. */
export function nearestCategory(categories: readonly Category[], value: number): Category {
  let nearest = categories[0];
  if (nearest === undefined) throw new RangeError("There are no categories to choose from.");
  for (const category of categories) {
    if (Math.abs(category.value - value) < Math.abs(nearest.value - value)) nearest = category;
  }
  return nearest;
}

/**
 * The individual the glimepiride model is solved for: the dose they take, the activity of their
 * CYP2C9, how cirrhotic their liver is, what their kidneys still clear and what they weigh.
 *
 * The parameters are the ones of `glimepiride_body_flat.xml` of glimepiride-model 0.8.0, the
 * model on the PBPK library of pkpdsim, and the named categories are the ones its simulation
 * experiments use, so a table and the model describe the same patient with the same numbers.
 */

/** The parameter of the model each control writes, and the values it may take. */
export interface GlimepirideControl {
  readonly id: string;
  readonly parameter: string;
  readonly label: string;
  readonly unit: string;
  readonly min: number;
  readonly max: number;
  /** The reference individual of this table, which is who is simulated without an object. */
  readonly value: number;
}

/** The sexes the body of the individual can be. The female body is the one a table opens with. */
export const SEXES = ["female", "male"] as const;

export type Sex = (typeof SEXES)[number];

/**
 * The reference adult of either sex, as `database/tables/physiology_human.toml` of pkpdsim
 * carries it (ICRP 89). The model scales the organs, their blood flows and the cardiac output
 * from the body weight and the height, so the sex of the individual is these two numbers.
 */
export const REFERENCE_BODIES: Readonly<Record<Sex, {weight: number; height: number}>> = {
  male: {weight: 73, height: 176},
  female: {weight: 60, height: 163},
};

/** What the body of an individual is set from: the height, which no dial carries. */
export const HEIGHT_PARAMETER = "HEIGHT";

/** What the age of the individual sets: the factor of the age of their healthy GFR. */
export const AGE_FACTOR_PARAMETER = "fage_GFR";

/**
 * The healthy GFR of the reference individual of the model, `GFR_ref`, in ml/min: the reference
 * man of 73 kg and 176 cm.
 */
export const REFERENCE_GFR = 125;

/**
 * The body surface area of the reference individual of the model, `BSA_ref`, in m2, which the
 * healthy GFR of an individual is scaled by.
 */
export const REFERENCE_BSA = 1.8891881960671537;

/** The body surface area of the model (Du Bois), in m2, from kilograms and centimetres. */
export function bodySurfaceArea(weight: number, height: number): number {
  return 0.007184 * weight ** 0.425 * height ** 0.725;
}

/**
 * The creatinine clearance of healthy kidneys of this body, in ml/min: `GFR_base` of the model
 * without cirrhosis, the reference GFR scaled with the body surface area (the same GFR per
 * 1.73 m2) and the factor of the age, `fage_GFR`. A child of 20 kg has half the GFR of a grown
 * up, and a body of ninety the GFR its years have left.
 */
export function healthyClearance(weight: number, height: number, ageFactor = 1): number {
  return REFERENCE_GFR * bodySurfaceArea(weight, height) / REFERENCE_BSA * ageFactor;
}

/**
 * The reference individual takes 4 mg, has two wild type alleles, no cirrhosis, the healthy
 * kidneys of their body and is the reference adult female of 60 kg. The male body is the same
 * individual at the male reference of 73 kg and 176 cm.
 */
/**
 * The tablets there are, in milligrams. A dose is a tablet somebody swallows and not any number
 * of milligrams: glimepiride is made in 1, 2, 3, 4 and 6 mg, a half tablet is what a small body
 * is started on, and 8 mg is two of the largest, which is the most anybody is given.
 */
export const GLIMEPIRIDE_DOSE_STEPS: readonly number[] = [0.5, 1, 2, 3, 4, 6, 8];

/**
 * What a body of this weight is started on, in milligrams.
 *
 * A grown up starts on 4 mg, and a child is not a small adult: the dose is carried down with
 * the body and rounded to a tablet which exists, so a child of twenty kilograms starts on one
 * milligram rather than on four. It is the dose a visitor finds on the dial when they walk up,
 * not a recommendation: what a child is actually given is a decision of a doctor, and
 * glimepiride is not a drug children are given at all.
 */
export function startingDose(weight: number): number {
  const reference = REFERENCE_BODIES.female.weight;
  const wanted = 4 * (Number.isFinite(weight) && weight > 0 ? weight : reference) / reference;
  let best = GLIMEPIRIDE_DOSE_STEPS[0] as number;
  for (const step of GLIMEPIRIDE_DOSE_STEPS) {
    if (Math.abs(step - wanted) < Math.abs(best - wanted)) best = step;
  }
  return best;
}

export const GLIMEPIRIDE_CONTROLS = {
  dose: {
    id: "dose", parameter: "PODOSE_gli", label: "Dose", unit: "mg",
    min: 0.5, max: 8, value: 4,
  },
  absorption: {
    // How fast the tablet dissolves in the stomach, which is the A of ADME on this table: the
    // drug has to be in solution before the gut wall lets it through.
    id: "absorption", parameter: "Ka_dis_gli", label: "Dissolution", unit: "/h",
    min: 0.25, max: 8, value: 2,
  },
  cyp2c9: {
    id: "cyp2c9", parameter: "LI__f_cyp2c9", label: "CYP2C9 activity", unit: "x",
    min: 0.23, max: 1, value: 1,
  },
  cirrhosis: {
    // The Child-Pugh severity of the model, 0 healthy and 1, 2 and 3 the classes A, B and C,
    // linear in between. It takes the shunt, the functional liver, the flows, the GFR, the
    // proteins of the plasma and CYP2C9 down together.
    id: "cirrhosis", parameter: "CP_severity", label: "Cirrhosis", unit: "",
    min: 0, max: 3, value: 0,
  },
  renal: {
    // The model takes the creatinine clearance as its glomerular filtration rate, relative to
    // the healthy GFR of the body (`GFR_base`), down to the end stage renal disease of 10 ml/min.
    // The reference is the healthy GFR of the reference man; the reference of a body is its own
    // `healthyClearance`, and the most anybody of the table clears is below the maximum.
    id: "renal", parameter: "f_renal_function", label: "Creatinine clearance", unit: "ml/min",
    min: 10, max: 200, value: REFERENCE_GFR,
  },
  weight: {
    // From the lightest body of four years, which is where the tables start, to a heavy adult.
    // What a dial of the table spans is narrower: it is what a body of that age can weigh.
    id: "weight", parameter: "BW", label: "Body weight", unit: "kg",
    min: 10, max: 170, value: REFERENCE_BODIES.female.weight,
  },
} as const satisfies Record<string, GlimepirideControl>;

export type GlimepirideIndividual = {
  -readonly [K in keyof typeof GLIMEPIRIDE_CONTROLS]: number;
};

/** The reference individual of a body, which is who is simulated with nothing on the table. */
export function referenceIndividual(sex: Sex = "female"): GlimepirideIndividual {
  const individual = Object.fromEntries(
    Object.entries(GLIMEPIRIDE_CONTROLS).map(([key, control]) => [key, control.value]),
  ) as GlimepirideIndividual;
  const body = REFERENCE_BODIES[sex];
  return {...individual, weight: body.weight, renal: healthyClearance(body.weight, body.height)};
}

/**
 * The height of an individual of that body and that weight. The reference height of the sex is
 * kept, because a dial changes what a person weighs and not how tall they are.
 */
export function heightOf(sex: Sex = "female"): number {
  return REFERENCE_BODIES[sex].height;
}

/** The individual with every value checked and the reference filled in. */
export function normalizeIndividual(
  individual: Partial<GlimepirideIndividual> = {},
): GlimepirideIndividual {
  const values = {} as GlimepirideIndividual;
  for (const [key, control] of Object.entries(GLIMEPIRIDE_CONTROLS) as
      [keyof GlimepirideIndividual, GlimepirideControl][]) {
    const value = Number(individual[key] ?? control.value);
    if (!Number.isFinite(value)) throw new RangeError(`${control.label} must be a finite number.`);
    if (value < control.min || value > control.max) {
      throw new RangeError(`${control.label} must be between ${control.min} and ${control.max} ${control.unit}.`);
    }
    values[key] = value;
  }
  return values;
}

/**
 * The individual as the parameters of the model. The kidneys are the one control that is not a
 * parameter: the model takes the fraction of the healthy GFR of the body that is left, and a
 * clearance above the healthy kidneys of the body does not make them clear more than they can.
 * The healthy GFR is the one without cirrhosis: the dial is the kidneys themselves, and the
 * model lowers the GFR of a cirrhotic liver on top of it (`fcp_gfr`).
 *
 * The height is a number and not a sex, because the person at the table has an age: a body of
 * nine years is the reference child of nine years, and only the grown ups are the two reference
 * adults of the library. The age gives the factor of the healthy GFR, which is 1 for a young
 * adult and what the years have left of it after forty.
 */
export function parametersOf(
  individual: Partial<GlimepirideIndividual> = {},
  height: number = heightOf(),
  ageFactor = 1,
): [string, number][] {
  const values = normalizeIndividual(individual);
  if (!Number.isFinite(height) || height <= 0) {
    throw new RangeError("The height must be a positive number of centimetres.");
  }
  if (!Number.isFinite(ageFactor) || ageFactor <= 0) {
    throw new RangeError("The factor of the age must be a positive number.");
  }
  const healthy = healthyClearance(values.weight, height, ageFactor);
  return [
    [AGE_FACTOR_PARAMETER, ageFactor],
    [HEIGHT_PARAMETER, height],
    [GLIMEPIRIDE_CONTROLS.dose.parameter, values.dose],
    [GLIMEPIRIDE_CONTROLS.absorption.parameter, values.absorption],
    [GLIMEPIRIDE_CONTROLS.cyp2c9.parameter, values.cyp2c9],
    [GLIMEPIRIDE_CONTROLS.cirrhosis.parameter, values.cirrhosis],
    [GLIMEPIRIDE_CONTROLS.renal.parameter, Math.min(values.renal / healthy, 1)],
    [GLIMEPIRIDE_CONTROLS.weight.parameter, values.weight],
  ];
}

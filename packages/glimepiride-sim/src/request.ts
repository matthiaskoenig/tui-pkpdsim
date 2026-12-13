/**
 * The request of one glimepiride course. The individual is set before the initial values are
 * resolved, which is how an oral dose is given: the tablet is swallowed when the clock starts.
 */

import {linspace} from "@tui-pkpdsim/core-runtime";
import type {SimulationRequest, TimedChange} from "@tui-pkpdsim/core-runtime";
import {GLIMEPIRIDE_CONTROLS, heightOf, parametersOf} from "./individual.ts";
import type {GlimepirideIndividual} from "./individual.ts";

/** The drug and its two metabolites, as the model names them. */
export const DRUGS = ["gli", "gli_m1", "gli_m2"] as const;

export type Drug = (typeof DRUGS)[number];

/**
 * The organs of the PBPK library the model has, by the prefix of their states: lung, heart,
 * brain, liver, kidney, stomach, gut, spleen, pancreas, muscle, skin, adipose, bone and gonads.
 */
export const ORGANS = [
  "LU", "HE", "BR", "LI", "KI", "ST", "GU", "SP", "PA", "MU", "SK", "AD", "BO", "GO",
] as const;

export type Organ = (typeof ORGANS)[number];

/** The segments of the lumen of the intestine, from the stomach to the rectum. */
export const SEGMENTS = [
  "st", "du", "jej1", "jej2", "ile1", "ile2", "cae", "asc", "tra", "des", "sig", "rec",
] as const;

/**
 * The states of one organ, in millimoles: the plasma of the organ for every drug, the
 * interstitium and the cells for glimepiride, which the model carries in its full form, and one
 * tissue for each metabolite, except in the liver, which makes them and so has both spaces of
 * them as well.
 */
export function organStates(organ: Organ): readonly string[] {
  return DRUGS.flatMap(drug => [
    `${organ}__Cpl_${drug}`,
    ...(drug === "gli" || organ === "LI"
      ? [`${organ}__Cis_${drug}`, `${organ}__Cic_${drug}`]
      : [`${organ}__Cti_${drug}`]),
  ]);
}

/**
 * The lumen of the gut, in millimoles: the dissolved drug of every segment, for the drug and
 * each metabolite, and the tablet which has not dissolved yet, which the stomach empties into
 * the intestine as a solid. The lumen of M1 and M2 is what the bile has brought into the gut and
 * the faeces have not yet carried out.
 */
export const LUMEN_STATES: readonly string[] = [
  ...DRUGS.flatMap(drug => SEGMENTS.map(segment => `GU__Clumen_${segment}_${drug}`)),
  ...SEGMENTS.filter(segment => segment !== "st").map(segment => `GU__Asolid_${segment}_gli`),
];

/** The blood of the vessels, in millimoles: the arteries, the veins and the portal vein. */
export const VESSEL_STATES: readonly string[] = DRUGS.flatMap(
  drug => [`Car_${drug}`, `Cve_${drug}`, `Cpo_${drug}`]);

/** The bile, in millimoles, which carries the metabolites from the liver into the gut. */
export const BILE_STATES: readonly string[] = DRUGS.map(drug => `Cbile_${drug}`);

/** What has left the body, in millimoles: the urine and the faeces. */
export const GONE_STATES: readonly string[] = DRUGS.flatMap(
  drug => [`Aurine_${drug}`, `Afeces_${drug}`]);

/**
 * The tablet which is still being swallowed, in milligrams: the oral dose of the model, which
 * it empties into the stomach after it is given.
 */
export const TABLET = "PODOSE_gli";

/**
 * The columns the table reads: the plasma, what leaves in the urine and in the faeces, and the
 * amount of the drug in every part of the body, which is in millimoles because the species of
 * the model are. Every state of the model is one of these, so the parts of the body are the
 * dose which was swallowed, wherever it has got to.
 */
export const GLIMEPIRIDE_COLUMNS: readonly string[] = [
  "time", "[Cve_gli]", "[Cve_gli_m1]", "[Cve_gli_m2]", "Aurine_gli_m1_m2", "Mr_gli", TABLET,
  ...LUMEN_STATES, ...BILE_STATES, ...VESSEL_STATES, ...GONE_STATES,
  ...ORGANS.flatMap(organStates),
];

/** How many daily tablets the table can give, which is one object of it. */
export const GLIMEPIRIDE_DOSES = {min: 1, max: 10, value: 1} as const;

/** The run the table asks for: fifty hours after the dose, read every ten minutes. */
export const GLIMEPIRIDE_SIMULATION = {
  start: 0,
  /** Fifty hours in minutes, the window the marimo application of the model uses. */
  end: 3000,
  points: 301,
} as const;

/** The settings of the solver, the same ones the exported examples of pkpdsim are run with. */
export const SOLVER_SETTINGS: Readonly<Record<string, unknown>> = {
  absolute_tolerance: {scalar: 1e-10},
  relative_tolerance: 1e-8,
  maximum_num_steps: 1_000_000,
  initial_time_step: 0,
  maximum_time_step: 0,
  stiff: true,
  linear_solver: "auto",
  jacobian: "auto",
};

/**
 * One course of the individual: a tablet every morning for as many mornings as asked for, and
 * the day of the last of them, which is what a tablet does in a day. One tablet is therefore
 * twenty four hours, which is the question this table asks: what happens to a drug in a day.
 * A further tablet is the dose put back into the stomach on the morning of its day, which is
 * what swallowing one is.
 */
export function glimepirideRequest(
  individual: Partial<GlimepirideIndividual> = {},
  height: number = heightOf(),
  columns: readonly string[] = GLIMEPIRIDE_COLUMNS,
  doses: number = GLIMEPIRIDE_DOSES.value,
  ageFactor = 1,
): SimulationRequest {
  const {start} = GLIMEPIRIDE_SIMULATION;
  const days = Math.min(
    GLIMEPIRIDE_DOSES.max, Math.max(GLIMEPIRIDE_DOSES.min, Math.round(doses)));
  const day = 24 * 60;
  const end = days * day;
  // Five minutes of the course per point, whatever the window is: enough for the rise after a
  // tablet, and enough for the peak of every one of ten days, which a coarser grid samples at a
  // different place each day and draws as peaks of different heights. The solver answers a day
  // of this grid in a millisecond or two and ten days of it in about fifteen, measured in the
  // browser of the table, and the surface draws the longer path at the rate it drew the short
  // one, so the grid is not what costs anything here.
  const points = days * 288 + 1;
  const dose = individual.dose ?? GLIMEPIRIDE_CONTROLS.dose.value;
  const changes: TimedChange[] = Array.from({length: days - 1}, (_unused, index) => ({
    time: (index + 1) * day,
    values: [[GLIMEPIRIDE_CONTROLS.dose.parameter, dose] as const],
  }));
  return {
    contract: "simulation/1",
    start,
    end,
    output: {times: linspace(start, end, points - 1)},
    preinit: parametersOf(individual, height, ageFactor),
    changes,
    steady_state: null,
    selections: columns,
    settings: SOLVER_SETTINGS,
  };
}

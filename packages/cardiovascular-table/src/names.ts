/**
 * Where the names of the organs are read: two columns at the edges of the body, clear of it.
 *
 * A column at a fixed distance from the middle ran through the arms, which spread wider than
 * the trunk, and "Niere", "Haut" and "Milz" sat on the outline of the hands. The columns are
 * set by the silhouette itself instead, a gap outside its widest point, so that no name of any
 * body stands on it, whatever person the table is solved for.
 */

import type {Body} from "@tui-pkpdsim/cardio-sim";

/** How far a column of names stands outside the widest point of the body, in centimetres. */
export const NAME_GAP = 3;
/** The columns of a body whose outline cannot be read, as they were drawn before. */
const FALLBACK = 31;

/**
 * How far the outline of a silhouette reaches from its middle, in centimetres. The silhouette
 * of pkpdsim is a set of paths of absolute points (`M x,y x,y ... Z`), so the farthest point of
 * any of them is the widest the body is, which is a hand.
 */
export function halfWidth(svg: string): number {
  let widest = 0;
  for (const path of svg.matchAll(/\bd="([^"]*)"/g)) {
    for (const point of (path[1] ?? "").matchAll(/(-?\d*\.?\d+(?:e[-+]?\d+)?)\s*,\s*-?\d*\.?\d+/gi)) {
      widest = Math.max(widest, Math.abs(Number(point[1] ?? 0)));
    }
  }
  return widest;
}

/** The x of the two columns of names, in the centimetres of the body. */
export function nameColumns(body: Pick<Body, "svg">): {readonly left: number; readonly right: number} {
  const half = halfWidth(body.svg);
  const x = half > 0 ? half + NAME_GAP : FALLBACK;
  return {left: -x, right: x};
}

/**
 * That the ring of the hours says what its card says.
 *
 * The hours are the one relative object of the table: wherever it is put down it stands at the
 * end of the run, and turning it back walks the run backwards. The kit takes the band and the
 * arrow from the angle an object stands at, so an object put down turned to the right and then
 * turned back a little wore a red band and an arrow up beside a time which had gone back.
 */

import {describe, expect, it} from "vitest";

import {arrowOf, bandOf, changeOf, createVoice} from "@tui-core/kit";
import {roleForMarker, wrapAngle} from "@tui-core/input";
import type {TableSnapshot, TableToken, TokenRole} from "@tui-core/input";
import {cardFor, drawnSnapshot} from "../src/cards.ts";
import type {PerfusionReadout} from "../src/cards.ts";
import {HOUR_MARKER, perfusionRoles} from "../src/roles.ts";

const english = createVoice("en", "adult");
const HOURS = 6;
const roles = perfusionRoles(HOURS, english);

const readout: PerfusionReadout = {
  inflow: 80, outflow: 42, bile: 2.4, alivePericentral: 1, alivePeriportal: 1,
  alt: 0.02, lactate: 0.6, zones: [{oxygen: 70, alive: 1}],
};

const degrees = (value: number): number => value * Math.PI / 180;

function token(marker: number, turn: number): TableToken {
  return {sessionId: marker, marker, typeId: 0, x: 0.5, y: 0.5, angle: wrapAngle(turn), turn, at: 0};
}

function snapshotOf(...tokens: TableToken[]): TableSnapshot {
  return {
    tokens: new Map(tokens.map(each => [each.sessionId, each])), pointers: new Map(),
    sensor: {width: 1920, height: 1080}, at: 0,
  };
}

/** What the ring of an object wears, worked out as the token layer of the kit works it out. */
function worn(
  snapshot: TableSnapshot, object: TableToken, origins: ReadonlyMap<number, number>,
): {arrow: string; value: string; rising: boolean} {
  const role = roleForMarker(roles, object.marker) as TokenRole;
  const drawn = drawnSnapshot(snapshot, roles, origins).tokens.get(object.sessionId) as TableToken;
  const card = cardFor(english, object, role, readout, origins);
  if (card.kind !== "dial") throw new Error("The hours are a dial.");
  const angle = drawn.angle > Math.PI ? drawn.angle - Math.PI * 2 : drawn.angle;
  const band = bandOf(role, angle * 180 / Math.PI);
  return {arrow: arrowOf(changeOf(card, band)), value: card.value, rising: band.rising};
}

describe("the ring of the hours", () => {
  // Put down a quarter turn to the right, then turned back a little: the time went back.
  it("points down when the hours went back, wherever the object was put down", () => {
    for (const put of [-150, -90, 0, 45, 90, 170]) {
      const object = token(HOUR_MARKER, degrees(put - 30));
      const origins = new Map([[object.sessionId, degrees(put)]]);
      const ring = worn(snapshotOf(object), object, origins);
      expect(ring.value, `put down at ${put} degrees`).not.toBe(`${HOURS.toFixed(1)} h`);
      expect(ring.arrow, `put down at ${put} degrees`).toBe("↓ ");
      expect(ring.rising, `put down at ${put} degrees`).toBe(false);
    }
  });

  // Turned back past half a turn, where the angle the object stands at changes its sign.
  it("keeps pointing down when the object is turned back past half a turn", () => {
    const object = token(HOUR_MARKER, degrees(-200));
    const ring = worn(snapshotOf(object), object, new Map([[object.sessionId, 0]]));
    expect(ring.value).toBe("0.0 h");
    expect(ring.arrow).toBe("↓ ");
  });

  // The hours cannot go past the end of the run, so turning the other way changes nothing.
  it("wears nothing while the card writes the end of the run", () => {
    const object = token(HOUR_MARKER, degrees(140));
    const origins = new Map([[object.sessionId, degrees(90)]]);
    const ring = worn(snapshotOf(object), object, origins);
    expect(ring.value).toBe(`${HOURS.toFixed(1)} h`);
    expect(ring.arrow).toBe("");
    const drawn = drawnSnapshot(snapshotOf(object), roles, origins).tokens.get(object.sessionId);
    expect(drawn?.angle).toBeCloseTo(0, 9);
  });

  // A setting of the machine is absolute: its angle is its value, and it is drawn as it lies.
  it("leaves the settings of the machine as they lie", () => {
    const pump = token(1, degrees(60));
    const hours = token(HOUR_MARKER, degrees(10));
    const snapshot = snapshotOf(pump, hours);
    const drawn = drawnSnapshot(snapshot, roles, new Map([[hours.sessionId, degrees(40)]]));
    expect(drawn.tokens.get(pump.sessionId)).toBe(pump);
    expect(drawnSnapshot(snapshotOf(pump), roles, new Map())).toEqual(snapshotOf(pump));
  });
});

/**
 * The cards of the glimepiride table say what they write at the reference of their role, which
 * is what the kit compares the value with before it draws an arrow beside it. A card which
 * writes its reference differently from its value would wear an arrow at the detent, and one
 * whose reference is wrong would wear none where the visitor reads a change.
 */

import {describe, expect, it} from "vitest";

import {angleForValue} from "@tui-core/input";
import type {TableToken, TokenRole} from "@tui-core/input";
import {bandOf, changeOf, createVoice, LOCALES} from "@tui-core/kit";
import {cardFor} from "../src/cards.ts";
import type {CardContext} from "../src/cards.ts";
import {glimepirideRoles} from "../src/roles.ts";

const TWO_PI = Math.PI * 2;

/** An object of this role at `degrees` from the reference of its role. */
function tokenAt(role: TokenRole, degrees: number): TableToken {
  const angle = angleForValue(role, role.reference) + degrees * Math.PI / 180;
  return {
    sessionId: 1, marker: role.markers[0] ?? 0, typeId: 0, x: 0.5, y: 0.5,
    angle: ((angle % TWO_PI) + TWO_PI) % TWO_PI, turn: angle, at: 0,
  };
}

function context(doses: number): CardContext {
  return {
    values: new Map(), origins: new Map(), doses,
    readout: {pk: {cmax: 0.6, tmax: 150, auc: 400, halflife: 1900}, now: 0.1, urine: 12},
  };
}

/** The degrees of a token on the scale of the band, which is how the token layer reads it. */
function degreesOf(token: TableToken): number {
  return (token.angle > Math.PI ? token.angle - TWO_PI : token.angle) * 180 / Math.PI;
}

describe("the cards of the glimepiride table", () => {
  it("write their reference at the detent, in every language", () => {
    for (const locale of LOCALES) {
      const voice = createVoice(locale, "adult");
      for (const role of glimepirideRoles(voice)) {
        const card = cardFor(voice, tokenAt(role, 0), role, context(Math.round(role.reference)));
        expect(card.kind, `${locale} ${role.id}`).toBe("dial");
        if (card.kind !== "dial") continue;
        expect(card.value, `${locale} ${role.id}`).toBe(card.reference);
      }
    }
  });

  // 0.4.1 read "↓ 4.0 mg" for a tablet a degree off its detent.
  it("wear no arrow on a tablet turned a hair, which still reads its dose", () => {
    const voice = createVoice("de", "adult");
    const tablet = glimepirideRoles(voice).find(role => role.id === "dose");
    expect(tablet).toBeDefined();
    if (tablet === undefined) return;
    const token = tokenAt(tablet, -1);
    const card = cardFor(voice, token, tablet, context(1));
    expect(card.value).toBe("4.0 mg");
    expect(changeOf(card, bandOf(tablet, degreesOf(token)))).toBe("none");
  });

  it("point the way the tablet was turned once its dose reads differently", () => {
    const voice = createVoice("en", "adult");
    const tablet = glimepirideRoles(voice).find(role => role.id === "dose");
    if (tablet === undefined) throw new Error("the table has no tablet");
    for (const [degrees, way] of [[-60, "down"], [60, "up"]] as const) {
      const token = tokenAt(tablet, degrees);
      const card = cardFor(voice, token, tablet, context(1));
      expect(card.value).not.toBe("4.0 mg");
      expect(changeOf(card, bandOf(tablet, degreesOf(token)))).toBe(way);
    }
  });
});

// @vitest-environment jsdom
/**
 * That the words on a segment stay on the segment.
 *
 * "14 % of the mass gone" on segment IV ran past its block and over segment I, worst in
 * English, and the same line on segment VI lost its start under the edge of the organ. The
 * lines of a block are fitted to the room the visitor sees of it.
 */

import {beforeAll, describe, expect, it} from "vitest";
import fixture from "../../../packages/lobes-sim/test/fixtures/human-cases.json" with {type: "json"};

import {createVoice} from "@tui-core/kit";
import type {Lobe, LobeState} from "@tui-pkpdsim/lobes-sim";
import {breakLines, LABEL_PAD, segmentSpan} from "../src/labels.ts";
import {createLiverScene} from "../src/scene.ts";
import type {LobeBlock} from "../src/layout.ts";

const lobes = fixture.lobes as Lobe[];

const block: LobeBlock = {token: "sg4", name: "segment IV", share: 0.14, x: 100, y: 0, width: 120, height: 200};

describe("the room of a line", () => {
  it("is the block less its margins where the organ covers the whole block", () => {
    expect(segmentSpan(block, 10, 40, () => true)).toEqual({x: 160, width: 120 - 2 * LABEL_PAD});
  });

  // The organ cuts the left of the block off below a height, as the round end of the liver
  // cuts off the corner of segment VI.
  it("leaves out what the outline cuts off, and moves to the middle of what is left", () => {
    const inside = (x: number, y: number): boolean => y < 150 || x >= 140;
    const span = segmentSpan(block, 160, 190, inside);
    expect(span.x).toBeCloseTo(180, 0);
    expect(span.width).toBeCloseTo(80 - 2 * LABEL_PAD, 0);
    // A centred line, the numeral, keeps the centre of its block.
    const centred = segmentSpan(block, 160, 190, inside, {centred: true});
    expect(centred.x).toBe(160);
    expect(centred.width).toBeCloseTo(2 * (20 - LABEL_PAD), 0);
  });

  it("breaks a line at the space which halves it best, and never inside a word", () => {
    expect(breakLines("14 % of the mass gone", 2)).toEqual(["14 % of the", "mass gone"]);
    expect(breakLines("resected", 2)).toEqual(["resected"]);
    expect(breakLines("14 % of the mass gone", 1)).toEqual(["14 % of the mass gone"]);
  });
});

/** What a line measures here: jsdom lays nothing out, so a letter is as wide as in the CSS. */
const LETTER = {"segment-label": 22, "segment-name": 7, "segment-value": 9.5, "segment-note": 7};

describe("the words on the segments of a liver which was operated on", () => {
  beforeAll(() => {
    Object.defineProperty(SVGElement.prototype, "getComputedTextLength", {
      configurable: true,
      value(this: SVGElement): number {
        const owner = this.closest("text");
        const kind = [...(owner?.classList ?? [])].find(name => name in LETTER) as keyof typeof LETTER;
        return (this.textContent ?? "").length * (LETTER[kind] ?? 7);
      },
    });
  });

  for (const locale of ["en", "de"] as const) {
    for (const viewport of [{width: 1920, height: 1080}, {width: 1920, height: 1200}, {width: 2340, height: 1080}]) {
      it(`stay inside their blocks in ${locale} on ${viewport.width} by ${viewport.height}`, () => {
        const parent = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        document.body.append(parent);
        const scene = createLiverScene(parent, lobes, createVoice(locale, "adult"));
        scene.resize(viewport);
        const states: Record<string, LobeState> = {};
        for (const lobe of lobes) states[lobe.token] = "resected";
        scene.update({states, sample: {}, baseline: {}});

        const segments = [...parent.querySelectorAll<SVGGElement>(".segment")];
        expect(segments).toHaveLength(lobes.length);
        for (const segment of segments) {
          const plate = segment.querySelector(".segment-plate") as SVGRectElement;
          const x = Number(plate.getAttribute("x"));
          const width = Number(plate.getAttribute("width"));
          const bottom = Number(plate.getAttribute("y")) + Number(plate.getAttribute("height"));
          const label = segment.querySelector(".segment-label") as SVGTextElement;
          const lines = [...segment.querySelectorAll<SVGTextElement>("text")].flatMap(text => {
            const spans = [...text.querySelectorAll<SVGTSpanElement>("tspan")];
            return spans.length > 0 ? spans : [text];
          }).filter(line => (line.textContent ?? "") !== "");
          expect(lines.length).toBeGreaterThan(0);
          for (const line of lines) {
            const kind = line.closest("text")?.getAttribute("class") ?? "";
            const squeezed = line.getAttribute("textLength");
            const drawn = squeezed === null ? line.getComputedTextLength() : Number(squeezed);
            const centre = Number(line.getAttribute("x") ?? line.closest("text")?.getAttribute("x"));
            const what = `${locale} ${segment.querySelector(".segment-label")?.textContent} ${kind} "${line.textContent}"`;
            expect(centre - drawn / 2, what).toBeGreaterThanOrEqual(x - 1e-6);
            expect(centre + drawn / 2, what).toBeLessThanOrEqual(x + width + 1e-6);
          }
          // The note may take two lines and the value moves up for it, but neither leaves the
          // foot of the block or runs into the numeral, wherever the block is tall enough to
          // show them.
          const value = segment.querySelector(".segment-value") as SVGTextElement;
          const note = segment.querySelector(".segment-note") as SVGTextElement;
          if (note.getAttribute("opacity") === "0") continue;
          const noteLines = note.querySelectorAll("tspan").length;
          expect(Number(note.getAttribute("y")) + (noteLines - 1) * 15).toBeLessThanOrEqual(bottom);
          expect(Number(value.getAttribute("y")) - 13).toBeGreaterThan(Number(label.getAttribute("y")));
        }
      });
    }
  }
});

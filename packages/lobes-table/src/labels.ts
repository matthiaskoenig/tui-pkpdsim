/**
 * The words written on a segment of the liver, held inside the segment they belong to.
 *
 * A block is as wide as its share of the liver makes it, and the organ drawn around the blocks
 * clips the ones at its edge, so the room a line has is the part of the block the visitor can
 * see at the height of that line. A line wider than that ran past its block into the next one:
 * "14 % of the mass gone" on segment IV stood over segment I, and the same line on segment VI
 * lost its start under the edge of the organ. A line which does not fit is broken at the space
 * which halves it best where it may take two, and squeezed only where even that is too wide.
 */

import {svg} from "@tui-core/kit";
import type {LobeBlock} from "./layout.ts";

/** How far a line keeps from the edge of what is seen of its block. */
export const LABEL_PAD = 10;
/** How far the scan for the edge of the organ steps, in pixels of the surface. */
const STEP = 2;

/** Whether a point of the surface is inside the organ the blocks are clipped to. */
export type Inside = (x: number, y: number) => boolean;

/** The room of one line of a segment: where it is centred, and how wide it may be. */
export interface Span {
  readonly x: number;
  readonly width: number;
}

/**
 * The room of a line between the heights `top` and `bottom`: the part of the block the visitor
 * sees at both heights, less a margin at either end. A block inside the organ gives its whole
 * width and its centre; one at the edge of the organ loses the part the outline cuts off, and
 * the line moves to the middle of what is left, so that it is not squeezed to keep a centre
 * nobody can see. A `centred` line, the numeral, keeps the centre of its block and gets twice
 * the nearer of the two edges.
 */
export function segmentSpan(
  block: LobeBlock, top: number, bottom: number, inside: Inside,
  {pad = LABEL_PAD, centred = false}: {pad?: number; centred?: boolean} = {},
): Span {
  const centre = block.x + block.width / 2;
  let left = block.x;
  let right = block.x + block.width;
  for (const y of [top, bottom]) {
    let from = block.x;
    while (from < centre && !inside(from, y)) from += STEP;
    let to = block.x + block.width;
    while (to > centre && !inside(to, y)) to -= STEP;
    left = Math.max(left, from);
    right = Math.min(right, to);
  }
  if (centred) {
    const half = Math.min(centre - left, right - centre);
    return {x: centre, width: Math.max(0, 2 * (half - pad))};
  }
  return {x: (left + right) / 2, width: Math.max(0, right - left - 2 * pad)};
}

/**
 * The lines a text is written on when it may take at most `lines`: itself, or its words broken
 * at the space which leaves the two lines as even as possible. One word stays one line.
 */
export function breakLines(text: string, lines: 1 | 2): readonly string[] {
  const words = text.trim().split(/\s+/u).filter(word => word !== "");
  if (lines === 1 || words.length < 2) return [words.join(" ")];
  let best = 1;
  let bestGap = Infinity;
  for (let at = 1; at < words.length; at += 1) {
    const gap = Math.abs(words.slice(0, at).join(" ").length - words.slice(at).join(" ").length);
    if (gap < bestGap) {
      bestGap = gap;
      best = at;
    }
  }
  return [words.slice(0, best).join(" "), words.slice(best).join(" ")];
}

function textWidth(element: SVGTextContentElement): number {
  try {
    return element.getComputedTextLength();
  } catch {
    return 0;
  }
}

/**
 * Writes `text` into `element` within `width`, on one line while it fits and on two where it
 * may take them, each line a `tspan` `lineHeight` below the one before; a line still too wide
 * is squeezed to the width. Returns the number of lines, or zero when nothing could be measured
 * yet, which says the caller should write it again later.
 */
export function fitLines(
  element: SVGTextElement, text: string, width: number, lineHeight: number, lines: 1 | 2,
): number {
  if (text.trim() === "") {
    element.replaceChildren();
    return 1;
  }
  const x = element.getAttribute("x") ?? "0";
  const write = (parts: readonly string[]): SVGTSpanElement[] => {
    element.replaceChildren();
    return parts.map((part, index) => {
      const span = svg("tspan", {x, dy: index === 0 ? 0 : lineHeight}, element);
      span.textContent = part;
      return span;
    });
  };
  let spans = write(breakLines(text, 1));
  const single = spans[0] === undefined ? 0 : textWidth(spans[0]);
  if (single <= 0) return 0;
  if (single > width && lines === 2) {
    const parts = breakLines(text, 2);
    if (parts.length === 2) spans = write(parts);
  }
  for (const span of spans) {
    if (textWidth(span) > width) {
      span.setAttribute("textLength", Math.max(0, width).toFixed(1));
      span.setAttribute("lengthAdjust", "spacingAndGlyphs");
    }
  }
  return spans.length;
}

// @vitest-environment jsdom
/**
 * That the page says which language it is in, from the first screen somebody sees.
 *
 * It used to say so only once a table was open. Before that the welcome screens were written in
 * the language of the room, or in the one the visitor had just picked, while the page still
 * claimed to be in English. A browser hyphenates a long word only in the language the page says
 * it is in, and a screen reader pronounces the words in that language, so the claim is not
 * decoration: the screens were German and read as English.
 */

import {languageOptions} from "@tui-core/kit";
import {beforeEach, describe, expect, it} from "vitest";

import {askWelcome} from "../src/welcome.ts";

describe("the first screen of the collection", () => {
  beforeEach(() => {
    document.documentElement.lang = "en";
    document.body.replaceChildren();
  });

  // The first question is asked in every language at once, under a heading in the language of
  // the room, which is the first of them. That heading is what the page is in.
  it("says it is in the language of the room, which is the language it is written in", () => {
    const container = document.createElement("div");
    document.body.append(container);
    void askWelcome(container, new URLSearchParams());
    const room = languageOptions()[0]?.id;
    expect(room).toBeDefined();
    expect(document.documentElement.lang).toBe(room);
  });

  // The second screen asks how much to say, in the language just chosen. The page follows the
  // choice, rather than staying in the language of the room until a table opens.
  it("follows the language a visitor picks, on the screen which asks the next question", () => {
    const container = document.createElement("div");
    document.body.append(container);
    void askWelcome(container, new URLSearchParams());
    const spanish = container.querySelector<HTMLElement>(".welcome-pick[data-choice='es']");
    expect(spanish).not.toBeNull();
    spanish?.dispatchEvent(new MouseEvent("click", {bubbles: true}));
    expect(document.documentElement.lang).toBe("es");
  });
});

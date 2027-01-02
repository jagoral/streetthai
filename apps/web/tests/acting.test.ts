import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { actingStyles } from "../src/features/words/moving/hobbies/acting.ts";
import { bodyActs } from "../src/features/words/moving/hobbies/body.tsx";
import { eveningWords } from "../src/features/words/moving/evening-words.tsx";
import { hobbies } from "../src/features/words/moving/hobbies.tsx";

const styles = actingStyles("wave", {
  hand: { 0: { x: 5 }, 1: [[400, { r: 30 }]], 2: [[200, { y: -8 }]] },
});

describe("the styles of a picture", () => {
  test("stand still where each step ends, outside of the movement", () => {
    const still = styles.slice(0, styles.indexOf("@media"));

    expect(still).toContain(".act-hand{transform:translate(5px,0px);opacity:1}");
    expect(still).toContain(
      '[data-step="1"] .act-hand{transform:translate(5px,0px) rotate(30deg);opacity:1}',
    );
    expect(still).toContain(
      '[data-step="2"] .act-hand{transform:translate(5px,-8px) rotate(30deg);opacity:1}',
    );
    expect(still).not.toContain("animation");
  });

  test("leave a part that only the first step moves where that step ended", () => {
    const door = actingStyles("door", { door: { 1: [[300, { x: 40 }]] } });

    expect(door).toContain('[data-step="2"] .act-door{transform:translate(40px,0px);opacity:1}');
  });

  test("begin the second step where the first one ends", () => {
    expect(styles).toContain(
      "@keyframes wave-2-hand{0%{transform:translate(5px,0px) rotate(30deg);opacity:1",
    );
  });
});

describe("a body with joints", () => {
  test("stands lower when it bends both knees, so that its feet stay on the ground", () => {
    const { "cat-way": way } = bodyActs("cat", {}, [
      [300, { nearLeg: [-40, 80], farLeg: [-40, 80] }],
      [600, { nearLeg: [0, 0], farLeg: [0, 0] }],
    ]);
    const [crouched, upright] = way?.[1] ?? [];

    expect(upright?.[1].y).toBeCloseTo(-32.3);
    expect(crouched?.[1].y).toBeCloseTo(-25.52);
  });
});

describe("the pictures of the hobbies", () => {
  test.each(Object.entries(hobbies.drawings))(
    "%s has an act for each part that it names, and a part for each act",
    (word, drawing) => {
      const html = renderToStaticMarkup(createElement("svg", null, createElement(drawing)));
      const named = new Set([...html.matchAll(/class="(act-[\w-]+)"/g)].map(([, part]) => part));
      const [, after = ""] = hobbies.styles.split(`[data-picture="${word}"]{`);
      const [own = ""] = after.split("[data-picture=");
      const acting = new Set([...own.matchAll(/\.(act-[\w-]+)\{/g)].map(([, part]) => part));

      expect([...named].filter((part) => !acting.has(part) && !part?.endsWith("-tail"))).toEqual(
        [],
      );
      expect([...acting].filter((part) => !named.has(part))).toEqual([]);
    },
  );
});

test("only the tired dog has heavy eyes, because half-shut ones look bored", () => {
  const drawings = Object.entries({ ...hobbies.drawings, ...eveningWords.drawings });
  const withLids = drawings.filter(([, drawing]) =>
    renderToStaticMarkup(createElement(drawing)).includes(`class="act-lids"`),
  );

  expect(withLids.map(([word]) => word)).toEqual(["word-tired"]);
});

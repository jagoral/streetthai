import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { politeWords, type SpokenLine } from "@streetthai/content";
import { useRef } from "react";
import { viewOf, type RideStage } from "../src/ride/ride-view.ts";
import { StageWords } from "../src/stage/stage-words.tsx";
import { mountScreen, phraseCard, useRidePage } from "./ball-ride-harness.tsx";

useRidePage();

test("on a stage that scrolls, a hidden row comes into view and the page stays", async () => {
  await page.viewport(1280, 800);
  const line = phraseCard("order-holy-basil").lines.male;
  let stage: RideStage | undefined;
  mountScreen(function Stage() {
    const phrase = useRef<HTMLDivElement>(null);
    const ball = useRef<HTMLSpanElement>(null);
    const home = useRef<HTMLButtonElement>(null);
    stage = { phrase: () => phrase.current, ball: () => ball.current, home: () => null };
    return (
      <div data-ride-scroller="" className="flex h-20 w-150 flex-col overflow-y-auto">
        <StageWords
          syllables={line.syllables}
          thai={line.thai}
          largest={72}
          largestInTwoRows={46}
          ride={{ phase: "riding", ballIsOut: true, phrase, ball, home, endNow: () => {} }}
        />
      </div>
    );
  });
  await expect.poll(() => document.querySelectorAll('[data-slot="stage-row"]').length).toBe(2);

  const view = stage && viewOf(stage);
  view?.showRow(line.syllables.length - 1, false);
  expect(scroller()?.scrollTop).toBeGreaterThan(0);
  view?.showRow(0, false);
  expect(scroller()?.scrollTop).toBeLessThan(10);
  expect(window.scrollY).toBe(0);
});

test("a stage without room for the line keeps a readable size and asks for the height it needs", async () => {
  await page.viewport(1280, 800);
  const line: SpokenLine = { syllables: [politeWords.male.syllable] };
  mountScreen(() => (
    <div className="flex h-10 w-150 flex-col overflow-y-auto">
      <StageWords
        syllables={line.syllables}
        thai={politeWords.male.thai}
        largest={72}
        largestInTwoRows={46}
      />
    </div>
  ));
  await expect.poll(() => words()?.clientHeight).toBeGreaterThan(60);
  const row = document.querySelector('[data-slot="stage-row"]');
  expect(row && getComputedStyle(row).fontSize).toBe("28px");
});

function scroller(): Element | null {
  return document.querySelector("[data-ride-scroller]");
}

function words(): Element | null {
  return document.querySelector('[data-slot="stage-words"]');
}

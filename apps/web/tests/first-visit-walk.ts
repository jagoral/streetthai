import type { Voice } from "@streetthai/content";
import { expect } from "vitest";
import {
  linesOfTurn,
  orderOf,
  type Soup,
  type TaughtLine,
  type VisitStep,
} from "../src/features/first-visit/visit-run.ts";
import type { OpenVisit } from "./first-visit-harness.tsx";
import { iSaidIt } from "../src/features/daily-talk/said-button.tsx";
import { nameOf } from "./talk-in-hand.ts";

export interface Walker {
  readonly soup: Soup;
  readonly voice: Voice;
}

/** What somebody does on this screen who says every line and taps every right answer. */
export async function rightAnswers(
  visit: OpenVisit,
  { soup, voice }: Walker,
  onScreen: (name: string) => Promise<void> = async () => {},
): Promise<void> {
  const step = visit.visit?.step;
  switch (step) {
    case "her-order":
      return visit.press(orderButton("her", soup));
    case "his-order":
      return visit.press(orderButton("him", soup));
    case "buy-soup":
      return visit.press(soup === "spicy" ? soupButtons.answerSpicy : soupButtons.answerMild);
    case "she-asks":
    case "stairs-by-ear":
      return visit.press(soup === "spicy" ? /^pèt/ : /^mâi/);
    case "polite-word":
      return visit.press(voice === "female" ? /women/i : /\bmen/i);
    case "find-not-yet":
      return visit.press(/^yang/);
    case "say-hello":
    case "say-not-yet":
    case "say-and-you":
      await say(visit);
      await visit.settle();
      await onScreen("said");
      return visit.press("Go on");
    case "falls-or-rises":
      return visit.press(/goes up/);
    case "has-she-eaten":
      return visit.press(/^Yes/);
    case "banana":
      if (!visit.words().includes("kɔ̀ɔp")) await visit.press("Show them in writing");
      return take(visit, "kɔ̀ɔp");
    case "her-word":
      return visit.press("Your banana");
    case "hello":
    case "answer-her":
    case "say-thanks":
    case "thanks-from-memory":
    case "stairs":
    case "whole-answer":
    case "was-it-good":
      return say(visit);
    default:
      return visit.press(wideButtons);
  }
}

/** "This one" beside the line with this word. */
export async function take(visit: OpenVisit, word: string): Promise<void> {
  const group = [...visit.container.querySelectorAll('[role="group"]')].find((one) =>
    one.textContent.includes(word),
  );
  const button = visit
    .buttons()
    .find((one) => nameOf(one) === "This one" && group?.contains(one) === true);
  expect(button).toBeDefined();
  button?.click();
  await visit.settle();
}

/** Speaks, or does what the page asks of somebody who cannot talk here. */
async function say(visit: OpenVisit): Promise<void> {
  await visit.until(
    () =>
      visit.button(iSaidIt) !== undefined ||
      visit.button("Done") !== undefined ||
      answers(visit).length > 0,
  );
  if (visit.button(iSaidIt) !== undefined) return visit.speak();
  if (visit.button("Done") !== undefined) return visit.press("Done");
  for (const word of lineWordsOf(visit)) {
    answers(visit)
      .find((one) => nameOf(one).startsWith(word))
      ?.click();
    await visit.settle();
  }
}

function answers(visit: OpenVisit): readonly HTMLButtonElement[] {
  return visit.buttons().filter((one) => one.closest('[data-slot="answer-cards"]') !== null);
}

/** How the lines of this screen begin. */
function lineWordsOf({ visit }: OpenVisit): readonly string[] {
  if (visit === undefined) return [];
  const lines = linesOfTurn(visit);
  const all =
    lines.length > 0
      ? lines
      : [visit.soup === "spicy" ? ("is-this-one-spicy#1" as const) : ("not-spicy" as const)];
  return all.map((line) => firstWords[line] ?? line);
}

const firstWords: Partial<Record<TaughtLine, string>> = {
  hello: "sà-wàt",
  "there-yet#1": "yang",
  "and-you": "kun",
  "thank-you": "kɔ̀ɔp",
  "is-this-one-spicy#1": "pèt",
  "not-spicy": "mâi",
  delicious: "à-rɔ̀i",
};

const wideButtons =
  /^(Go on|Listen to them|Hear what she asks you|Meet somebody to talk to|Get the |Talk to Ploy|Eat your banana|Go inside)/;
/** The two bowls of the first screen, and the two cards that answer with a soup. */
export const soupButtons = {
  spicy: "Spicy soup",
  mild: "Soup that is not spicy",
  answerSpicy: /^Spicy/,
  answerMild: /^Not spicy/,
} as const;

/** Goes on until this screen stands there. */
export async function walkUntil(
  visit: OpenVisit,
  walker: Walker,
  step: VisitStep | "the end",
  onScreen: () => void = () => {},
): Promise<readonly VisitStep[]> {
  const steps: VisitStep[] = [];
  for (;;) {
    await visit.settle();
    const now = visit.visit?.step;
    if (now === step || (now === "done" && visit.hasLeft) || now === undefined) return steps;
    if (steps.length > mostScreens) throw new Error(`The visit stays at ${now}`);
    steps.push(now);
    onScreen();
    await rightAnswers(visit, walker);
  }
}

export function walkToEnd(
  visit: OpenVisit,
  walker: Walker,
  onScreen?: () => void,
): Promise<readonly VisitStep[]> {
  return walkUntil(visit, walker, "the end", onScreen);
}

const mostScreens = 40;

function orderButton(who: "her" | "him", soup: Soup): RegExp {
  return orderOf(who, soup) === "spicy" ? soupButtons.answerSpicy : soupButtons.answerMild;
}

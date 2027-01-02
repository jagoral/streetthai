import type { Voice } from "@streetthai/content";
import { expect } from "vitest";
import { orderOf, type Soup } from "../src/features/first-visit/visit-run.ts";
import type { OpenVisit } from "./first-visit-harness.tsx";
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
      return visit.press(soupNames[orderOf("her", soup)]);
    case "his-order":
      return visit.press(soupNames[orderOf("him", soup)]);
    case "buy-soup":
      return visit.press(soupNames[soup]);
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
      await visit.speak();
      await visit.settle();
      await onScreen("said");
      return visit.press("Go on");
    case "falls-or-rises":
      return visit.press(/goes up/);
    case "has-she-eaten":
      return visit.press(/^Yes/);
    case "banana":
      await visit.press("Show them in writing");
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
      return visit.speak();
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

const wideButtons =
  /^(Go on|Listen to them|Hear what she asks you|Meet somebody to talk to|Get the |Talk to Ploy|Eat your banana|Go inside)/;
const soupNames: Readonly<Record<Soup, RegExp>> = { spicy: /^spicy/i, mild: /not spicy/i };

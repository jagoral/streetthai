import { lineWidth } from "@streetthai/ui";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage, type MountedApp } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary, withPass } from "./places-device.ts";
import { expectTextInside, framesPassed } from "./screen-checks.ts";
import { forceText, resetText } from "./zoom-text.ts";

useAppPage("one-page-longest-test", [320, 568]);

const loaded = await Promise.all(wholeLibrary.phrases.map(({ id }) => wholeLibrary.getPhrase(id)));
const cards = loaded.filter((card) => card !== undefined);
const dishes = await wholeLibrary.listDishes();

/** The phrases that need the most room, each for another reason. */
const longest = [
  ...new Set(
    [
      (card: Card) => card.meaning.length,
      (card: Card) => card.tip.length,
      (card: Card) => Math.max(...card.meaning.split(" ").map((word) => word.length)),
      (card: Card) => lineWidth(card.lines.male.syllables),
      (card: Card) => Math.max(...card.replyVariants.map(({ meaning }) => meaning.length)),
      (card: Card) =>
        Math.max(...card.replyVariants.map(({ lines }) => lineWidth(lines.male.syllables))),
      (card: Card) => card.goodToKnow?.title.length ?? 0,
    ].flatMap(
      (roomOf) => cards.toSorted((one, other) => roomOf(other) - roomOf(one)).at(0)?.id ?? [],
    ),
  ),
];

const sizes = [
  [320, 568, 1],
  [320, 568, 2],
  [390, 844, 2],
] as const;

test.each(sizes)(
  "at %i x %i with text at %f the longest phrases, every dish and every Topic stay inside the page",
  async (width, height, scale) => {
    await page.viewport(width, height);
    forceText(scale);
    onTestFinished(resetText);
    const app = await mountPlaces(where.phrases, withPass);
    for (const id of longest) {
      await open(app, where.phrase.replace("$id", id), "one-phrase");
      const phrase = document.querySelector(
        '[data-slot="phrase-swipe"] > :not(.left-full, .right-full)',
      );
      expect(phrase?.textContent).toContain(cards.find((card) => card.id === id)?.meaning);
      if (phrase !== null) expectTextInside(phrase);
    }
    for (const { slug } of dishes) {
      await open(app, where.dish.replace("$slug", slug), "one-dish");
      expectTextInside(document.body);
    }
    for (const { id } of wholeLibrary.topics) {
      await open(app, where.topic.replace("$id", id), "one-topic");
      expectTextInside(document.body);
    }
  },
  20_000,
);

async function open({ router, address }: MountedApp, href: string, slot: string): Promise<void> {
  await router.navigate({ href });
  await expect.poll(address).toBe(href);
  await expect.poll(() => document.querySelector("main")?.dataset["slot"]).toBe(slot);
  await framesPassed();
}

type Card = (typeof cards)[number];

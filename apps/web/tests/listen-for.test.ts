import { expect, test } from "vitest";
import { listenFor } from "../src/features/food/listen-for.ts";
import { shortOrdersOf } from "./short-orders.ts";
import { todaysCatalog } from "./dish-content.ts";

test("what to listen for is a syllable of the sentence with that tone, and never the polite word", async () => {
  const { dishes } = await todaysCatalog.loadLists();
  let hints = 0;
  for (const { slug } of dishes) {
    const orders = shortOrdersOf(slug)?.orders ?? [];
    const changes = await todaysCatalog.getOrderChanges(slug);
    for (const { lines } of [...orders, ...changes])
      for (const sentence of Object.values(lines)) {
        const hint = listenFor(sentence);
        if (hint === undefined) continue;
        hints += 1;
        const said = sentence.syllables.slice(0, -1);
        expect(
          said.some(
            ({ soundSpelling, tone }) =>
              soundSpelling === hint.sound && hint.tone.startsWith(`a ${tone} tone.`),
          ),
          `${slug}: ${hint.sound}`,
        ).toBe(true);
      }
  }
  expect(hints).toBeGreaterThan(50);
});

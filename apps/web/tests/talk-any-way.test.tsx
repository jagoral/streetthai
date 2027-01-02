import { assert, asyncProperty, constantFrom, integer, record, subarray } from "fast-check";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { linesOfFirstWeeks, OpenTalk } from "./talk-page-harness.tsx";
import { useTalkPage } from "./talk-harness.tsx";
import { walkToTheEnd, wordsOfScreen, type ScreenSeen } from "./talk-walker.ts";

useTalkPage();
beforeEach(() => page.viewport(390, 844));

const anyVisit = record({
  evening: integer({ min: 1, max: 19 }),
  daysAway: constantFrom(1, 1, 1, 2, 9, 30),
  minutes: constantFrom(1 as const, 3 as const, 6 as const),
  knows: subarray([...linesOfFirstWeeks]),
  seed: integer({ min: 1, max: 1_000_000 }),
});

function chances(seed: number): () => number {
  let now = seed;
  return () => {
    now = (now * 16_807) % 2_147_483_647;
    return now / 2_147_483_647;
  };
}

/** They stand behind other answers, so somebody who tries the first new one seldom gets to them. */
const rareTaps = ["Help", "Just nod", "I can't talk here", "Something else", "Say it once more"];

test("rule 21: whatever somebody taps, no screen is a dead end, silent or without words", async () => {
  const kinds = new Set<string>();
  const taps = new Set<string>();
  await assert(
    asyncProperty(anyVisit, async ({ evening, daysAway, minutes, knows, seed }) => {
      const random = chances(seed);
      const talk = new OpenTalk({ evening, daysAway, knows, random });
      await talk.start(minutes);
      const seen: readonly ScreenSeen[] = await walkToTheEnd(talk, (names) => {
        const isNew = (name: string) => !taps.has(name);
        const rare = names.findIndex((name) => rareTaps.includes(name) && isNew(name));
        const isCurious = random() < 0.45;
        const unknown = names.findIndex(isNew);
        const any = unknown >= 0 ? unknown : Math.floor(random() * names.length);
        const way = rare >= 0 ? rare : isCurious ? any : 0;
        taps.add(names[way] ?? "");
        return way;
      });
      for (const { kind } of seen) kinds.add(kind);
      expect(wordsOfScreen(talk)).toContain("Done for now.");
      expect(talk.talk.store.read().owed).toEqual([]);
      talk.close();
    }),
    { seed: 2014, numRuns: 12, endOnFailure: true },
  );
  expect(kinds).toEqual(
    new Set(["story", "grow", "say-after", "speak", "line", "choice", "your-day"]),
  );
  for (const tap of rareTaps) expect(taps).toContain(tap);
}, 30_000);

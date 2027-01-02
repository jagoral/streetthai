import { beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { OpenTalk, type TalkPageSetup } from "./talk-page-harness.tsx";
import { useTalkPage } from "./talk-harness.tsx";
import { walkToTheEnd, type ScreenSeen } from "./talk-walker.ts";

useTalkPage();
beforeEach(() => page.viewport(390, 844));

const lengths = [1, 3, 6] as const;
const wordsOf = (seen: readonly ScreenSeen[]) => seen.map(({ words }) => words).join(" ");

interface Walked {
  name: string;
  setup: TalkPageSetup & { evening: number };
  says?: RegExp;
}

const evenings = Array.from({ length: 16 }, (_, at) => at + 2);

describe.each<Walked>([
  ...evenings.map((evening) => ({ name: `Evening ${evening}`, setup: { evening } })),
  {
    name: "nine days away",
    setup: { evening: 7, daysAway: 9 },
    says: /The street has decided where you were/,
  },
  {
    name: "three weeks away",
    setup: { evening: 9, daysAway: 21 },
    says: /That is you\. She pushes/,
  },
])("$name", ({ setup, says }) => {
  test.each(lengths)("runs from “Start” to “Done for now” in %i minutes", async (minutes) => {
    const talk = new OpenTalk(setup);
    await talk.start(minutes);
    const seen = await walkToTheEnd(talk);
    expect(wordsOf(seen)).toMatch(says ?? /./);
    expect(talk.words()).toContain("Done for now.");
    expect(talk.talk.talksDone.nextEvening()).toBe(setup.evening + 1);
    expect(talk.talk.store.read().owed).toEqual([]);
  });
});

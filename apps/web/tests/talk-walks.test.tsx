import { beforeEach, describe, expect, test } from "vitest";
import { page } from "vitest/browser";
import { OpenTalk, type TalkPageSetup } from "./talk-page-harness.tsx";
import { useTalkPage } from "./talk-harness.tsx";
import { walkToTheEnd, type ScreenSeen } from "./talk-walker.ts";

useTalkPage();
beforeEach(() => page.viewport(390, 844));

const lengths = [1, 3, 6] as const;
const wordsOf = (seen: readonly ScreenSeen[]) => seen.map(({ words }) => words).join(" ");

describe.each<{ name: string; setup: TalkPageSetup; says: RegExp }>([
  { name: "Evening 2", setup: { evening: 2 }, says: /She is your landlady/ },
  { name: "Evening 4", setup: { evening: 4 }, says: /three bags hang outside your door/ },
  { name: "Evening 5", setup: { evening: 5 }, says: /first class/ },
  { name: "Evening 8", setup: { evening: 8 }, says: /Ploy/ },
  { name: "Evening 17", setup: { evening: 17 }, says: /on the phone in the dark/ },
  {
    name: "nine days away",
    setup: { evening: 7, daysAway: 9 },
    says: /The street has decided where you were/,
  },
  { name: "three weeks away", setup: { evening: 9, daysAway: 21 }, says: /Lung Chai/ },
])("$name", ({ setup, says }) => {
  test.each(lengths)("runs from “Start” to “Done for now” in %i minutes", async (minutes) => {
    const talk = new OpenTalk(setup);
    await talk.start(minutes);
    const seen = await walkToTheEnd(talk);
    expect(wordsOf(seen)).toMatch(says);
    expect(talk.words()).toContain("Done for now.");
    expect(talk.talk.talksDone.nextEvening()).toBe((setup.evening ?? 1) + 1);
    expect(talk.talk.store.read().owed).toEqual([]);
  });
});

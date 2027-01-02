import type { Minutes } from "@streetthai/talk";
import { beforeEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { OpenTalk, type TalkPageSetup } from "./talk-page-harness.tsx";
import { useTalkPage } from "./talk-harness.tsx";
import { walkToTheEnd, type ScreenSeen } from "./talk-walker.ts";

useTalkPage();
beforeEach(() => page.viewport(390, 844));

const everyLength = [1, 3, 6] as const;
const wordsOf = (seen: readonly ScreenSeen[]) => seen.map(({ words }) => words).join(" ");

interface Visit extends TalkPageSetup {
  evening: number;
}

async function walkWhole(visit: Visit, minutes: Minutes): Promise<readonly ScreenSeen[]> {
  const talk = new OpenTalk(visit);
  await talk.start(minutes);
  const seen = await walkToTheEnd(talk);
  expect(talk.words()).toContain("Done for now.");
  expect(talk.talk.talksDone.nextEvening()).toBe(visit.evening + 1);
  expect(talk.talk.store.read().owed).toEqual([]);
  return seen;
}

test.each(
  [2, 4, 5, 8, 17].flatMap((evening) => everyLength.map((minutes) => [evening, minutes] as const)),
)(
  "Evening %i runs from “Start” to “Done for now” in %i minutes, and rule 16: nothing says that somebody is wrong before the Learner had their turn",
  async (evening, minutes) => {
    const seen = await walkWhole({ evening }, minutes);
    const turns = seen.filter(({ kind }) => kind === "speak");
    expect(turns.length).toBeGreaterThan(minutes === 1 ? 0 : 1);
    expect(wordsOf(turns)).not.toMatch(/\b(wrong|right|not true|mistake)\b/i);
  },
);

test.each([3, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26])(
  "Evening %i runs from “Start” to “Done for now” in its longest talk",
  async (evening) => {
    const seen = await walkWhole({ evening }, 6);
    expect(seen.length).toBeGreaterThan(6);
  },
);

test.each(everyLength)(
  "after nine days away a talk of %i minutes runs to its end",
  async (minutes) => {
    const seen = await walkWhole({ evening: 7, daysAway: 9 }, minutes);
    expect(wordsOf(seen)).toMatch(/The street has decided where you were/);
  },
);

test.each(everyLength)(
  "after three weeks away a talk of %i minutes runs to its end",
  async (minutes) => {
    const seen = await walkWhole({ evening: 9, daysAway: 21 }, minutes);
    expect(wordsOf(seen)).toMatch(/That is you\. She pushes/);
  },
);

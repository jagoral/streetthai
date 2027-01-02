import { describe, expect, test } from "vitest";
import {
  afterEvent,
  startAfterOldApp,
  startVisit,
  taughtLines,
  type FirstVisit,
} from "../src/features/first-visit/visit-run.ts";
import type { BroughtAlong, FirstNow } from "../src/features/today/first-today.ts";
import { troubleOn } from "../src/features/today/today-look.ts";
import { todayShown, type TodayNow, type TodayShown } from "../src/features/today/today-state.ts";

const day = "2027-01-02";
const nothing: BroughtAlong = { hasLearned: false, learned: 0, saved: 0, newForPloy: 4 };
const much: BroughtAlong = { hasLearned: true, learned: 38, saved: 6, newForPloy: 2 };

function shown(first: Partial<FirstNow>, now: Partial<TodayNow> = {}): TodayShown {
  return todayShown({
    today: { state: "ready", place: "door" },
    moment: undefined,
    nextEvening: 1,
    length: 3,
    signal: "there",
    day,
    entries: [],
    voice: "female",
    meaningOf: () => undefined,
    first: {
      visit: undefined,
      brought: nothing,
      neverSpeaks: false,
      isSignedIn: false,
      onThisDevice: "on this phone",
      ...first,
    },
    ...now,
  });
}

const lead = (brought: Partial<BroughtAlong>) => shown({ brought: { ...much, ...brought } }).lead;

const title = (now: TodayShown) => now.firstDone?.title;

const left = (visit: Partial<FirstVisit>) =>
  shown({ visit: { ...startVisit("spicy", day), ...visit } });

const over = (visit: Partial<FirstVisit>, first: Partial<FirstNow> = {}) =>
  shown(
    { visit: { ...startVisit("spicy", day), step: "done", ...visit }, ...first },
    { nextEvening: 2, today: { state: "done", place: "door" } },
  );

describe("before the first visit", () => {
  test("somebody new has one button, which leads to the two soups", () => {
    const now = shown({});
    expect(now).toMatchObject({ is: "new", large: { words: "Start", goesTo: "first visit" } });
    expect(now.small).toEqual([]);
  });

  test("rule 16: somebody with 38 phrases and 6 saved ones reads these two numbers", () => {
    expect(shown({ brought: much })).toMatchObject({
      is: "from-old-app",
      lead: "New: you learn by talking. Your 38 phrases and your 6 saved ones came along.",
      question: "Your new colleague has a question.",
      note: "Two of the four lines are new.",
      large: { words: "Talk to Ploy", goesTo: "first visit" },
    });
  });

  test("a number that is 0 is left out, and how much is new is said as it is", () => {
    expect(lead({ saved: 0 })).toBe("New: you learn by talking. Your 38 phrases came along.");
    expect(lead({ learned: 1, saved: 1 })).toBe(
      "New: you learn by talking. Your 1 phrase and your 1 saved one came along.",
    );
    expect(lead({ learned: 0, saved: 0 })).toBe("New: you learn by talking.");
    const notes = [0, 1, 3, 4].map(
      (newForPloy) => shown({ brought: { ...much, newForPloy } }).note,
    );
    expect(notes).toEqual([
      "No line in it is new.",
      "One of the four lines is new.",
      "Three of the four lines are new.",
      "You need three small lines.",
    ]);
  });
});

describe("rule 14: in the middle of it", () => {
  test("Today says how many lines are ready, and Go on leads there", () => {
    const now = left({ step: "falls-or-rises", linesReady: ["hello", "there-yet#1"] });
    expect(now).toMatchObject({
      is: "first-visit-left",
      question: "Ploy is still at lunch.",
      note: "You have two of your three lines. One is left.",
      large: { words: "Go on", goesTo: "first visit" },
    });
    expect(left({ step: "before-talk" }).note).toBeUndefined();
    expect(
      left({ step: "answer-her", linesReady: ["hello", "there-yet#1", "and-you"] }),
    ).toMatchObject({ question: "Ploy is back in a minute.", note: "You have your three lines." });
  });

  test("rule 19: days later it says what comes first, and no number of days", () => {
    const later = left({
      day: "2026-12-29",
      step: "falls-or-rises",
      linesReady: ["hello", "there-yet#1"],
    });
    expect(later).toMatchObject({
      question: "Ploy is back in a minute.",
      note: "You have two of your three lines. You hear them once, and then you get the third.",
    });
    expect(JSON.stringify(later)).not.toMatch(/day/);
  });

  test("between the soups and on the stairs nobody speaks of lines", () => {
    expect(left({ step: "his-order" }).note).toBeUndefined();
    expect(left({ step: "her-word" })).toMatchObject({ onWall: true });
  });

  test("a visit that is over while its evening is still open goes on, and never starts anew", () => {
    const now = left({ step: "done", linesReady: ["hello", "there-yet#1", "and-you"] });
    expect(now).toMatchObject({
      is: "first-visit-left",
      large: { words: "Go on", goesTo: "first visit" },
    });
  });
});

describe("after it, until the day changes", () => {
  test("rule 10: the title says what somebody did, and never more", () => {
    expect(title(over({ said: taughtLines }))).toBe("You said these today:");
    expect(title(over({ said: ["hello"] }))).toBe(
      "You practised these today. Next time, say them aloud:",
    );
    expect(title(over({}, { neverSpeaks: true }))).toBe("You practised these today:");
  });

  test("six lines, one question, and the next evening behind the button", () => {
    const now = over({ said: taughtLines });
    expect(now.firstDone?.lines).toHaveLength(6);
    expect(now).toMatchObject({
      is: "first-visit-done",
      question: "Done for now.",
      firstDone: { next: "Who told this woman about your banana?", hasUnderstood: true },
      large: { words: "One more talk now", how: "evening" },
      between: "Saved on this phone.",
    });
    expect(now.large.goesTo).toBeUndefined();
  });

  test("rule 22: somebody from the old app finds only what was new, and where the rest is", () => {
    const visit = startAfterOldApp((line) => line === "thank-you", day);
    const now = over({ ...visit, step: "done" }, { brought: much });
    expect(now.firstDone).toMatchObject({ title: "New today:", hasMore: true });
    expect(now.firstDone?.lines).not.toContain("thank-you");
    expect(now.between).toBe(
      "Saved on this phone. Your 38 phrases and your 6 saved ones are in Phrases.",
    );
    expect(over({}, { isSignedIn: true }).between).toBe("Saved in your account.");
  });

  test("rule 20: nothing there asks anybody to come back", () => {
    const words = JSON.stringify([over({}), over({ from: "old-app" }, { brought: much })]);
    expect(words).not.toMatch(/remind|notif|share|send|e-?mail|https?:/i);
  });

  test("on the next day, and after Evening 2, Today is as on every evening", () => {
    const visit = { ...startVisit("spicy", "2027-01-01"), step: "done" } as const;
    expect(shown({ visit }, { nextEvening: 2 }).is).toBe("before");
    const today = { ...visit, day };
    expect(shown({ visit: today }, { nextEvening: 3 }).is).toBe("before");
  });
});

test("no state of the first visit shows the trouble of the gecko, also not the one on his wall", () => {
  const states = [
    shown({}),
    shown({ brought: much }),
    left({ step: "falls-or-rises" }),
    left({ step: "her-word" }),
    over({}),
  ];
  expect(states.map(({ is }) => is)).toEqual([
    "new",
    "from-old-app",
    "first-visit-left",
    "first-visit-left",
    "first-visit-done",
  ]);
  expect(states.map((now) => troubleOn(now, 5))).toEqual(states.map(() => undefined));
  expect(troubleOn(shown({}, { first: undefined }), 5)).toBe("moth-in-bag");
});

test("a tap on “Go on” after the last screen changes nothing", () => {
  const visit = { ...startVisit("mild", day), step: "done" } as const;
  const now = { day, voice: "female", isHeard: true } as const;
  expect(afterEvent(visit, { type: "go" }, now)).toEqual({ visit, facts: [] });
});

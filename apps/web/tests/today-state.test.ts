import { linesIn, talkToday, type TalkToday } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import { describe, expect, test } from "vitest";
import type { CheckedLine } from "../src/features/daily-talk/line-memory.ts";
import { createDiary } from "../src/features/days/diary.ts";
import { talkWorld } from "../src/features/talk-page/talk-world.ts";
import { createTalkLength, talkLengthKey } from "../src/features/today/talk-length.ts";
import { usesOfLines } from "../src/features/today/line-uses.ts";
import { todayShown, type TodayNow, type TodayShown } from "../src/features/today/today-state.ts";
import { dayTold, talkHeld } from "./diary-samples.ts";
import { mapStorage } from "./map-storage.ts";
import { daysBefore, TalkPhone } from "./talk-phone.ts";

const day = "2027-01-02";

const mango = {
  last: "Golf brought you mango, and you told him:",
  said: "like-it-a-lot",
  question: "What did the street make of it?",
  recap: "Golf brought you a mango, and you told him that you like it a lot.",
} as const;

const ready: TalkToday = { state: "ready", place: "door", open: mango };

const ploy = { id: "ploy", name: "Ploy", from: "from work", pronoun: "her" } as const;

const lunch = { id: "lunch-with-ploy", title: "Lunch with Ploy", has: 5, of: 5 } as const;

function shown(today: Partial<TalkToday> = {}, now: Partial<TodayNow> = {}): TodayShown {
  return todayShown({
    today: { ...ready, ...today },
    moment: undefined,
    nextEvening: 8,
    length: 3,
    signal: "there",
    day,
    entries: [],
    voice: "female",
    meaningOf: ({ line }) => (line === "like-it-a-lot" ? "I like it a lot." : "What did you have?"),
    ...now,
  });
}

function buttonsOf({ large, small }: TodayShown): readonly string[] {
  return [large, ...small].map(({ words }) => words);
}

const usualButtons = ["Start, 3 minutes", "1 minute", "6 minutes"];
const openWords = {
  lead: "Golf brought you mango, and you told him:",
  said: "I like it a lot.",
  question: "What did the street make of it?",
};

const noteOn = (nextEvening: number) => shown({}, { nextEvening }).note;

describe("every state of Today", () => {
  test("before the talk: what happened, what was said, and the question", () => {
    const now = shown();
    expect(now).toMatchObject({ is: "before", onWall: false, ...openWords });
    expect(buttonsOf(now)).toEqual(usualButtons);
    expect(now.note).toBeUndefined();
  });

  test("on evenings 2 to 5 a line says what is coming", () => {
    expect([2, 5].map(noteOn)).toEqual([
      "You will hear it. Then somebody asks about your day, and you answer in Thai.",
      "You will hear it. Then somebody asks about your day, and you answer in Thai.",
    ]);
    expect([1, 6].map(noteOn)).toEqual([undefined, undefined]);
  });

  test("another length: the last one is the large button, and the others keep their order", () => {
    expect(buttonsOf(shown({}, { length: 1 }))).toEqual([
      "Start, 1 minute",
      "3 minutes",
      "6 minutes",
    ]);
    expect(buttonsOf(shown({}, { length: 6 }))).toEqual([
      "Start, 6 minutes",
      "1 minute",
      "3 minutes",
    ]);
  });

  test("a big talk comes near", () => {
    const bigTalk = { ...lunch, comes: "later", soon: "you can have lunch with Ploy" } as const;
    expect(shown({ bigTalk: { ...bigTalk, missing: ["delicious"] } })).toMatchObject({
      is: "big-talk-soon",
      ...openWords,
      note: "One more new line, and you can have lunch with Ploy, all from memory.",
    });
    expect(shown({ bigTalk: { ...bigTalk, missing: ["delicious", "hello"] } }).note).toMatch(
      /^Two more new lines, and/,
    );
  });

  test("a big talk is ready: its evening says so itself, and later it has a page of its own", () => {
    const tonight = { ...lunch, missing: [], comes: "tonight" } as const;
    expect(shown({ bigTalk: tonight })).toMatchObject({ is: "big-talk-ready", ...openWords });
    const waiting = shown({ bigTalk: { ...lunch, missing: [], comes: "waiting" } });
    expect(waiting).toMatchObject({
      is: "big-talk-ready",
      lead: "You have every line for this talk now.",
      question: "Lunch with Ploy.",
      note: "From memory. Help is there if you get stuck.",
      large: { words: "Start, 6 minutes", how: "one more" },
      between: "Or go on with the story:",
    });
    expect(waiting.small).toMatchObject([
      { words: "1 minute", how: "evening" },
      { words: "3 minutes", how: "evening" },
    ]);
  });

  test("left in the middle: where one was, what was asked, and the way on", () => {
    const left = { left: { minutes: 2, to: ploy }, state: "left" } as const;
    const voice = { is: "voice", who: ploy, clip: { line: "what", voice: "female" } } as const;
    const turn = {
      kind: "speak",
      at: 3,
      beat: "your-day",
      place: "desk",
      told: [{ ...voice, showsMeaning: true, isAgain: false }],
      step: { at: 2, of: 9 },
      said: { at: 3, needs: "ms" },
      cannotTalk: { at: 3, does: "cannot-talk" },
      isSilent: false,
      isSecondTry: false,
      explainsButton: false,
      asks: "What do you tell her?",
      line: "like-it-a-lot",
      showsMeaning: false,
      helped: "none",
    } as const;
    const now = shown(left, { moment: turn });
    expect(now).toMatchObject({
      is: "left",
      lead: "You were at Ploy’s desk. Ploy asked you:",
      said: "“What did you have?”",
      question: "What do you tell her?",
    });
    expect(buttonsOf(now)).toEqual(["Go on, 2 minutes", "Begin again"]);
    const hidden = { ...turn, told: [{ ...voice, showsMeaning: false, isAgain: false }] };
    const quiet = shown(left, { moment: hidden });
    expect(quiet.said, "the English that they are to find out").toBeUndefined();
    expect(quiet.lead).toBe("You were at Ploy’s desk.");
  });

  test("one more talk was left: it goes on, also after the evening is done", () => {
    const now = shown({ state: "done", oneMoreLeft: { minutes: 1 } });
    expect(now.large).toMatchObject({ words: "Go on, 1 minute", how: "one more", goesOn: true });
    expect(now.small).toEqual([]);
  });

  test("done: the gecko, the next question, and the picture of the day", () => {
    const gecko = "I have enemies. One is a slipper.";
    const now = shown(
      { state: "done" },
      {
        moment: { kind: "done", at: 9, beat: "stays-open", place: "door", told: [], gecko, step },
        entries: [
          { ...dayTold(day), id: "b", toldAt: 2 },
          { ...dayTold(day), id: "a", toldAt: 1 },
          { ...dayTold(daysBefore(day, 1)), id: "c", toldAt: 0 },
        ],
      },
    );
    expect(now).toMatchObject({
      is: "done",
      onWall: true,
      gecko,
      lead: "Done for now. Next time:",
      question: mango.question,
      told: { id: "b" },
    });
    expect(buttonsOf(now)).toEqual(["One more talk now"]);
    expect(now.large.how).toBe("one more");
  });

  test("done after a whole talk: the talk is the headline, and there is no errand", () => {
    const errand = { line: "how-much", words: "If you buy something tomorrow:" };
    const entries = [{ ...talkHeld(day), id: "t", toldAt: 1 }];
    const now = shown({ state: "done", errand }, { entries });
    expect(now).toMatchObject({
      is: "done-whole-talk",
      question: "You held a whole talk from memory.",
      held: { id: "t" },
      next: { question: mango.question, recap: mango.recap },
    });
    expect(now.gain).toBeUndefined();
    const { isFromMemory: _, ...withHelp } = talkHeld(day);
    const helped = shown({ state: "done" }, { entries: [{ ...withHelp, id: "t", toldAt: 1 }] });
    expect(helped.question).toBe("You held a whole talk.");
    expect(shown({}, { entries }).large.how, "its evening is still to come").toBe("evening");
  });

  test("done with an errand: the card stands there, and the question stays", () => {
    const errand = { line: "how-much", words: "If you buy something tomorrow:" };
    expect(shown({ state: "done", errand })).toMatchObject({
      is: "done-errand",
      lead: "Next time:",
      question: mango.question,
      gain: { title: undefined, line: errand.line, use: errand.words },
    });
  });

  describe("what somebody takes with them from today", () => {
    const old = { id: "thank-you", result: "passed", isNew: false } as const;
    const fresh = { id: "no-bag", result: "unsure", isNew: true } as const;
    test("the new line comes first, with its use, and the others wait behind it", () => {
      expect(gainAfter(["thank-you", "no-bag"], [old, fresh])).toEqual({
        title: "You said this today",
        line: "no-bag",
        use: "If you buy something:",
        more: ["thank-you"],
        moreTitle: "You said these today",
      });
    });

    test("only a line that was spoken counts as said", () => {
      expect(gainAfter(["thank-you"], [old, fresh])).toMatchObject({
        title: "You said this today",
        line: "thank-you",
        more: [],
      });
      const tooShort = { ...old, result: "unsaid" } as const;
      expect(gainAfter(["thank-you"], [tooShort])?.title).toBe("You knew this today");
    });

    test("who only tapped knows the lines, except those that went wrong", () => {
      const wrong = { ...old, id: "hello", result: "failed" } as const;
      expect(gainAfter([], [old, fresh, wrong])).toMatchObject({
        title: "You knew this today",
        line: "no-bag",
        more: ["thank-you"],
        moreTitle: "You knew these today",
      });
      expect(gainAfter([], [wrong])).toBeUndefined();
    });
  });

  test("away for long: the gecko, what was open, and one minute first", () => {
    const now = shown({ away: "three-weeks" }, { length: 6 });
    expect(now).toMatchObject({
      is: "long-away",
      onWall: true,
      gecko: "You were away? I thought you were in the kitchen.",
      lead: `So far: ${mango.recap}`,
    });
    expect(buttonsOf(now)).toEqual(["Start, 1 minute", "3 minutes", "6 minutes"]);
  });

  test("no signal, and the talk is there", () => {
    const now = shown({}, { signal: "none-needed" });
    expect(now).toMatchObject({
      is: "no-signal",
      pill: "No signal, and none needed",
      ...openWords,
    });
    expect(buttonsOf(now)).toEqual(usualButtons);
  });

  test("no signal, and the next evening isn't on the phone", () => {
    const now = shown({}, { signal: "story-missing" });
    expect(now).toMatchObject({ is: "story-missing", pill: "No signal" });
    expect(now.question).not.toBe(mango.question);
    expect(buttonsOf(now)).toEqual(usualButtons);
  });

  test("every evening is told", () => {
    const now = shown({ isAllTold: true });
    expect(now).toMatchObject({ is: "all-told", onWall: true });
    expect(now.question).not.toBe(mango.question);
    expect(buttonsOf(now)).toEqual(usualButtons);
  });
});

const step = { at: 9, of: 9 };

test("rule 17: a chosen length is kept, and the one minute after a long time is not", () => {
  const local = new Map<string, string>();
  const length = createTalkLength(() => mapStorage(local));
  expect(length.read()).toBe(3);
  length.keep(6);
  expect(createTalkLength(() => mapStorage(local)).read()).toBe(6);
  const { large, small } = shown({ away: "three-weeks" }, { length: length.read() });
  expect(large.keepsLength).toBeUndefined();
  expect(small.every(({ keepsLength }) => keepsLength)).toBe(true);
  local.set(talkLengthKey, "90");
  expect(createTalkLength(() => mapStorage(local)).read()).toBe(3);
});

async function todayOn(phone: TalkPhone): Promise<TodayShown> {
  const talk = phone.open();
  const learner = phone.learner(talk);
  const texts = await phone.textsOf(talk, learner);
  return shown(talkToday(talk.store.read(), talkWorld(texts, learner, undefined)), {
    nextEvening: talk.talksDone.nextEvening(),
    entries: talk.diary.read().entries,
    day: talk.diary.today(),
    meaningOf: ({ line, voice }) => texts.lines.find(line, voice)?.meaning,
  });
}

test("rule 18: the day changes at 4 in the morning", async () => {
  const phone = new TalkPhone();
  phone.finished(3);
  phone.hadTalk("2027-01-02", 3);
  const on = (moment: string) => createDiary(phone.openStorage, { now: () => new Date(moment) });
  phone.day = on("2027-01-03T03:59:00").today();
  expect((await todayOn(phone)).lead).toBe("Done for now. Next time:");
  phone.day = on("2027-01-03T04:00:00").today();
  expect(await todayOn(phone)).toMatchObject({ is: "before", question: mango.question });
});

const pageAfter = async (daysAway: number, evening: number) => {
  const phone = new TalkPhone();
  phone.finished(evening - 1);
  phone.hadTalk(daysBefore(phone.day, daysAway), evening - 1);
  return todayOn(phone);
};

test("rule 19: for 1 to 20 days away Today is the same page, and no text counts the days", async () => {
  const usual = await pageAfter(1, 4);
  for (const days of [2, 6, 7, 13, 20]) expect(await pageAfter(days, 4)).toEqual(usual);
  const all = await Promise.all(
    Array.from({ length: 16 }, (_, index) => index + 2).flatMap((evening) =>
      [1, 7, 20, 21, 90].map((days) => pageAfter(days, evening)),
    ),
  );
  for (const page of all) {
    const text = JSON.stringify([page.lead, page.question, page.note, page.pill, page.gecko]);
    expect(text).not.toMatch(/\d|\b(days|weeks?|months?)\b|\bago\b|\bsince\b/i);
  }
});

test("every use belongs to a line that the street asks the Learner for", () => {
  const own = new Set(linesIn(street).flatMap(({ line, by }) => (by === "learner" ? line : [])));
  expect(Object.keys(usesOfLines).filter((line) => !own.has(line))).toEqual([]);
});

function gainAfter(spoken: readonly string[], checked: readonly CheckedLine[]) {
  const wasSpoken = (id: string) => spoken.includes(id);
  return shown({ state: "done" }, { lines: { checked, wasSpoken } }).gain;
}

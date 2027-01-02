import type { TalkLines, Voice } from "@streetthai/content";
import type { BigTalkFact, MyDayFact } from "@streetthai/talk";
import type { LineMemory } from "../daily-talk/line-memory.ts";
import { startingLarge } from "../daily-talk/talk-text.ts";
import type { TalksDone } from "../daily-talk/talks-done.ts";
import { dayPictureWords } from "../days/day-picture-words.ts";
import type { DayTold, TalkHeld } from "../days/diary-entry.ts";
import type { Diary } from "../days/diary.ts";
import type { WriteFact } from "./talk-store.ts";

export interface FactPlaces {
  readonly lineMemory: Pick<LineMemory, "record">;
  readonly talksDone: Pick<TalksDone, "finishEvening" | "finishTalk">;
  readonly diary: Pick<Diary, "tell">;
  readonly lines: Pick<TalkLines, "find">;
  readonly voice: Voice;
  /** What *My Days* says about a Big Talk. */
  readonly bigTalk: (id: string) => Pick<TalkHeld, "name" | "to" | "picture">;
}

/** Writes what a talk owes to where it belongs, each fact for its own day. Writing one twice changes nothing. */
export function factWriter(places: FactPlaces): WriteFact {
  const { lineMemory, talksDone, diary } = places;
  return (fact) => {
    switch (fact.kind) {
      case "line":
        lineMemory.record(fact.line, fact.result, fact.day);
        return;
      case "evening":
        talksDone.finishEvening(fact.evening);
        return;
      case "big-talk":
        talksDone.finishTalk(fact.talk);
        diary.tell(talkHeld(fact, places));
        return;
      case "my-day": {
        const told = dayTold(fact, places);
        if (told !== undefined) diary.tell(told);
      }
    }
  };
}

function talkHeld(
  { talk, day, evening, isFromMemory }: BigTalkFact,
  { bigTalk }: FactPlaces,
): TalkHeld {
  return {
    kind: "talk",
    talk,
    day,
    ...bigTalk(talk),
    ...(evening !== undefined && { evening }),
    ...(isFromMemory && { isFromMemory }),
  };
}

function dayTold(fact: MyDayFact, { lines, voice }: FactPlaces): DayTold | undefined {
  const { answer, day, evening, askedBy, questionLine, more } = fact;
  const line = answer.line === undefined ? undefined : lines.find(answer.line, voice);
  const picture = pictureOf(fact);
  const said = answer.means ?? line?.meaning ?? sentenceOf(answer.words);
  if (picture === undefined || said === undefined) return undefined;
  const question = questionLine && lines.find(questionLine, "female")?.meaning;
  const isOwn = line === undefined && answer.words !== undefined;
  const next = more === undefined ? undefined : lines.find(more, voice);
  return {
    kind: "day",
    day,
    to: askedBy ?? "somebody",
    picture,
    word: wordOf(picture) ?? answer.words ?? said,
    english: said,
    ...(line !== undefined && { line: line.id }),
    ...(isOwn && { ownWord: answer.words }),
    ...(question && { question }),
    ...(next !== undefined && { more: { line: next.id, english: next.meaning } }),
    ...(evening !== undefined && { evening }),
  };
}

function pictureOf({
  answer: { line, words, picture },
  questionId,
}: MyDayFact): string | undefined {
  if (picture !== undefined)
    return picture in dayPictureWords ? `days/${picture}` : `dish/${picture}`;
  if (line !== undefined) return linesOfNotEaten.has(line) ? "food/did-not-eat" : undefined;
  if (words === undefined) return undefined;
  return aboutMeals.has(questionId) ? "food/own-dish" : "days/nothing-special";
}

function wordOf(picture: string): string | undefined {
  const words: Readonly<Record<string, string>> = dayPictureWords;
  return picture === "food/did-not-eat" ? "nothing yet" : words[picture.replace("days/", "")];
}

function sentenceOf(words: string | undefined): string | undefined {
  return words === undefined ? undefined : `${startingLarge(words).replace(/[.!?]$/, "")}.`;
}

const linesOfNotEaten: ReadonlySet<string> = new Set([
  "there-yet#1",
  "not-yet-hungry",
  "core-havent-eaten-yet",
  "core-hungry-already",
]);

const aboutMeals: ReadonlySet<string> = new Set(["dinner", "meal-before", "own-lunch"]);

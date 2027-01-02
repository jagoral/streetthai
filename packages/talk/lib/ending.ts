import { attempt, compile, compileDayQuestion, optionOf, place, type Workshop } from "./compile.ts";
import type { Clip } from "./lines.ts";
import type { Place } from "./people.ts";
import type { Errand, OpenQuestion } from "./script.ts";
import { compileFrame, daysAway, openBefore, openOf, storyOf } from "./story.ts";
import { clipOfKey, type Open, type Part, type Planned } from "./visit.ts";
import { compileWritten } from "./written.ts";

export interface Ending {
  readonly evening: number;
  readonly opens: OpenQuestion | "nothing" | undefined;
  readonly turns: readonly Planned[];
  readonly place: Place | undefined;
  readonly done: string | undefined;
  readonly hasRoomForErrand: boolean;
}

export function compileEnding(shop: Workshop, ending: Ending): Part {
  const { world, street } = shop;
  const { opens, turns, done } = ending;
  const { evening } = world;
  const told = [...(ending.place === undefined ? [] : [place(ending.place)]), ...turns];
  if (opens === "nothing") return endingWith([...told, openWith(null, done)]);
  const next = nextStory(shop);
  if (opens !== undefined && next !== undefined) {
    const isErrandDay = evening % eveningsBetweenErrands === 0 && street.errand === null;
    const errand =
      isErrandDay && ending.hasRoomForErrand && next.asksAboutDay ? errandChoice(shop, false) : [];
    return endingWith([...errand, ...told, openWith(openOf(opens, ending.evening), done)]);
  }
  const isShort = shop.minutes === 1 && opens !== undefined;
  const errand = errandChoice(shop, true, isShort);
  const inAnyCase =
    opens === undefined ? openBefore(world, street, evening) : openOf(opens, ending.evening);
  return endingWith([...told, ...(errand.length > 0 ? errand : [openWith(inAnyCase, done)])]);
}

export function openWith(open: Open | null, done?: string): Planned {
  return { is: "open", open, done: done ?? null };
}

export interface NextStory {
  readonly asksAboutDay: boolean;
  readonly clips: readonly Clip[];
}

export function nextStory(shop: Workshop): NextStory | undefined {
  const { world, street } = shop;
  const told = storyOf(world, street, world.evening, daysAway(street, world));
  const after =
    told?.isEvening === false
      ? { ...street, between: told.between }
      : { ...street, doneOn: world.day };
  const next = told?.isEvening === false ? world.evening : world.evening + 1;
  const following = storyOf(world, after, next, 0);
  if (following === undefined) return undefined;
  const { script } = following;
  const tried = { ...shop, leastTimes: new Map<string, number>() };
  const made =
    "whole" in script
      ? compileWritten(tried, script, { held: undefined, missing: [] })
      : compileFrame(tried, script);
  return (
    made && {
      asksAboutDay: !("whole" in script),
      clips: [...tried.leastTimes.keys()].map(clipOfKey),
    }
  );
}

function endingWith(turns: readonly Planned[]): Part {
  return { beat: "stays-open", turns };
}

function errandChoice(shop: Workshop, staysOpen: boolean, isShort = false): readonly Planned[] {
  const options = shop.world.scripts.errands.flatMap((errand) => {
    const after = attempt(shop, (tried) => compileErrand(tried, errand, staysOpen));
    const shown = isShort ? after?.slice(after.findIndex(({ is }) => is === "errand")) : after;
    return shown === undefined ? [] : [optionOf(errand.id, { words: errand.words, after: shown })];
  });
  return options.length === 0 ? [] : [{ is: "choice", id: null, asks: whatComesNext, options }];
}

function compileErrand(
  shop: Workshop,
  { id, opens, news, notThisTime }: Errand,
  staysOpen: boolean,
): readonly Planned[] | undefined {
  const turns = compile(shop, opens.turns, { grows: "nothing" });
  const tried = { ...shop, leastTimes: new Map<string, number>() };
  if (
    turns === undefined ||
    compileDayQuestion(tried, news, { grows: "nothing" }, notThisTime) === undefined
  ) {
    return undefined;
  }
  return [
    ...turns,
    { is: "errand", id },
    ...(staysOpen ? [openWith(openOf(opens, null), opens.done)] : []),
  ];
}

const eveningsBetweenErrands = 3;

const whatComesNext = "What comes next in your day?";

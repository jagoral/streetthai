import type { Day } from "@streetthai/progress";
import {
  attempt,
  compile,
  compileDayQuestion,
  isPlayable,
  place,
  story,
  whoSpeaks,
  type Workshop,
} from "./compile.ts";
import type { LineId } from "./lines.ts";
import { placeOf } from "./people.ts";
import type {
  AfterAway,
  Comeback,
  DaysBetween,
  FramedStory,
  OpenQuestion,
  StoryScript,
  Turns,
} from "./script.ts";
import type { DayBetween, Open, Planned, StreetMemory } from "./visit.ts";
import type { TalkWorld } from "./world.ts";

export function storyOf(
  { scripts }: TalkWorld,
  street: StreetMemory,
  evening: number,
  away: number,
): StoryOfVisit | undefined {
  const days = scripts.between.find(({ afterEvening }) => afterEvening === evening - 1);
  const done = days === undefined ? 0 : daysDone(days, street);
  const day = days?.days[done];
  if (days !== undefined && day !== undefined && away <= 1 && street.doneOn !== null) {
    return { script: day, between: { id: days.id, done: done + 1 }, isEvening: false, skipped: [] };
  }
  const script = scripts.evenings.find((one) => one.evening === evening);
  if (script === undefined) return undefined;
  const missed = days !== undefined && day !== undefined;
  return {
    script,
    between: missed ? { id: days.id, done: days.days.length } : null,
    isEvening: true,
    skipped: missed ? days.skipped : [],
  };
}

export interface StoryOfVisit {
  readonly script: StoryScript;
  readonly between: DayBetween | null;
  readonly isEvening: boolean;
  readonly skipped: Turns;
}

export function formOf({ scripts }: TalkWorld, { script }: StoryOfVisit, away: number): StoryForm {
  const [longest = 0] = scripts.comebacks
    .map(({ afterDays }) => afterDays)
    .filter((days) => days <= away)
    .toSorted((one, other) => other - one);
  const fitting = (script.afterAway ?? []).filter(
    ({ afterDays }) => afterDays <= away && afterDays >= longest,
  );
  return fitting.toSorted((one, other) => other.afterDays - one.afterDays)[0] ?? script;
}

export type StoryForm = StoryScript | AfterAway;

export function compileFrame(shop: Workshop, script: FramedStory): CompiledFrame | undefined {
  const answer = compile(shop, script.answer, { grows: "wanted" });
  const opens =
    script.opens === "nothing" ? [] : compile(shop, script.opens.turns, { grows: "nothing" });
  if (answer === undefined || opens === undefined) return undefined;
  return { answer: [place(script.place), ...answer], opens };
}

export interface CompiledFrame {
  readonly answer: readonly Planned[];
  readonly opens: readonly Planned[];
}

export function compileComeback(
  shop: Workshop,
  away: number,
  tellsStory: boolean,
): CompiledComeback | undefined {
  const { world, street, metUpTo } = shop;
  for (const comeback of comebacksFor(world, metUpTo, away)) {
    const made = attempt(shop, (tried) => {
      const before = compile(tried, comeback.first, { grows: "nothing" });
      const after = compile(tried, comeback.after, { grows: "nothing" });
      return before && after && { before, after };
    });
    if (made === undefined) continue;
    const recap = tellsStory
      ? recapOf(world, world.evening)
      : openBefore(world, street, world.evening)?.recap;
    const { lastLine } = street;
    const hasLast = lastLine !== null && isPlayable(shop, { line: lastLine, voice: world.voice });
    const last: readonly Planned[] = hasLast
      ? [
          {
            is: "line",
            use: { use: "say-after", line: lastLine, asked: null, counts: true, means: null },
            to: null,
            asks: null,
            asksNew: null,
            asksHelped: null,
          },
        ]
      : [];
    return {
      turns: [
        ...made.before,
        ...(recap === undefined ? [] : [story(recap)]),
        ...last,
        ...made.after,
      ],
      lastLine: hasLast ? [lastLine] : [],
      gecko: comeback.gecko,
    };
  }
  return undefined;
}

export function comebackFor(world: TalkWorld, evening: number, away: number): Comeback | undefined {
  return comebacksFor(world, evening, away)[0];
}

export interface CompiledComeback {
  readonly turns: readonly Planned[];
  readonly lastLine: readonly LineId[];
  readonly gecko: string | undefined;
}

export function compileNews(shop: Workshop): readonly Planned[] | undefined {
  const { world, street } = shop;
  const errand = world.scripts.errands.find(({ id }) => id === street.errand);
  if (errand === undefined) return undefined;
  const [asker] = errand.news.asks.flatMap(whoSpeaks);
  const turns = attempt(shop, (tried) =>
    compileDayQuestion(tried, errand.news, { grows: "wanted" }, errand.notThisTime),
  );
  return (
    turns && [
      ...(asker === undefined ? [] : [place(placeOf(asker))]),
      ...turns,
      { is: "errand", id: null },
    ]
  );
}

export function openBefore(
  { scripts }: TalkWorld,
  { open }: StreetMemory,
  evening: number,
): Open | null {
  if (open !== null && (open.evening === null || open.evening === evening - 1)) return open;
  const before = scripts.evenings.find((one) => one.evening === evening - 1)?.opens;
  if (before === undefined) return open;
  return before === "nothing" ? null : openOf(before, evening - 1);
}

export function openOf(opens: OpenQuestion, evening: number | null): Open {
  const { question, recap, last = null, said = null } = opens;
  return { question, recap, last, said, evening };
}

export function recapOf({ scripts }: TalkWorld, evening: number): string | undefined {
  const before = scripts.evenings.find((one) => one.evening === evening - 1);
  return before === undefined || before.opens === "nothing" ? undefined : before.opens.recap;
}

export function daysAway({ lastDay }: StreetMemory, world: TalkWorld): number {
  const last = [lastDay, world.lastDay ?? null]
    .flatMap((day) => day ?? [])
    .toSorted()
    .at(-1);
  return last === undefined ? 0 : Math.max(0, daysFrom(last, world.day));
}

export const daysUntilComeback = 7;

function comebacksFor({ scripts }: TalkWorld, evening: number, away: number): readonly Comeback[] {
  return scripts.comebacks
    .filter(({ afterDays, fromEvening }) => afterDays <= away && fromEvening <= evening)
    .toSorted(
      (one, other) => other.afterDays - one.afterDays || other.fromEvening - one.fromEvening,
    );
}

function daysDone({ id }: DaysBetween, { between }: StreetMemory): number {
  return between?.id === id ? between.done : 0;
}

function daysFrom(one: Day, other: Day): number {
  return Math.round((Date.parse(other) - Date.parse(one)) / 86_400_000);
}

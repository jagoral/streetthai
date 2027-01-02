import { talkLineMeanings } from "@streetthai/content/talk-lines";
import {
  momentNow,
  startEvening,
  type KnownLine,
  type LineId,
  type LineMemory,
  type Moment,
  type MomentOf,
  type Move,
  type TalkLibrary,
  type TalkRecord,
  type TalkWorld,
  type Told,
  type ToldVoice,
  afterMove,
  parseTalkRecord,
  linesIn,
} from "../index.ts";
import { street } from "../street.ts";
import type { EveningScript, FramedStory, Scripts, WholeStory } from "../write.ts";

const meanings: Readonly<Record<LineId, string>> = talkLineMeanings;

export const day = "2027-03-01";

export function dayAfter(days: number, from = day): string {
  return new Date(Date.parse(from) + days * 86_400_000).toISOString().slice(0, 10);
}

export function memoryOf(
  known: Readonly<Record<LineId, number>> = {},
  due: readonly LineId[] = [],
): LineMemory {
  const met = new Map<LineId, KnownLine>();
  for (const line of due) met.set(line, { steps: 0, isDue: true, isNew: false, isChecked: true });
  for (const [line, steps] of Object.entries(known)) {
    const isDue = met.has(line);
    met.set(line, { steps: stepsOf(steps), isDue, isNew: false, isChecked: true });
  }
  return {
    knownLine: (line) => met.get(line) ?? neverMet,
    due: () => due,
  };
}

const neverMet: KnownLine = { steps: 0, isDue: false, isNew: true, isChecked: false };

function stepsOf(steps: number): KnownLine["steps"] {
  const found = ([0, 1, 2, 3, 4, 5] as const).find((one) => one === steps);
  if (found === undefined) throw new RangeError(`No line has ${steps} steps.`);
  return found;
}

export function libraryOf(plays: (line: LineId) => boolean = () => true): TalkLibrary {
  return {
    lengthOf: ({ line }) => (plays(line) ? { ms: 1200, syllables: 4 } : undefined),
    isQuestion: (line) => meanings[line]?.endsWith("?") === true,
    near: ({ line }) =>
      [1, 2, 3]
        .map((n) => ({ line: `${line}-${n}`, word: `word ${n}` }))
        .filter((one) => plays(one.line)),
    answersIn: (list) =>
      list === "dishes"
        ? [
            {
              id: "khao-pad",
              words: "fried rice",
              line: "order-khao-pad",
              kinds: [
                {
                  id: "order-khao-pad-chicken",
                  name: "Chicken",
                  words: "fried rice with chicken",
                  line: "order-khao-pad-chicken",
                },
                {
                  id: "khao-pad",
                  name: "Just fried rice",
                  words: "fried rice",
                  line: "order-khao-pad",
                },
              ],
            },
            { id: "pizza", words: "pizza" },
          ]
        : [{ id: "market", words: "at the market", line: "where-off-to#2" }],
  };
}

export function worldOf(changes: Partial<TalkWorld> = {}): TalkWorld {
  return {
    scripts: street,
    library: libraryOf(),
    memory: memoryOf(),
    evening: 1,
    held: new Set(),
    day,
    voice: "female",
    ...changes,
  };
}

export function shortEvening(
  evening: number,
  changes: Partial<FramedStory> = {},
): EveningScript & FramedStory {
  return {
    evening,
    place: "door",
    answer: [`The answer of Evening ${evening}.`],
    opens: { turns: [], question: `Question ${evening}?`, recap: `Recap ${evening}.` },
    ...changes,
  };
}

export function wholeEvening(
  evening: number,
  whole: WholeStory["whole"] = [`The answer of Evening ${evening}.`],
): EveningScript & WholeStory {
  const { place, opens } = shortEvening(evening);
  return { evening, place, opens, whole };
}

export const shortStreet: Scripts = {
  ...street,
  evenings: Array.from({ length: 20 }, (_, index) => shortEvening(index + 1)),
};

export function shortWorld(changes: Partial<TalkWorld> = {}): TalkWorld {
  return worldOf({ scripts: shortStreet, evening: 5, ...changes });
}

export function chanceOf(...numbers: readonly number[]): () => number {
  let next = 0;
  return () => numbers[next++ % numbers.length] ?? 0;
}

export const newRecord = parseTalkRecord(null);

export function recordBefore(
  evening: number,
  changes: Partial<TalkRecord["street"]> = {},
): TalkRecord {
  const before = street.evenings.find((one) => one.evening === evening - 1)?.opens;
  return {
    ...newRecord,
    count: 100,
    street: {
      ...newRecord.street,
      visits: evening - 1,
      lastDay: dayAfter(-1),
      doneOn: dayAfter(-1),
      open:
        before === undefined || before === "nothing"
          ? null
          : {
              question: before.question,
              recap: before.recap,
              last: before.last ?? null,
              said: before.said ?? null,
              evening: evening - 1,
            },
      ...changes,
    },
  };
}

export type Learner = (moment: Moment) => Move | undefined;

export function goodLearner(moment: Moment): Move | undefined {
  switch (moment.kind) {
    case "story":
    case "line":
      return moment.goOn;
    case "grow":
    case "say-after":
      return { ...moment.said, ms: 1200 };
    case "speak":
      return moment.belief?.isRight === true && moment.letPass !== undefined
        ? moment.letPass
        : { ...moment.said, ms: 1200 };
    case "choice":
      return moment.options[0]?.press;
    case "your-day": {
      const [first] = [...moment.pictures, ...moment.sentences];
      return first?.kinds?.[0]?.press ?? first?.press;
    }
    case "done":
      return undefined;
  }
}

export interface Played {
  readonly record: TalkRecord;
  readonly moments: readonly Moment[];
}

export function play(
  record: TalkRecord,
  learner: Learner = goodLearner,
  today: string = day,
): Played {
  const moments: Moment[] = [];
  let now = record;
  while (moments.length < 400) {
    const moment = momentNow(now);
    if (moment === undefined) throw new NoVisitError();
    moments.push(moment);
    const move = learner(moment);
    if (moment.kind === "done" || move === undefined) return { record: now, moments };
    now = afterMove(now, move, today);
  }
  throw new EndlessVisitError();
}

export function visit(
  options: Partial<Parameters<typeof startEvening>[0]> = {},
  learner?: Learner,
): Played {
  const world = options.world ?? worldOf();
  const started = startEvening({
    record: recordBefore(world.evening),
    minutes: 3,
    random: chanceOf(0.5),
    ...options,
    world,
  });
  return play(started, learner, world.day);
}

export function of<Kind extends Moment["kind"]>(
  { moments }: Pick<Played, "moments">,
  kind: Kind,
): readonly MomentOf<Kind>[] {
  return moments.filter((moment): moment is MomentOf<Kind> => moment.kind === kind);
}

export function textOf({ moments }: Pick<Played, "moments">): readonly string[] {
  return moments.flatMap((moment) => [
    ...(moment.kind === "speak" && moment.isSecondTry ? [] : moment.told.map(textOfTold)),
    ...("go" in moment ? [`[${moment.go}]`] : []),
    ...(moment.kind === "done" ? [moment.question ?? "Nothing stays open."] : []),
  ]);
}

export function textOfTold(told: Told): string {
  switch (told.is) {
    case "sentence":
      return told.text;
    case "voice":
      return `${told.who.name}: ${told.clip.line}`;
    case "own-word":
      return `${told.who.name}: “${told.words}”`;
  }
}

export function voicesOf({ moments }: Pick<Played, "moments">): readonly ToldVoice[] {
  return moments.flatMap(({ told }) => told.filter((one) => one.is === "voice"));
}

export function turnsOf({ moments }: Pick<Played, "moments">): readonly string[] {
  return moments.flatMap((moment) => {
    switch (moment.kind) {
      case "grow":
        return [`new ${moment.clip.line}`];
      case "say-after":
        return [`after ${moment.clip?.line ?? moment.ownWord}`];
      case "speak":
        return moment.helped === "none" ? [moment.line] : [];
      default:
        return [];
    }
  });
}

export interface Telling extends Partial<Omit<TalkWorld, "scripts">> {
  readonly minutes?: 1 | 3 | 6;
  readonly isSilent?: boolean;
  readonly chance?: number;
  readonly answers?: Readonly<Record<string, string>>;
  readonly learnNow?: readonly LineId[];
  readonly street?: Partial<TalkRecord["street"]>;
  readonly scripts?: Partial<Scripts>;
  readonly story?: Partial<WholeStory>;
}

export const tonight = 7;

export const knows = memoryOf({
  hello: 2,
  delicious: 2,
  "not-spicy": 2,
  "are-you-tired#1": 2,
  "are-you-tired#2": 2,
});

export function tell(whole: WholeStory["whole"], options: Telling = {}, learner?: Learner): Played {
  const {
    minutes = 3,
    isSilent = false,
    chance = 0.5,
    answers = {},
    learnNow = [],
    street: before = {},
    scripts,
    story,
    ...changes
  } = options;
  const world = worldOf({
    evening: tonight,
    memory: knows,
    ...changes,
    scripts: {
      ...shortStreet,
      bigTalks: [],
      evenings: [{ ...wholeEvening(tonight, whole), ...story }, shortEvening(tonight + 1)],
      ...scripts,
    },
  });
  const kept = Object.fromEntries(
    Object.entries(answers).map(([id, one]) => [id, { id: one, line: one, times: 1 }]),
  );
  const record = recordBefore(tonight, { answers: kept, ...before });
  return visit({ world, record, minutes, isSilent, learnNow, random: chanceOf(chance) }, learner);
}

export const allLines = [...new Set(linesIn(street).map(({ line }) => line))];

class NoVisitError extends Error {
  override readonly name = "NoVisitError";
}

class EndlessVisitError extends Error {
  override readonly name = "EndlessVisitError";
}

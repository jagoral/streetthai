import type {
  ContentCatalog,
  DayPicture,
  DishSummary,
  TalkLine,
  TalkLines,
  Voice,
} from "@streetthai/content";
import {
  clipsAhead,
  linesToLoad,
  talkLibrary,
  type Dish,
  type TalkLibrary,
  type TalkRecord,
  type TalkWorld,
  type WorldBeforeLines,
} from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import type { LineMemory } from "../daily-talk/line-memory.ts";
import type { TalksDone } from "../daily-talk/talks-done.ts";
import { dayPictureWords } from "../days/day-picture-words.ts";
import type { LocalDay } from "../old-lines/met-days.ts";

/** What the app knows about this Learner without the library. */
export interface LearnerNow {
  readonly lineMemory: Pick<LineMemory, "read">;
  readonly talksDone: Pick<TalksDone, "nextEvening" | "talksHeld">;
  readonly today: () => LocalDay;
  readonly voice: Voice;
  /** The phrases that they saved, the last one first. */
  readonly saved: readonly string[];
  /** The lines that they want to learn next, the next one first. */
  readonly learnNow: readonly string[];
  /** The line that says where they are from, once they chose it. */
  readonly country: string | undefined;
}

/** What the library has for the talks. */
export interface TalkTexts {
  readonly lines: TalkLines;
  readonly dishes: readonly DishSummary[];
  /** What can be played now. It is the same one while nothing changes, because it remembers what took long to find. */
  readonly library: (voice: Voice, onPhone: OnPhone) => TalkLibrary;
}

/** The recordings that the phone has. Without it there is a signal, and every recording can come. */
export type OnPhone = ReadonlySet<string> | undefined;

export async function loadTalkTexts(
  content: Pick<ContentCatalog, "loadTalkLines" | "loadLists">,
  record: TalkRecord,
  learner: LearnerNow,
): Promise<TalkTexts> {
  const ids = [...linesNamed(record, learner), ...linesOfPage];
  const [lines, { dishes }] = await Promise.all([content.loadTalkLines(ids), content.loadLists()]);
  return { lines, dishes, library: libraryOf(lines, dishes) };
}

/** Whether these texts have every line that a visit could need now. The lines that are due change with the day. */
export function hasLinesFor(
  { lines }: Pick<TalkTexts, "lines">,
  record: TalkRecord,
  learner: LearnerNow,
): boolean {
  return linesNamed(record, learner).every(lines.has);
}

/** Whether these texts have every line of the visit that is stored. Another tab can have begun it on another day. */
export function hasLinesOfVisit(
  { lines }: Pick<TalkTexts, "lines">,
  record: TalkRecord,
  learner: LearnerNow,
): boolean {
  const world = onlyWith(() => false, worldBeforeLines(learner));
  return linesToLoad({ record, world }).every(lines.has);
}

function linesNamed(record: TalkRecord, learner: LearnerNow): readonly string[] {
  const { learnNow } = learner;
  return linesToLoad({ record, world: worldBeforeLines(learner), learnNow });
}

/**
 * What the engine asks for, as it is now. It reads the line memory and the finished Evenings each time. A line that is
 * due since these texts were loaded waits for the next ones.
 */
export function talkWorld(
  { lines, library }: Pick<TalkTexts, "lines" | "library">,
  learner: LearnerNow,
  onPhone: OnPhone,
): TalkWorld {
  const world = onlyWith(lines.has, worldBeforeLines(learner));
  return { ...world, library: library(learner.voice, onPhone) };
}

/** The lines to learn next that these texts have. One that waits since they were loaded is for the next visit. */
export function wishesIn({ lines }: Pick<TalkTexts, "lines">, { learnNow }: LearnerNow) {
  return learnNow.filter(lines.has);
}

function onlyWith(isThere: (line: string) => boolean, world: WorldBeforeLines): WorldBeforeLines {
  const { memory, saved = [] } = world;
  const due = () => memory.due().filter(isThere);
  return { ...world, memory: { ...memory, due }, saved: saved.filter(isThere) };
}

function libraryOf(lines: TalkLines, dishes: readonly DishSummary[]): TalkTexts["library"] {
  let last: LibraryNow | undefined;
  return (voice, onPhone) => {
    if (last?.voice !== voice || last.onPhone !== onPhone) {
      const library = openLibrary({ lines, dishes, voice, onPhone });
      last = { voice, onPhone, library };
    }
    return last.library;
  };
}

interface LibraryNow extends Pick<LearnerNow, "voice"> {
  readonly onPhone: OnPhone;
  readonly library: TalkLibrary;
}

interface LibraryToOpen extends Omit<LibraryNow, "library"> {
  readonly lines: TalkLines;
  readonly dishes: readonly DishSummary[];
}

function openLibrary({ lines, dishes, voice, onPhone }: LibraryToOpen): TalkLibrary {
  const plays = ({ spoken: { clip } }: TalkLine) =>
    clip !== undefined && (onPhone === undefined || onPhone.has(clip.url));
  const dishesToSay = dishes.map((dish) =>
    dishToSay(dish, lines.dishAnswers(dish.slug, voice).filter(plays)),
  );
  return talkLibrary({ lines, voice, dishes: dishesToSay, days, plays });
}

/** The addresses of every recording that the next visit could play. */
export function addressesAhead(
  record: TalkRecord,
  world: TalkWorld,
  { lines }: TalkTexts,
  learnNow: readonly string[],
): readonly string[] {
  const urls = clipsAhead({ record, world, learnNow }).flatMap(
    ({ line, voice }) => lines.find(line, voice)?.spoken.clip?.url ?? [],
  );
  return [...new Set(urls)];
}

function worldBeforeLines(learner: LearnerNow): WorldBeforeLines {
  const { lineMemory, talksDone, today, voice, saved, country } = learner;
  return {
    scripts: street,
    memory: lineMemory.read(),
    evening: talksDone.nextEvening(),
    held: talksDone.talksHeld(),
    day: today(),
    voice,
    saved,
    ownLines: { [exampleCountry]: country ?? countryNotChosen },
  };
}

function dishToSay({ slug, name }: DishSummary, said: readonly TalkLine[]): Dish {
  const order = `order-${slug}-`;
  const word = said.find(({ id }) => id.startsWith("word-"))?.meaning;
  const words = startingSmall(word ?? name).replace(/[.!]$/, "");
  return {
    id: slug,
    words,
    kinds: said.flatMap(({ id }) => {
      if (!id.startsWith(order)) return [];
      const kind = id.slice(order.length).replaceAll("-", " ");
      return [
        {
          line: id,
          name: startingLarge(kind),
          ...(kind === "plain" && { words: `plain ${words}` }),
        },
      ];
    }),
  };
}

export function startingLarge(words: string): string {
  return `${words.slice(0, 1).toUpperCase()}${words.slice(1)}`;
}

function startingSmall(words: string): string {
  return `${words.slice(0, 1).toLowerCase()}${words.slice(1)}`;
}

const dayPictures = Object.keys(dayPictureWords).filter(
  (id): id is DayPicture => id in dayPictureWords,
);

const days = dayPictures.map((id) => ({ id, words: dayPictureWords[id] }));

const exampleCountry = "from-uk";
const countryNotChosen = "country-not-chosen";

const linesOfPage = ["core-slower-please", "say-that-again", "thank-you"] as const;

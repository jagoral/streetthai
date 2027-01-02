import {
  createContentCatalog,
  type DayPicture,
  type TalkLine,
  type Voice,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import {
  dayAnswerIds,
  dishAnswerIds,
  nearLineIds,
  talkLineMeanings,
} from "@streetthai/content/talk-lines";
import {
  linesIn,
  talkLibrary,
  type ClipLength,
  type KindOfDish,
  type LineId,
  type NearLine,
  type TalkLibrary,
} from "../index.ts";
import { street } from "../street.ts";

const catalog = createContentCatalog("user-testing", committedLibrary);

export const published = await catalog.loadTalkLines(linesIn(street).map(({ line }) => line));

export const isForEverybody = ({ access }: TalkLine): boolean => access !== "pass";

const days: readonly DayPicture[] = Object.keys(dayAnswerIds).filter(
  (id): id is DayPicture => id in dayAnswerIds,
);

export function publishedLibrary(
  plays: (line: TalkLine) => boolean = () => true,
  voice: Voice = "female",
): TalkLibrary {
  return talkLibrary({
    lines: published,
    voice,
    plays,
    dishes: Object.keys(dishAnswerIds).map((id) => ({
      id,
      words: id.replaceAll("-", " "),
      kinds: kindsOf(id),
    })),
    days: days.map((id) => ({ id, words: id.replaceAll("-", " ") })),
  });
}

function kindsOf(dish: string): readonly KindOfDish[] {
  const order = `order-${dish}-`;
  return Object.keys(talkLineMeanings).flatMap((line) =>
    line.startsWith(order)
      ? [{ line, name: line.slice(order.length).replaceAll("-", " ").replace(/^./, large) }]
      : [],
  );
}

function large(letter: string): string {
  return letter.toUpperCase();
}

export function remembering(library: TalkLibrary): TalkLibrary {
  const lengths = new Map<string, ClipLength | undefined>();
  const near = new Map<string, readonly NearLine[]>();
  const answers = { dishes: library.answersIn("dishes"), days: library.answersIn("days") };
  return {
    lengthOf(clip) {
      const key = `${clip.voice}/${clip.line}`;
      if (!lengths.has(key)) lengths.set(key, library.lengthOf(clip));
      return lengths.get(key);
    },
    isQuestion: library.isQuestion,
    near(clip) {
      const key = `${clip.voice}/${clip.line}`;
      const known = near.get(key) ?? library.near(clip);
      near.set(key, known);
      return known;
    },
    answersIn: (list) => answers[list],
  };
}

const isCore = (line: LineId) =>
  published.find(line, "female") === undefined && line in talkLineMeanings;

export function withCoreLines(library: TalkLibrary): TalkLibrary {
  const near: Readonly<Partial<Record<LineId, readonly LineId[]>>> = nearLineIds;
  return {
    ...library,
    lengthOf: (clip) =>
      library.lengthOf(clip) ?? (isCore(clip.line) ? lengthOfCoreLine : undefined),
    near: (clip) =>
      isCore(clip.line) ? (near[clip.line] ?? []).map((line) => ({ line })) : library.near(clip),
  };
}

const lengthOfCoreLine: ClipLength = { ms: 1700, syllables: 5 };

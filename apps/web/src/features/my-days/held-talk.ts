import { ownLinesOf } from "../daily-talk/talk-text.ts";
import { voices, type ContentCatalog, type Voice, type WordLine } from "@streetthai/content";
import { linesIn, parseTalkRecord, talkLibrary, wholeTalk } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import type { KnownLines } from "../daily-talk/line-memory.ts";
import type { TalkHeld } from "../days/diary-entry.ts";
import type { LocalDay } from "../old-lines/met-days.ts";

/** One line of a whole talk, with who says it. */
export interface LineInTalk {
  readonly id: string;
  /** Missing for the Learner. */
  readonly by?: string;
  readonly english: string;
  readonly spoken: WordLine;
  /** What happened before it, where the talk went on at another place. */
  readonly since?: string;
}

/** Whoever held the talk, as far as its lines go by that. */
export interface TalkLearner {
  readonly memory: KnownLines;
  readonly today: LocalDay;
  readonly voice: Voice;
  /** The line that says where they are from, once they chose it. */
  readonly country: string | undefined;
}

/**
 * All that is said in a whole talk, in its order. It is empty for a talk that this version does not know. Load this file
 * late, because it brings the stories of the street with it.
 */
export async function loadHeldTalk(
  content: Pick<ContentCatalog, "loadTalkLines">,
  learner: TalkLearner,
  id: string,
): Promise<readonly LineInTalk[]> {
  const bigTalks = street.bigTalks.filter((talk) => talk.id === id);
  const scripts = { ...onlyWholeTalks, bigTalks };
  const { voice, today, country } = learner;
  const ownLines = ownLinesOf(country);
  const named = linesIn(scripts).map(({ line }) => line);
  const ids = [...new Set([...named, ...Object.values(ownLines)])];
  const lines = await content.loadTalkLines(ids);
  const world = {
    scripts,
    memory: { ...learner.memory, due: () => [] },
    evening: Infinity,
    held: new Set<string>(),
    day: today,
    voice,
    ownLines,
    library: talkLibrary({ lines, voice, dishes: [], days: [], plays: () => true }),
  };
  return wholeTalk(parseTalkRecord(null), world, id).flatMap(({ clip, by, since }) => {
    const line = [clip.voice, ...voices].flatMap((one) => lines.find(clip.line, one) ?? [])[0];
    return line === undefined
      ? []
      : {
          id: clip.line,
          english: line.meaning,
          spoken: line.spoken,
          ...(by !== undefined && { by: by.name }),
          ...(since !== undefined && { since }),
        };
  });
}

/** What a list says about a talk that has no entry here, because it was held on another phone. */
export function shownTalk(id: string): Pick<TalkHeld, "talk" | "name" | "picture"> | undefined {
  const talk = street.bigTalks.find((one) => one.id === id);
  return talk && { talk: id, name: talk.title, picture: pictures[talk.place] ?? "ploy/desk" };
}

const onlyWholeTalks = {
  ...street,
  evenings: [],
  between: [],
  smallTalks: [],
  dayQuestions: [],
  exchanges: [],
  beliefs: {},
  errands: [],
  comebacks: [],
  quietStart: [],
  course: [],
};

const pictures: Readonly<Record<string, string>> = {
  desk: "ploy/lunch-two",
  "lunch-four": "ploy/lunch-four",
  dinner: "stall/dinner",
  motorbike: "ride/motorbike",
  "air-con": "home/air-con",
  market: "trips/market",
  traffic: "ride/traffic",
  saturday: "home/saturday",
  "ploys-home": "visits/ploys-home",
};

/** The scripts say it for everybody, and nobody is made to say where they are not from. */

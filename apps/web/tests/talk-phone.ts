import { createContentCatalog, type Voice } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { parseTalkRecord, type ChoiceOption, type Moment, type Move } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import { createMetDaysStore } from "../src/features/old-lines/met-days.ts";
import { createDailyTalk, type DailyTalk } from "../src/features/talk-page/daily-talk.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import {
  loadTalkTexts,
  type LearnerNow,
  type TalkTexts,
} from "../src/features/talk-page/talk-world.ts";
import type { AreaStorage } from "../src/lib/area.ts";
import { mapStorage } from "./map-storage.ts";

export const catalog = createContentCatalog("user-testing", committedLibrary);

/** A phone with a Daily Talk, whose clock stands at seven in the evening. */
export class TalkPhone {
  readonly local = new Map<string, string>();
  day = "2027-01-02";

  readonly voice: Voice = "female";
  /** Whether a recording can come from the network. Without it only those of `onPhone` play. */
  hasSignal = true;
  onPhone: ReadonlySet<string> = new Set();
  /** The recordings that the last talk page asked the phone to keep. */
  needed: readonly string[] = [];
  /** What the phone answers when the app asks which recordings it has. */
  looksOnPhone = async (): Promise<ReadonlySet<string>> => this.onPhone;
  private readonly listeners = new Set<() => void>();
  private readonly tabs: ((key: string | null) => void)[] = [];

  /** The signal comes or goes. */
  setSignal(hasSignal: boolean): void {
    this.hasSignal = hasSignal;
    for (const listener of this.listeners) listener();
  }

  /** Every open tab hears that another one has written. */
  tellOtherTabs(): void {
    for (const hear of this.tabs) hear(null);
  }

  /** Evenings that somebody finished, the last one on the evening before. */
  finished(evenings: number): void {
    const { talksDone } = this.open();
    for (let evening = 1; evening <= evenings; evening += 1) talksDone.finishEvening(evening);
  }

  /** Every whole talk that had its Evening before this one. */
  held(before: number): void {
    const { talksDone } = this.open();
    for (const { id, evening } of street.bigTalks) if (evening < before) talksDone.finishTalk(id);
  }

  /** Lines that somebody has passed on three days. They come from memory, and none of them is due today. */
  knows(lines: readonly string[]): void {
    const { lineMemory } = this.open();
    for (const daysAgo of [10, 9, 6]) {
      const day = daysBefore(this.day, daysAgo);
      for (const line of lines) lineMemory.record(line, "passed", day);
    }
  }

  /** The last talk was on that day, and so many Evenings came before. */
  hadTalk(day: string, visits: number): void {
    const before = parseTalkRecord(null);
    const memory = { ...before.street, visits, lastDay: day, doneOn: day };
    this.local.set(talkRecordKey, JSON.stringify({ ...before, count: 100, street: memory }));
  }

  readonly openStorage = (): AreaStorage => mapStorage(this.local);

  /** One more tab, or the app after it was closed. */
  open(openStorage = this.openStorage): DailyTalk {
    const now = () => new Date(`${this.day}T19:00:00`);
    return createDailyTalk({
      openStorage,
      openDeviceStorage: openStorage,
      clock: { now },
      metDays: createMetDaysStore(openStorage, { now }),
      hearOtherTabs: (hear) => this.tabs.push(hear),
      clips: {
        addresses: () => this.looksOnPhone(),
        need: async (urls) => void (this.needed = urls),
      },
      signal: {
        isThere: () => this.hasSignal,
        subscribe: (listener) => {
          this.listeners.add(listener);
          return () => this.listeners.delete(listener);
        },
      },
    });
  }

  learner({ lineMemory, talksDone, diary, learnNow }: DailyTalk): LearnerNow {
    const { voice } = this;
    return {
      lineMemory,
      talksDone,
      learnNow,
      voice,
      today: diary.today,
      saved: [],
      country: undefined,
    };
  }

  textsOf(talk: DailyTalk, learner = this.learner(talk)): Promise<TalkTexts> {
    return loadTalkTexts(catalog, talk.store.read(), learner);
  }
}

export function daysBefore(day: string, days: number): string {
  return new Date(Date.parse(day) - days * 86_400_000).toISOString().slice(0, 10);
}

/** Every move that somebody can make on a screen, with a line that is long enough and one that is too short. */
export function movesIn(moment: Moment): readonly Move[] {
  switch (moment.kind) {
    case "story":
      return [moment.goOn];
    case "grow":
    case "say-after":
      return given([moment.change], [long(moment.said), short(moment.said), moment.cannotTalk]);
    case "speak":
      return given(
        [moment.change, moment.help, moment.cannotHear, moment.letPass],
        [
          long(moment.said),
          short(moment.said),
          moment.cannotTalk,
          ...(moment.toChoose ?? []).map(({ press }) => press),
        ],
      );
    case "line":
      return given([moment.tellAfterAll], [moment.goOn, { ...moment.missed, word: 0 }]);
    case "choice":
      return moment.options.flatMap(pressesOf);
    case "your-day":
      return given(
        [moment.dontSay, moment.notThisTime, moment.own && { ...moment.own, words: "lasagne" }],
        [...moment.pictures, ...moment.sentences].flatMap(pressesOf),
      );
    case "done":
      return [];
  }
}

function pressesOf({ press, kinds = [] }: ChoiceOption): readonly Move[] {
  return kinds.length > 0 ? kinds.map((kind) => kind.press) : [press];
}

function given(perhaps: readonly (Move | undefined)[], always: readonly Move[]): readonly Move[] {
  return [...always, ...perhaps.flatMap((move) => move ?? [])];
}

type Spoken = Extract<Moment, SaysSomething>["said"];

interface SaysSomething {
  readonly said: unknown;
}

const long = (said: Spoken): Move => ({ ...said, ms: 4000 });
const short = (said: Spoken): Move => ({ ...said, ms: 50 });

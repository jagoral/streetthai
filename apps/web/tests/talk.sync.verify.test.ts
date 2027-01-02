import {
  afterMove,
  momentNow,
  parseTalkRecord,
  startEvening,
  startOneMore,
  type Fact,
  type Moment,
  type TalkRecord,
} from "@streetthai/talk";
import {
  array,
  assert,
  asyncProperty,
  constant,
  constantFrom,
  integer,
  oneof,
  record,
  type Arbitrary,
} from "fast-check";
import { expect, test } from "vitest";
import { changeTalk } from "../src/features/talk-page/change-talk.ts";
import type { DailyTalk } from "../src/features/talk-page/daily-talk.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { hasLinesFor, talkWorld, type TalkTexts } from "../src/features/talk-page/talk-world.ts";
import type { AreaStorage } from "../src/lib/area.ts";
import { movesIn, TalkPhone } from "./talk-phone.ts";

/**
 * Two tabs of one phone, a browser that is killed between any two writes, and days that pass. In the end the line
 * memory, the finished Evenings and *My Days* hold what somebody gets who writes each fact of the record once.
 */
const seed = 707;
const numRuns = 60;

type Event =
  | { readonly kind: "tap"; readonly tab: 0 | 1; readonly move: number }
  | { readonly kind: "kill"; readonly tab: 0 | 1; readonly move: number; readonly writes: number }
  | { readonly kind: "look"; readonly tab: 0 | 1 }
  | { readonly kind: "night"; readonly days: number };

const tab = constantFrom(0 as const, 0 as const, 1 as const);
const move = oneof(
  { weight: 4, arbitrary: constant(0) },
  { weight: 1, arbitrary: integer({ min: 1, max: 12 }) },
);
const event: Arbitrary<Event> = oneof(
  { weight: 30, arbitrary: record({ kind: constant("tap" as const), tab, move }) },
  {
    weight: 6,
    arbitrary: record({
      kind: constant("kill" as const),
      tab,
      move,
      writes: integer({ min: 0, max: 5 }),
    }),
  },
  { weight: 6, arbitrary: record({ kind: constant("look" as const), tab }) },
  {
    weight: 1,
    arbitrary: record({
      kind: constant("night" as const),
      days: constantFrom(1, 1, 1, 2, 7, 21),
    }),
  },
);

test("two tabs, a crash between any two writes and the days lose no fact of a talk, and count none twice", async () => {
  const seen = { kills: 0, facts: 0, evenings: 0, days: 0 };
  await assert(
    asyncProperty(array(event, { minLength: 40, maxLength: 160 }), async (events) => {
      const walk = new Walk();
      await walk.start();
      for (const one of events) await walk.meet(one);
      await walk.open(0);
      const facts = [...walk.facts.values()];
      expect(walk.owed()).toEqual([]);
      expect(walk.holds()).toEqual(await holdsAfter(facts, walk.phone.day));
      seen.kills += events.filter(({ kind }) => kind === "kill").length;
      seen.facts += facts.length;
      seen.evenings += facts.filter(({ kind }) => kind === "evening").length;
      seen.days += facts.filter(({ kind }) => kind === "my-day").length;
    }),
    { seed, numRuns, endOnFailure: true },
  );
  expect(seen.kills).toBeGreaterThan(400);
  expect(seen.facts).toBeGreaterThan(800);
  expect(seen.evenings).toBeGreaterThan(50);
  expect(seen.days).toBeGreaterThan(50);
}, 60_000);

interface Tab {
  readonly talk: DailyTalk;
  texts: TalkTexts;
  /** What stands on its screen, which can be old. */
  moment: Moment | undefined;
}

class Walk {
  readonly phone = new TalkPhone();
  /** Every fact that a stored record owed, by its id. */
  readonly facts = new Map<number, Fact>();
  private readonly tabs: Tab[] = [];
  private writesLeft = Infinity;
  private chance = 0;

  async start(): Promise<void> {
    await this.open(0);
    await this.open(1);
  }

  async meet(one: Event): Promise<void> {
    if (one.kind === "night") {
      const next = new Date(Date.parse(this.phone.day) + one.days * 86_400_000);
      this.phone.day = next.toISOString().slice(0, 10);
      return;
    }
    if (one.kind === "look") {
      this.look(this.tabAt(one.tab));
      return;
    }
    if (one.kind === "tap") {
      await this.tap(this.tabAt(one.tab), one.move);
      return;
    }
    this.writesLeft = one.writes;
    try {
      await this.tap(this.tabAt(one.tab), one.move);
    } catch {
      this.writesLeft = 0;
    }
    this.writesLeft = Infinity;
    await this.open(one.tab);
  }

  /** The app opens, as after a crash: it reads what is stored, and writes what is still owed. */
  async open(at: 0 | 1): Promise<void> {
    const talk = this.phone.open(this.openStorage);
    const texts = await this.phone.textsOf(talk);
    const opened = { talk, texts, moment: undefined };
    this.tabs[at] = opened;
    this.change(opened, (before) => before);
    this.look(opened);
  }

  owed(): readonly Fact[] {
    return this.tabAt(0).talk.store.read().owed;
  }

  holds() {
    return whatIsKept(this.phone.open());
  }

  private tabAt(at: 0 | 1): Tab {
    const found = this.tabs[at];
    if (found === undefined) throw new RangeError("This tab is not open.");
    return found;
  }

  private async tap(one: Tab, which: number): Promise<void> {
    const { moment, talk } = one;
    if (moment === undefined || moment.kind === "done") {
      const { phone } = this;
      const learner = phone.learner(talk);
      if (!hasLinesFor(one.texts, talk.store.read(), learner))
        one.texts = await phone.textsOf(talk);
      const start = moment !== undefined && which % 2 === 1 ? startOneMore : startEvening;
      const world = talkWorld(one.texts, learner, undefined);
      const minutes = ([1, 3, 6] as const)[which % 3] ?? 3;
      this.change(one, (before) => start({ record: before, world, minutes, random: this.random }));
    } else {
      const moves = movesIn(moment);
      const chosen = moves[which % moves.length];
      if (chosen === undefined) throw new RangeError(`Nothing can be done in ${moment.kind}.`);
      this.change(one, (before) => afterMove(before, chosen, talk.diary.today()));
    }
    this.look(one);
  }

  private change({ talk, texts }: Tab, next: (before: TalkRecord) => TalkRecord): void {
    changeTalk({ dailyTalk: talk, texts, learner: this.phone.learner(talk) }, next);
  }

  private look(one: Tab): void {
    one.moment = momentNow(one.talk.store.read());
  }

  private note(text: string): void {
    for (const fact of parseTalkRecord(text).owed) {
      const known = this.facts.get(fact.id);
      if (known === undefined) this.facts.set(fact.id, fact);
      else expectSame(fact, known);
    }
  }

  private readonly random = (): number => {
    this.chance = (this.chance + 0.37) % 1;
    return this.chance;
  };

  /** A killed app writes nothing more. What it wrote before stays. */
  private readonly openStorage = (): AreaStorage => {
    const storage = this.phone.openStorage();
    return {
      ...storage,
      setItem: (key, value) => {
        if (this.writesLeft <= 0) return;
        this.writesLeft -= 1;
        storage.setItem(key, value);
        if (key === talkRecordKey) this.note(value);
      },
      removeItem: (key) => {
        if (this.writesLeft <= 0) return;
        this.writesLeft -= 1;
        storage.removeItem(key);
      },
    };
  };
}

async function holdsAfter(facts: readonly Fact[], today: string) {
  const phone = new TalkPhone();
  phone.day = today;
  const talk = phone.open();
  const owed = facts.toSorted((one, other) => one.id - other.id);
  const before = { ...talk.store.read(), owed };
  const learner = phone.learner(talk);
  phone.local.set(talkRecordKey, JSON.stringify(before));
  const texts = await phone.textsOf(talk);
  changeTalk({ dailyTalk: talk, texts, learner }, (now) => now);
  return whatIsKept(talk);
}

function whatIsKept({ lineMemory, talksDone, diary }: DailyTalk) {
  const lines = lineMemory.read();
  return {
    lines: lines.asked().map((one) => ({ ...one, ...lines.knownLine(one.id) })),
    nextEvening: talksDone.nextEvening(),
    held: talksDone.talksHeld(),
    days: diary.read().entries.map(({ toldAt: _at, id: _id, ...told }) => told),
  };
}

function expectSame(fact: Fact, known: Fact): void {
  expect(fact).toEqual(known);
}

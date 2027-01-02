import type { MemoryBank } from "@streetthai/db";
import { parseDeviceRecord, type HeldEntry } from "@streetthai/progress";
import { array, assert, asyncProperty, constantFrom, oneof, record } from "fast-check";
import { expect } from "vitest";
import { createHttpBillingApiClient } from "../src/billing/api-client.ts";
import {
  createSessionStore,
  sessionKey,
  type LearnerSession,
} from "../src/billing/session-store.ts";
import { missedKey, createMissedStore } from "../src/features/answer-drill/missed-store.ts";
import { parseMissed } from "../src/features/answer-drill/missed-store.parse.ts";
import { keptLines, lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { dayKeyPrefix } from "../src/features/days/diary-keys.ts";
import { createDiary } from "../src/features/days/diary.ts";
import { parsePlaces } from "../src/features/topics/places.parse.ts";
import { createPlaceStore, placesKey } from "../src/features/topics/places.ts";
import {
  areaKey,
  createArea,
  endedKey,
  endForeignSession,
  guestsFirstKey,
  isVouched,
  offeredToKey,
  onlyOwnerKey,
  ownerKey,
  removedKey,
  storageBehind,
} from "../src/lib/area.ts";
import { enterArea, leaveArea, type SharedBrowser } from "../src/lib/area-owners.ts";
import { endAndHide, endedAreas, followEnd, startEmpty } from "../src/lib/ended-area.ts";
import { recordKey } from "../src/sync/area-record.ts";
import { createSync } from "../src/sync/create-sync.ts";
import { notedUntil } from "../src/sync/days-of-areas.ts";
import type { OldDatabase } from "../src/sync/delete-old-areas.ts";
import { dayTold } from "./diary-samples.ts";
import { fakeLocks } from "./exchange-walks.ts";
import { mapStorage } from "./map-storage.ts";
import { ProgressServer } from "./progress-server.ts";

const today = "2026-12-27";
const people = ["ann", "bo"] as const;
type Person = (typeof people)[number];
type Actor = Person | "guest";

/**
 * One browser that two people and a guest use, in a tab with this version and one from before the areas. It knows who
 * really learned what: phrases that were opened, lines that were checked, answers that were missed, and days that were
 * told. The saves have walks of their own.
 */
export class Household {
  readonly local = new Map<string, string>();
  readonly all = mapStorage(this.local);
  readonly servers = { ann: new ProgressServer(), bo: new ProgressServer() };
  /** Everything that any tab has sent: the address, the headers and the body of each request. */
  readonly sent: string[] = [];
  readonly author = new Map<string, Actor>();
  readonly givenUp = new Set<string>();
  /**
   * What was learned in a tab from before the areas, or in an area that got its owner from such a tab, without a record.
   * Only that owner is asked about it, because nobody can know who learned it.
   */
  readonly unknowable = new Set<string>();
  /** Such a tab remembers what two people learned in it, and can write both back: `IsMixed` in `AccountAreas.tla`. */
  readonly #inOldTab = new Set<string>();
  /**
   * What somebody learned while the app knew that everything in the area was theirs, and what they have not said no to: a
   * question is about everything that is new in an area together.
   */
  readonly #knownOf = new Map<string, Person>();
  /** A tab from before the areas ends a session without a word, so the phrases of the owner stay in sight. */
  #isLeftInSight = false;
  #mustLoad = false;
  readonly faults: string[] = [];
  readonly #tokens = new Map<string, Person>();
  readonly #locks = fakeLocks();
  /** The old tab remembers the first area as it was when somebody used the tab last. */
  readonly #oldPlaces = createPlaceStore(() => this.all);
  hasSignal = true;
  canRead = true;
  asked = 0;
  #names = 0;
  #lastOpened = "";
  tab = this.#load();

  #load() {
    const area = createArea(() => this.all);
    const session = createSessionStore(area.openStorage());
    endForeignSession(area, session);
    const request = this.#locks.request;
    const inTurn = async (work: () => Promise<void>) => {
      await request("area", work);
    };
    const browser: SharedBrowser = {
      area,
      openAll: () => this.all,
      inTurn,
      newName: () => `walk-${(this.#names += 1)}`,
      loadAnew: () => {
        this.#mustLoad = true;
      },
    };
    const places = createPlaceStore(area.openStorage);
    const missed = createMissedStore(area.openStorage);
    const lines = createLineMemory(area.openStorage, {
      read: () => new Map(),
      today: () => today,
      daysAway: () => undefined,
    });
    const diary = createDiary(area.openStorage, { now: () => new Date(`${today}T19:00:00`) });
    const openDatabase = async (name: string): Promise<OldDatabase> => {
      this.#lastOpened = name;
      return { memoryBank: emptyBank, close: async () => {} };
    };
    const sync = createSync({
      browser,
      session,
      openDb: async () => {
        if (!this.canRead) throw new Error("the saved phrases cannot be read");
        return { memoryBank: emptyBank };
      },
      openDatabase,
      deleteDatabase: async () => {},
      emptyDatabase: async () => {},
      copyPass: async () => {},
      openLocks: () => ({ request, query: async () => ({}) }),
      fetch: async (address, init) => {
        const headers = new Headers(init?.headers);
        this.sent.push([String(address), ...headers, String(init?.body)].join("\n"));
        return this.#answer(headers.get("authorization") ?? "", String(init?.body));
      },
      sleep: () => new Promise(() => {}),
      surroundings: { onSight: () => {}, onSignal: () => {}, onTap: () => {} },
      now: () => 0,
      today: () => today,
      newId: () => `id-${(this.#names += 1)}`,
      onNews: places.refresh,
    });
    const billing = createHttpBillingApiClient({
      fetch: async (_, init) =>
        this.#answer(new Headers(init?.headers).get("authorization") ?? "", ""),
      session,
      sharedBrowser: {
        ...browser,
        endSession: (token) => endAndHide(browser, session, token, sync.noteLast),
      },
    });
    return { area, session, browser, places, missed, lines, diary, sync, billing };
  }

  #answer(authorization: string, body: string): Response {
    if (!this.hasSignal) throw new TypeError("offline");
    const person = this.#tokens.get(authorization.replace("Bearer ", ""));
    if (person === undefined) return sessionUnknown();
    const answer = this.servers[person].answer(JSON.parse(body), today);
    const { version, entries, others, refused, isFull } = answer;
    return Response.json({
      version,
      entries: [...entries.values()],
      others: [...others.values()],
      refused,
      isFull,
    });
  }

  /** A start of the app, with everything that it does by itself. It can lead to another one, as after a session has ended. */
  async start(): Promise<void> {
    do {
      this.#mustLoad = false;
      this.tab = this.#load();
      await followEnd(this.tab.browser, this.tab.session);
      await this.tab.sync.start();
    } while (this.#mustLoad);
  }

  /** A tab that finds that its area is hidden loads anew by itself. */
  async loadWhenAsked(): Promise<void> {
    if (this.#mustLoad) await this.start();
  }

  #newSession(person: Person): LearnerSession {
    const token = `token-${(this.#names += 1)}`;
    this.#tokens.set(token, person);
    return { learnerId: `id-of-${person}`, email: person, token };
  }

  #learn(actor: Actor, signedIn: string | undefined, what = "phrase"): string {
    const id = `${what}-${this.author.size}`;
    this.author.set(id, people.find((person) => person === signedIn) ?? actor);
    return id;
  }

  #learnHere(actor: Actor, what?: string): string {
    const storage = this.tab.area.openStorage();
    const signedIn = this.tab.session.read();
    const id = this.#learn(actor, signedIn?.email, what);
    const person = people.find((one) => one === signedIn?.email);
    const isTheirs = storage.getItem(ownerKey) === signedIn?.learnerId;
    if (person !== undefined && isTheirs && isVouched(storage, signedIn?.token ?? ""))
      this.#knownOf.set(id, person);
    return id;
  }

  readonly steps: Readonly<Record<string, (actor: Actor) => Promise<void>>> = {
    learn: async (actor) => {
      this.tab.places.open({ id: this.#learnHere(actor) });
    },
    "learn in the old tab": async (actor) => {
      const signedIn = JSON.parse(this.local.get(sessionKey) ?? "{}").email;
      const id = this.#learn(actor, signedIn);
      this.unknowable.add(id);
      this.#inOldTab.add(id);
      this.#oldPlaces.open({ id });
    },
    "miss an answer": async (actor) => {
      this.tab.missed.record(this.#learnHere(actor, "answer"), "x", false);
    },
    "be checked on a line": async (actor) => {
      this.tab.lines.record(this.#learnHere(actor, "line"), "passed");
    },
    "tell a day": async (actor) => {
      this.tab.diary.tell(dayTold(today, { line: this.#learnHere(actor, "day") }));
    },
    "sign in": async (actor) => {
      if (actor === "guest" || this.tab.session.read() !== null || !this.hasSignal) return;
      const { browser, session } = this.tab;
      await enterArea(browser, session, this.#newSession(actor));
      await this.start();
    },
    "sign in in the old tab": async (actor) => {
      if (actor === "guest" || this.local.has(sessionKey) || !this.hasSignal) return;
      this.local.set(sessionKey, JSON.stringify(this.#newSession(actor)));
      this.#isLeftInSight = true;
    },
    "sign out": async () => {
      const { browser, session, sync } = this.tab;
      const signedIn = session.read();
      if (signedIn === null) return;
      await sync.sendLast();
      await leaveArea(browser, signedIn);
      session.write(null);
      await this.start();
    },
    "sign out in the old tab": async () => {
      const noted = parseDeviceRecord(this.local.get(recordKey) ?? null)?.entries.values() ?? [];
      const ids = new Set([...noted].flatMap((entry) => ("id" in entry ? entry.id : [])));
      for (const id of this.#idsIn("")) if (!ids.has(id)) this.#knownOf.delete(id);
      this.local.delete(sessionKey);
      this.#isLeftInSight = true;
    },
    "the session ends": async () => {
      const token = this.tab.session.read()?.token;
      if (token !== undefined) this.#tokens.delete(token);
      await this.start();
    },
    "the Pass hears that the session has ended": async () => {
      const token = this.tab.session.read()?.token;
      if (token === undefined || !this.hasSignal) return;
      this.#tokens.delete(token);
      await this.tab.billing.getLearnerEntitlement().catch(() => undefined);
    },
    "the session ends and nothing can be noted": async (actor) => {
      this.canRead = false;
      await this.steps["the Pass hears that the session has ended"]?.(actor);
      this.canRead = true;
    },
    "start empty": async () => {
      if (this.tab.session.read() !== null) return;
      await this.tab.sync.left.leave();
      startEmpty(this.all);
      await this.start();
    },
    remove: async () => {
      const prefix = endedAreas(this.all)[0] ?? this.all.getItem(areaKey) ?? "";
      const others = endedAreas(this.all).filter((one) => one !== prefix);
      const ids = this.#idsIn(prefix);
      await this.tab.sync.left.remove(prefix);
      if (this.all.getItem(prefix + removedKey) !== null)
        for (const id of ids) this.givenUp.add(id);
      if (others.some((one) => this.all.getItem(one + removedKey) !== null))
        throw new Error("the removal took the progress of another account too");
      await this.start();
    },
    answer: async () => {
      const signedIn = this.tab.session.read();
      const person = people.find((one) => one === signedIn?.email);
      const question = await this.tab.sync.findUnclaimed();
      if (person === undefined || signedIn === null) return;
      if (question === undefined) {
        await this.#expectNothingHiddenFrom(person, signedIn.token);
        return;
      }
      this.asked += 1;
      const isInPlace = !isVouched(this.tab.area.openStorage(), signedIn.token);
      const prefix = isInPlace ? this.tab.area.prefix() : prefixOf(this.#lastOpened);
      const unknown = this.#idsIn(prefix).filter((id) => !this.#heldBy(person).includes(id));
      for (const other of people.filter((one) => one !== person)) {
        const known = unknown.filter(
          (id) =>
            !this.#inOldTab.has(id) &&
            (this.#heldBy(other).includes(id) || this.#knownOf.get(id) === other),
        );
        this.#blame(`${person} is asked about what ${other} has learned`, known);
      }
      const isTheirs = unknown.every((id) => this.author.get(id) === person);
      try {
        await (isTheirs ? question.yes() : question.no());
      } catch (error) {
        if (this.tab.session.read()?.token === signedIn.token) throw error;
        await this.start();
        return;
      }
      if (!isTheirs) for (const id of unknown) this.#knownOf.delete(id);
      await this.start();
    },
    "the signal goes": async () => {
      this.hasSignal = false;
    },
    "the signal comes": async () => {
      this.hasSignal = true;
      await this.tab.sync.sendLast();
    },
    start: () => this.start(),
  };

  /**
   * Whoever is not asked finds what they learned here in their account, or in Settings after a no. It holds while they
   * are signed in in their own area. The session that an old tab leaves in the area of somebody else ends at the next load.
   */
  async #expectNothingHiddenFrom(person: Person, token: string): Promise<void> {
    const offered = await this.tab.sync.findAllUnclaimed();
    const { area, session } = this.tab;
    const isTheirs = area.openStorage().getItem(ownerKey) === `id-of-${person}`;
    if (!isTheirs || session.read()?.token !== token) return;
    const known = new Set([
      ...this.#heldBy(person),
      ...this.#idsIn(this.tab.area.prefix()),
      ...offered.flatMap(({ found }) => found.phrases),
      ...this.unknowable,
      ...this.givenUp,
    ]);
    const hidden = [...this.author].flatMap(([id, author]) =>
      author === person && !/^(?:answer|day)-/.test(id) && !known.has(id) ? id : [],
    );
    this.#blame(`${person} is not asked about what they learned`, hidden);
  }

  #idsIn(prefix: string): readonly string[] {
    const storage = storageBehind(this.all, prefix);
    const missed = parseMissed(storage.getItem(missedKey)) ?? [];
    return [
      ...(parsePlaces(storage.getItem(placesKey))?.opened ?? []),
      ...missed.map(([phraseId]) => phraseId),
      ...keptLines(storage.getItem(lineChecksKey)).keys(),
      ...this.#daysIn(prefix).map(({ id }) => id),
    ];
  }

  #daysIn(prefix: string) {
    const openStorage = () => storageBehind(this.all, prefix);
    const { entries } = createDiary(openStorage, { now: () => new Date(0) }).read();
    return entries.flatMap((entry) =>
      entry.kind === "day" && entry.line !== undefined
        ? { id: entry.line, isNoted: entry.toldAt <= notedUntil(openStorage()) }
        : [],
    );
  }

  #heldBy(person: Person): readonly string[] {
    return [...this.servers[person].account.entries.values()].flatMap((entry) =>
      entry.kind === "phrase" || entry.kind === "checks" ? entry.id : (missedIn(entry) ?? []),
    );
  }

  #blame(what: string, ids: readonly string[]): void {
    if (ids.length > 0) this.faults.push(`${what}: ${ids.join()}`);
  }

  /** What must be true once the app has started again and nothing is on its way. */
  async checkAtRest(): Promise<void> {
    for (let turn = 0; turn < 3; turn += 1) {
      await new Promise((resolve) => setImmediate(resolve));
      await this.start();
    }
    this.check();
    this.#checkNobodySees(true);
  }

  /** What must be true after every step. */
  check(): void {
    for (const person of people) {
      const foreign = this.#heldBy(person).filter((id) => this.author.get(id) !== person);
      this.#blame(`${person} has what somebody else learned`, foreign);
    }
    this.#checkNobodySees();
    const prefixes = new Set(
      [...this.local.keys()].flatMap((key) =>
        [placesKey, missedKey, lineChecksKey, dayKeyPrefix].flatMap((name) => {
          const start = key.indexOf(name);
          return start === -1 ? [] : key.slice(0, start);
        }),
      ),
    );
    for (const prefix of prefixes)
      if (this.#isOnlyOfOwner(prefix))
        for (const id of this.#idsIn(prefix)) this.unknowable.add(id);
    const kept = new Set([...people.flatMap((one) => this.#heldBy(one)), ...this.givenUp]);
    for (const prefix of prefixes)
      for (const id of this.#idsIn(prefix)) if (this.#isInReach(prefix, id)) kept.add(id);
    const lost = [...this.author.keys()].filter((id) => !kept.has(id));
    this.#blame("lost", lost);
  }

  /**
   * Whoever opens the app without a sign-in sees nothing that is known to be of an account. An area with the mark of an end
   * is hidden a moment later, and at the latest by the next start.
   */
  #checkNobodySees(isAfterStart = false): void {
    const current = this.all.getItem(areaKey) ?? "";
    const isSignedIn = this.all.getItem(current + sessionKey) !== null;
    if (isSignedIn || (current === "" && this.#isLeftInSight)) return;
    if (!isAfterStart && this.all.getItem(current + endedKey) !== null) return;
    const seen = this.#idsIn(current).filter((id) => this.#knownOf.has(id));
    this.#blame("in sight without a sign-in", seen);
  }

  /** Whether nothing says what the owner had learned: they are from an old tab, or something could not be noted. */
  #isOnlyOfOwner(prefix: string): boolean {
    const [owner, ...notes] = [ownerKey, recordKey, guestsFirstKey].map((key) =>
      this.all.getItem(prefix + key),
    );
    if (this.all.getItem(prefix + onlyOwnerKey) !== null) return true;
    return owner !== null && notes.every((note) => note === null);
  }

  /** Whether whoever learned it finds it on the screen or after a sign-in, also with a question. */
  #isInReach(prefix: string, id: string): boolean {
    const storage = storageBehind(this.all, prefix);
    const author = this.author.get(id);
    if (this.unknowable.has(id) || author === "guest") return true;
    if (storage.getItem(removedKey) !== null) return false;
    const owner = storage.getItem(ownerKey) ?? storage.getItem(offeredToKey);
    if (owner === null || owner === `id-of-${author}`) return true;
    if (this.#daysIn(prefix).some((day) => day.id === id && !day.isNoted)) return true;
    if (id.startsWith("day-")) return false;
    const known = parseDeviceRecord(storage.getItem(recordKey))?.entries.values() ?? [];
    return ![...known].some((entry) => "id" in entry && entry.id === id);
  }

  get sentToBoth(): boolean {
    return people.every((person) => this.#heldBy(person).length > 0);
  }
}

/** What our server says about a session that it does not know. */
const sessionUnknown = () =>
  Response.json(
    { error: { code: "session-ended", message: "This session has ended." } },
    { status: 401 },
  );

function missedIn(entry: HeldEntry): string | undefined {
  if (entry.kind !== "choice" || entry.value !== "yes") return undefined;
  return /^misheard:(.+):x$/.exec(entry.id)?.[1];
}

const emptyBank: MemoryBank = {
  preload: async () => {},
  phrases: () => [],
  subscribe: () => () => {},
  save: async (id) => ({ id, savedAt: today }),
  documents: async () => [],
  change: async () => {},
  remove: async () => {},
  restore: async () => {},
  close: async () => {},
};

function prefixOf(databaseName: string): string {
  const name = databaseName.replace(/^streetthai-?/, "");
  return name === "" ? "" : `${name}:`;
}

export interface HouseholdStep {
  readonly what: string;
  readonly actor: Actor;
  /** The next step comes at once, while the app still works on this one. */
  readonly isHurried?: boolean;
}

/** Plays these steps, and looks after each one whether anything was lost or went to somebody else. */
export async function playInOneBrowser(steps: readonly HouseholdStep[]) {
  const household = new Household();
  await household.start();
  for (const { what, actor, isHurried } of steps) {
    await household.steps[what]?.(actor);
    await household.loadWhenAsked();
    if (isHurried !== true) await new Promise((resolve) => setImmediate(resolve));
    household.check();
    expect(household.faults.join("; "), `after ${what}`).toBe("");
  }
  await household.checkAtRest();
  expect(household.faults.join("; "), "at rest").toBe("");
  return { questions: household.asked, bothServed: household.sentToBoth };
}

/**
 * Random days in one browser. What somebody learns while another person is signed in counts as theirs. Whoever is asked answers truthfully. No
 * account ever holds what somebody else learned, nobody is asked about what is known to be of another one, and nothing is lost.
 * Answers how much of it happened.
 */
export async function walkOneHousehold(numRuns: number, seed: number) {
  const seen = { questions: 0, bothServed: 0 };
  const actor = constantFrom<Actor>("ann", "ann", "bo", "bo", "guest");
  const isHurried = constantFrom(false, false, true);
  const anything = constantFrom(...Object.keys(new Household().steps), "the signal comes");
  const step = record({ what: anything, actor, isHurried }).map((one) => [one]);
  const visit = record({
    actor,
    first: constantFrom("sign in", "sign in", "sign in in the old tab"),
    second: constantFrom(
      "learn",
      "be checked on a line",
      "tell a day",
      "miss an answer",
      "answer",
      "answer",
    ),
    end: constantFrom(
      "start",
      "sign out",
      "sign out in the old tab",
      "the session ends",
      "the Pass hears that the session has ended",
      "the session ends and nothing can be noted",
    ),
    isHurried,
  }).map(({ actor: one, first, second, end, isHurried: hurried }) =>
    [first, second, "learn", end].map((what) => ({ what, actor: one, isHurried: hurried })),
  );
  const days = array(oneof(step, visit), { minLength: 4, maxLength: 16, size: "max" });
  await assert(
    asyncProperty(days, async (parts) => {
      const { questions, bothServed } = await playInOneBrowser(parts.flat());
      seen.questions += questions;
      if (bothServed) seen.bothServed += 1;
    }),
    { numRuns, seed },
  );
  return seen;
}

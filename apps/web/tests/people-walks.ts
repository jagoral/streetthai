import type { MemoryBank } from "@streetthai/db";
import { array, assert, asyncProperty, constantFrom, oneof, record } from "fast-check";
import { expect } from "vitest";
import {
  createSessionStore,
  sessionKey,
  type LearnerSession,
} from "../src/billing/session-store.ts";
import { parsePlaces } from "../src/features/topics/places.parse.ts";
import { createPlaceStore, placesKey } from "../src/features/topics/places.ts";
import {
  areaKey,
  createArea,
  endForeignSession,
  ownerKey,
  storageBehind,
} from "../src/lib/area.ts";
import { enterArea, leaveArea, type SharedBrowser } from "../src/lib/area-owners.ts";
import { createSync } from "../src/sync/create-sync.ts";
import type { OldDatabase } from "../src/sync/delete-old-areas.ts";
import { fakeLocks } from "./exchange-walks.ts";
import { mapStorage } from "./map-storage.ts";
import { ProgressServer } from "./progress-server.ts";

const today = "2026-12-27";
const people = ["ann", "bo"] as const;
type Person = (typeof people)[number];
type Actor = Person | "guest";

/**
 * One browser that two people and a guest use, in a tab with this version and one from before the areas. It knows who
 * really learned what. The phrases are only opened, because the saves have walks of their own.
 */
class Household {
  readonly local = new Map<string, string>();
  readonly all = mapStorage(this.local);
  readonly servers = { ann: new ProgressServer(), bo: new ProgressServer() };
  readonly author = new Map<string, Actor>();
  readonly givenUp = new Set<string>();
  readonly faults: string[] = [];
  readonly #tokens = new Map<string, Person>();
  readonly #locks = fakeLocks();
  /** The old tab remembers the first area as it was when somebody used the tab last. */
  readonly #oldPlaces = createPlaceStore(() => this.all);
  hasSignal = true;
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
      loadAnew: () => {},
    };
    const places = createPlaceStore(area.openStorage);
    const openDatabase = async (name: string): Promise<OldDatabase> => {
      this.#lastOpened = name;
      return { memoryBank: emptyBank, close: async () => {} };
    };
    const sync = createSync({
      browser,
      session,
      openDb: async () => ({ memoryBank: emptyBank }),
      openDatabase,
      deleteDatabase: async () => {},
      emptyDatabase: async () => {},
      openLocks: () => ({ request, query: async () => ({}) }),
      fetch: async (_, init) =>
        this.#answer(new Headers(init?.headers).get("authorization") ?? "", String(init?.body)),
      sleep: () => new Promise(() => {}),
      surroundings: { onSight: () => {}, onSignal: () => {}, onArrival: () => {} },
      now: () => 0,
      today: () => today,
      newId: () => `id-${(this.#names += 1)}`,
      onNews: places.refresh,
    });
    return { area, session, browser, places, sync };
  }

  #answer(authorization: string, body: string): Response {
    if (!this.hasSignal) throw new TypeError("offline");
    const person = this.#tokens.get(authorization.replace("Bearer ", ""));
    if (person === undefined) return new Response(null, { status: 401 });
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

  /** A start of the app, with everything that it does by itself. */
  async start(): Promise<void> {
    this.tab = this.#load();
    await this.tab.sync.start();
  }

  #newSession(person: Person): LearnerSession {
    const token = `token-${(this.#names += 1)}`;
    this.#tokens.set(token, person);
    return { learnerId: `id-of-${person}`, email: person, token };
  }

  #learn(actor: Actor, signedIn: string | undefined): string {
    const id = `phrase-${this.author.size}`;
    this.author.set(id, people.find((person) => person === signedIn) ?? actor);
    return id;
  }

  readonly steps: Readonly<Record<string, (actor: Actor) => Promise<void>>> = {
    learn: async (actor) => {
      this.tab.places.open({ id: this.#learn(actor, this.tab.session.read()?.email) });
    },
    "learn in the old tab": async (actor) => {
      const signedIn = JSON.parse(this.local.get(sessionKey) ?? "{}").email;
      this.#oldPlaces.open({ id: this.#learn(actor, signedIn) });
    },
    "sign in": async (actor) => {
      if (actor === "guest" || this.tab.session.read() !== null || !this.hasSignal) return;
      const { browser, session } = this.tab;
      const isFirst = !this.local.has(areaKey) && !this.local.has(ownerKey);
      await enterArea(browser, session, this.#newSession(actor));
      if (isFirst) for (const id of this.#idsIn("")) this.author.set(id, actor);
      await this.start();
    },
    "sign in in the old tab": async (actor) => {
      if (actor === "guest" || this.local.has(sessionKey) || !this.hasSignal) return;
      this.local.set(sessionKey, JSON.stringify(this.#newSession(actor)));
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
      this.local.delete(sessionKey);
    },
    "the session ends": async () => {
      const token = this.tab.session.read()?.token;
      if (token !== undefined) this.#tokens.delete(token);
      await this.start();
    },
    "start empty": async () => {
      if (this.tab.session.read() !== null) return;
      await this.tab.sync.left.leave();
      await this.start();
    },
    remove: async () => {
      const before = this.#idsIn(this.all.getItem(areaKey) ?? "");
      const pointer = this.all.getItem(areaKey);
      await this.tab.sync.left.remove();
      if (this.all.getItem(areaKey) !== pointer) for (const id of before) this.givenUp.add(id);
      await this.start();
    },
    answer: async () => {
      const person = people.find((one) => one === this.tab.session.read()?.email);
      const question = await this.tab.sync.findUnclaimed();
      if (question === undefined || person === undefined) return;
      this.asked += 1;
      const prefix = question.isAmongOwn ? this.tab.area.prefix() : prefixOf(this.#lastOpened);
      const unknown = this.#idsIn(prefix).filter((id) => !this.#heldBy(person).includes(id));
      for (const other of people.filter((one) => one !== person)) {
        const known = unknown.filter((id) => this.#heldBy(other).includes(id));
        this.#blame(`${person} is asked about what ${other} has`, known);
      }
      const isTheirs = unknown.every((id) => this.author.get(id) === person);
      await (isTheirs ? question.yes() : question.no());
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

  #idsIn(prefix: string): readonly string[] {
    return parsePlaces(storageBehind(this.all, prefix).getItem(placesKey))?.opened ?? [];
  }

  #heldBy(person: Person): readonly string[] {
    return [...this.servers[person].account.entries.values()].flatMap((entry) =>
      entry.kind === "phrase" ? entry.id : [],
    );
  }

  #blame(what: string, ids: readonly string[]): void {
    if (ids.length > 0) this.faults.push(`${what}: ${ids.join()}`);
  }

  /** What must be true after every step. */
  check(): void {
    for (const person of people) {
      const foreign = this.#heldBy(person).filter((id) => this.author.get(id) !== person);
      this.#blame(`${person} has what somebody else learned`, foreign);
    }
    const prefixes = [...this.local.keys()]
      .filter((key) => key.endsWith(placesKey))
      .map((key) => key.slice(0, -placesKey.length));
    const kept = new Set([...people.flatMap((one) => this.#heldBy(one)), ...this.givenUp]);
    for (const prefix of prefixes) for (const id of this.#idsIn(prefix)) kept.add(id);
    const lost = [...this.author.keys()].filter((id) => !kept.has(id));
    this.#blame("lost", lost);
  }

  get sentToBoth(): boolean {
    return people.every((person) => this.#heldBy(person).length > 0);
  }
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
    if (isHurried !== true) await new Promise((resolve) => setImmediate(resolve));
    household.check();
    expect(household.faults.join("; "), `after ${what}`).toBe("");
  }
  return { questions: household.asked, bothServed: household.sentToBoth };
}

/**
 * Random days in one browser. What was learned before anybody signed in counts as learned by the first who does, and
 * what somebody learns while another person is signed in counts as theirs. Whoever is asked answers truthfully. No
 * account ever holds what somebody else learned, nobody is asked about what another account has, and nothing is lost.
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
    second: constantFrom("learn", "answer"),
    end: constantFrom("start", "sign out", "sign out in the old tab", "the session ends"),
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

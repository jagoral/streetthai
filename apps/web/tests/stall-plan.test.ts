import {
  createContentCatalog,
  stallOthers,
  stallPhrases,
  stallWishes,
  type ConversationCard,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { array, assert, constantFrom, double, property, record, subarray } from "fast-check";
import { describe, expect, test } from "vitest";
import { planVisit, type StallPlan, type StallTurn } from "../src/features/stall/stall-plan.ts";
import {
  countOf,
  stallRun,
  startStall,
  turnOf,
  type StallEvent,
  type StallRun,
} from "../src/features/stall/stall-run.ts";
import {
  createStallVisits,
  stallVisitKey,
  type LastVisit,
} from "../src/features/stall/stall-visits.ts";
import { areaKey, createArea } from "../src/lib/area.ts";
import { mapStorage } from "./map-storage.ts";

const talk = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
if (talk === undefined) throw new Error("the library has no talk at the stall");
const { lines, drinks } = talk;

const own = new Set<string>([...Object.values(stallPhrases), ...Object.values(stallWishes)]);
const everything = new Set<string>([...own, ...Object.values(stallOthers).flat()]);
const numbers = array(double({ min: 0, max: 1, maxExcluded: true, noNaN: true }), {
  minLength: 70,
  maxLength: 70,
});
const last: LastVisit = {
  visits: 1,
  drink: "A Thai iced tea",
  baht: 20,
  said: ["dish: thai-iced-tea"],
};
/** Any talk, with what the Learner decides in it. */
const talks = record({
  values: numbers,
  last: constantFrom(undefined, last),
  drink: constantFrom(...drinks.map(({ card }) => card.id)),
  wish: constantFrom(stallWishes.lessSweet, stallPhrases.toGo, stallWishes.noBag),
  pay: constantFrom(stallPhrases.askToPay, stallWishes.payCash),
  offer: constantFrom(stallWishes.yes, "no" as const),
});
const seeded = { seed: 20261227 };

describe("the plan of a talk", () => {
  test("every way to say a line is one of the choices, and at least one choice is wrong but for a drink or a wish", () => {
    assert(
      property(talks, (setup) => {
        for (const { turn, run } of played(setup).turns) {
          const ids = turn.choices.map(({ id }) => id);
          const isOpen = run.step === "order" || run.step === "wish";
          expect(new Set(ids).size).toBe(run.step === "order" ? 2 : 3);
          expect(turn.ways.map((way) => way.own.id).every((id) => ids.includes(id))).toBe(true);
          expect(turn.ways.length === ids.length).toBe(isOpen);
        }
      }),
      seeded,
    );
  });

  test("a phrase that the Learner did not meet is no choice, except one that the talk itself holds", () => {
    assert(
      property(talks, subarray([...everything]), (setup, met) => {
        const inTalk = new Set(Object.values(lines).map(({ id }) => id));
        const known = new Set([...met, ...drinks.map(({ card }) => card.id), ...inTalk]);
        const shown = played({ ...setup, met: new Set(met) }).turns.flatMap(
          ({ turn }) => turn.choices,
        );
        expect(shown.filter(({ id }) => !known.has(id))).toEqual([]);
      }),
      seeded,
    );
  });

  test("with enough phrases the only right one never stands out by its length when nothing else fixes the choices", () => {
    assert(
      property(talks, (setup) => {
        const { turns } = played(setup);
        for (const { turn } of turns.filter(({ run }) => ["price", "thanks"].includes(run.step))) {
          const [right] = turn.ways.map((way) => syllables(way.own));
          const others = turn.choices
            .filter(({ id }) => id !== turn.ways[0]?.own.id)
            .map(syllables);
          expect(Math.max(...others)).toBeGreaterThanOrEqual(right ?? 0);
          expect(Math.min(...others)).toBeLessThanOrEqual(right ?? 0);
        }
      }),
      seeded,
    );
  });

  test("the choices of a page stay where they are each time the page asks for them", () => {
    assert(
      property(talks, (setup) => {
        const { turns, plan: of } = played(setup);
        for (const { turn, run } of turns) expect(turnOf(of, run)).toEqual(turn);
      }),
      seeded,
    );
  });

  test.each([
    ["male", ["kráp"]],
    ["female", ["kâ", "ká"]],
  ] as const)("every choice of a %s Learner ends in %j", (voice, words) => {
    assert(
      property(talks, (setup) => {
        for (const card of played(setup).turns.flatMap(({ turn }) => turn.choices))
          expect(words).toContain(card.lines[voice].syllables.at(-1)?.soundSpelling);
      }),
      seeded,
    );
  });

  test("the first seller takes only cash, and the next talk has another price", () => {
    const later = new Set<boolean>();
    assert(
      property(numbers, (values) => {
        const first = plan({ values });
        const second = plan({ values, last });
        expect([first.isFirst, first.visits, first.takesCards]).toEqual([true, 1, false]);
        expect([second.isFirst, second.visits]).toEqual([false, 2]);
        expect(second.price.baht).not.toBe(last.baht);
        later.add(second.takesCards);
      }),
      seeded,
    );
    expect(later.size).toBe(2);
  });
});

describe("the talk", () => {
  test("comes to its end from every decision, over six lines, or seven after a card that the stall does not take", () => {
    assert(
      property(talks, (setup) => {
        const { run, plan: of } = played(setup);
        const isRefused = setup.pay === stallPhrases.askToPay && !of.takesCards;
        expect(run.page).toBe("paid");
        expect(run.said).toHaveLength(isRefused ? 7 : 6);
        expect(countOf(of, run).total).toBe(run.said.length);
        expect(run.story.pays).toBe(
          setup.pay === stallPhrases.askToPay && of.takesCards ? "by card" : "in cash",
        );
        expect([run.asked, run.understood]).toEqual(
          setup.pay === stallPhrases.askToPay ? [3, 3] : [2, 2],
        );
      }),
      seeded,
    );
  });

  test("the seller comes back to the wish, and asks about a receipt only where they take cards", () => {
    assert(
      property(talks, (setup) => {
        const { turns, plan: of } = played(setup);
        const asked = turns.find(({ run }) => run.step === "reply")?.turn.opens;
        const expected = {
          [stallWishes.lessSweet]: "Less sweet, right?",
          [stallPhrases.toGo]: "Would you like a bag?",
          [stallWishes.noBag]: of.takesCards
            ? "Would you like a receipt?"
            : "Would you like a bag?",
        }[setup.wish];
        expect(asked?.card.meaning).toBe(expected);
        expect(asked?.question?.options).toContain(asked?.question?.right);
      }),
      seeded,
    );
  });

  test("a later talk begins at the stall, and each line is said from memory first", () => {
    const later = plan({ last });
    const run = startStall(later);
    expect([run.page, run.isFromMemory]).toEqual(["find", true]);
    const open = stallRun(later, run, { type: "showed-choices" });
    expect(open.isFromMemory).toBe(false);
    const next = play(later, open, [
      { type: "chose-line", id: drinks[0].card.id },
      { type: "said-line" },
    ]);
    expect(next).toMatchObject({ step: "wish", isFromMemory: true });
  });

  test("asks from memory only for a line that the Learner has met or said here before", () => {
    const { turns } = played({
      last,
      met: new Set(["how-much"]),
      wish: "takeaway",
      offer: "yes-please",
    });
    const tried = turns.filter(({ run }) => run.isFromMemory).map(({ run }) => run.step);
    expect(tried).toEqual(["order", "price"]);
  });

  test("a wrong phrase is ruled out once and stays on the page of its line", () => {
    const { turns, plan: of } = played({});
    const run = turns.find((one) => one.run.step === "price")?.run ?? startStall(of);
    const wrong = turnOf(of, run).choices.find(({ id }) => id !== "how-much")?.id ?? "";
    const next = stallRun(of, run, { type: "chose-line", id: wrong });
    expect([next.page, next.ruledOut, next.opened]).toEqual(["find", [wrong], run.opened]);
    expect(stallRun(of, next, { type: "chose-line", id: wrong })).toBe(next);
  });

  test("a wrong answer counts and goes along to the next page, and a silent one counts nothing", () => {
    const { turns, plan: of } = played({});
    const price = turns.find((one) => one.run.step === "price")?.run ?? startStall(of);
    const listens = play(of, price, [
      { type: "chose-line", id: "how-much" },
      { type: "said-line" },
    ]);
    expect(listens.page).toBe("listen");
    const wrong = stallRun(of, listens, { type: "picked", option: "7 baht" });
    expect(wrong).toMatchObject({ page: "find", step: "pay", asked: 1, understood: 0 });
    expect(wrong.heard?.picked).toBe("7 baht");
    const silent = stallRun(of, listens, { type: "skipped" });
    expect(silent).toMatchObject({ page: "find", step: "pay", asked: 0 });
    expect(silent.heard?.picked).toBeUndefined();
  });

  test("an event of another page changes nothing", () => {
    const of = plan({});
    const run = startStall(of);
    const events: StallEvent[] = [
      { type: "showed-choices" },
      { type: "said-line" },
      { type: "skipped" },
      { type: "went-on" },
      { type: "picked", option: "20 baht" },
      { type: "chose-line", id: "takeaway" },
    ];
    for (const event of events) expect(stallRun(of, run, event)).toBe(run);
  });
});

describe("the last talk on the device", () => {
  const visit: LastVisit = { visits: 3, drink: "A mango smoothie", baht: 50, said: ["how-much"] };

  test("comes back after a reload", () => {
    const storage = mapStorage();
    const visits = createStallVisits(() => storage);
    expect(visits.last()).toBeUndefined();
    visits.finished(visit);
    expect(createStallVisits(() => storage).last()).toEqual(visit);
  });

  test("belongs to one account, and another one on the same device begins with its first talk", () => {
    const local = new Map<string, string>();
    const visitsIn = (area: string) => {
      local.set(areaKey, area);
      return createStallVisits(createArea(() => mapStorage(local)).openStorage);
    };
    visitsIn("area-ann:").finished(visit);
    expect(visitsIn("area-ben:").last()).toBeUndefined();
    expect(visitsIn("area-ann:").last()).toEqual(visit);
  });

  test("something else in its place counts as no talk", () => {
    const storage = mapStorage();
    for (const kept of ["{", "[]", '{"visits":0}', '{"visits":"2"}']) {
      storage.setItem(stallVisitKey, kept);
      expect(createStallVisits(() => storage).last()).toBeUndefined();
    }
  });

  test("lasts until the app reloads when the browser blocks the storage", () => {
    const visits = createStallVisits(() => {
      throw new Error("blocked");
    });
    visits.finished(visit);
    expect(visits.last()).toEqual(visit);
  });
});

interface PlanSetup {
  readonly values?: readonly number[];
  readonly met?: ReadonlySet<string>;
  readonly last?: LastVisit | undefined;
}

interface Decisions extends PlanSetup {
  readonly drink?: string;
  readonly wish?: string;
  readonly pay?: string;
  readonly offer?: string;
}

interface Played {
  readonly plan: StallPlan;
  readonly run: StallRun;
  /** Each page where the Learner found or decided a line. */
  readonly turns: readonly PlayedTurn[];
}

interface PlayedTurn {
  readonly turn: StallTurn;
  readonly run: StallRun;
}

function plan({ values = [0.5], met = everything, last: before }: PlanSetup): StallPlan {
  if (talk === undefined) throw new Error("the library has no talk at the stall");
  let at = 0;
  const random = () => values[at++ % values.length] ?? 0;
  return planVisit({ talk, met, last: before, random });
}

function play(of: StallPlan, run: StallRun, events: readonly StallEvent[]): StallRun {
  return events.reduce((before, event) => stallRun(of, before, event), run);
}

/** Plays a talk to its end with these decisions, and does the right thing on every other page. */
function played({ drink, wish, pay, offer, ...setup }: Decisions): Played {
  const of = plan(setup);
  const wants = [drink, wish, pay, offer];
  const turns: PlayedTurn[] = [];
  let run = startStall(of);
  for (let step = 0; step < 60 && run.page !== "paid"; step += 1) {
    if (run.page === "find") turns.push({ turn: turnOf(of, run), run });
    run = stallRun(of, run, nextEvent(of, run, wants));
  }
  return { plan: of, run, turns };
}

function nextEvent(
  of: StallPlan,
  run: StallRun,
  wants: readonly (string | undefined)[],
): StallEvent {
  switch (run.page) {
    case "prices":
      return { type: "went-to-stall" };
    case "find": {
      const { ways } = turnOf(of, run);
      const way = ways.find((one) => wants.includes(one.own.id)) ?? ways.at(-1);
      return { type: "chose-line", id: way?.own.id ?? "" };
    }
    case "say":
      return { type: "said-line" };
    case "listen":
      return { type: "picked", option: run.listensTo?.question?.right ?? "" };
    case "reply":
    case "paid":
      return { type: "went-on" };
  }
}

function syllables({ lines: spoken }: ConversationCard): number {
  return spoken.male.syllables.length;
}

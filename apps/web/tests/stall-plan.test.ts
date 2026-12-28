import {
  createContentCatalog,
  stallChat,
  stallOthers,
  stallCountries,
  stallPhrases,
  stallWishes,
  type ConversationCard,
  type StallTalk,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { array, assert, constantFrom, double, property, record, subarray } from "fast-check";
import { describe, expect, test } from "vitest";
import {
  planVisit,
  priceOf,
  type StallPlan,
  type StallTurn,
} from "../src/features/stall/stall-plan.ts";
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
import { leaveArea } from "../src/lib/area-owners.ts";
import { mapStorage } from "./map-storage.ts";

const talk = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
if (talk === undefined) throw new Error("the library has no talk at the stall");
const { lines, drinks, countries } = talk;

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
  last: constantFrom(undefined, last, { ...last, visits: 2 }),
  countryId: constantFrom(undefined, "from-germany"),
  chat: constantFrom(...Object.values(stallChat)),
  drink: constantFrom(...drinks.map(({ card }) => card.id)),
  wish: constantFrom(stallWishes.lessSweet, stallPhrases.toGo, stallWishes.noBag),
  pay: constantFrom(stallPhrases.askToPay, stallWishes.payCash),
  offer: constantFrom(stallWishes.yes, "no" as const),
});
const seeded = { seed: 20261227 };

describe("the plan of a talk", () => {
  test("every way to say a line is one of the choices, and one choice is wrong wherever the Learner is not free to say all", () => {
    assert(
      property(talks, (setup) => {
        for (const { turn, run } of played(setup).turns) {
          const ids = turn.choices.map(({ id }) => id);
          const isOpen =
            ["order", "wish", "chat", "pay"].includes(run.step) ||
            (run.step === "country" && setup.countryId === undefined);
          expect(new Set(ids).size).toBe(
            ["order", "reorder", "like", "pay"].includes(run.step) ? 2 : 3,
          );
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
        const known = new Set([
          ...met,
          ...[...drinks.map(({ card }) => card), ...countries].map(({ id }) => id),
          ...inTalk,
        ]);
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

  test("the first seller takes only cash, and a later one sometimes takes cards", () => {
    const later = new Set<boolean>();
    assert(
      property(numbers, (values) => {
        const first = plan({ values });
        const second = plan({ values, last });
        expect([first.isFirst, first.visits, first.takesCards]).toEqual([true, 1, false]);
        expect([second.isFirst, second.visits]).toEqual([false, 2]);
        later.add(second.takesCards);
      }),
      seeded,
    );
    expect(later.size).toBe(2);
  });
});

describe("the talk", () => {
  test("a drink costs what fits it, and something else than the last one while it has another price", () => {
    const costs = new Set<string>();
    assert(
      property(talks, constantFrom(20, 30, 50, 100), (setup, baht) => {
        const { run, plan: of } = played({ ...setup, last: { ...last, baht } });
        const price = priceOf(of, run.story).baht;
        const { drink } = run.story;
        const others = talk.prices.filter(
          (one) => one.baht !== baht && drink?.baht.includes(one.baht),
        );
        expect(price !== baht || others.length === 0).toBe(true);
        costs.add(`${run.story.drink?.slug} ${price}`);
      }),
      seeded,
    );
    const possible = drinks.flatMap(({ slug, baht }) =>
      talk.prices.filter((one) => baht.includes(one.baht)).map((one) => `${slug} ${one.baht}`),
    );
    expect([...costs].toSorted()).toEqual(possible.toSorted());
  });

  test("comes to its end from every decision, and the dashes know its length at the end", () => {
    assert(
      property(talks, (setup) => {
        const { run, plan: of } = played(setup);
        const isRefused = setup.pay === stallPhrases.askToPay && !of.takesCards;
        const isAskedWhereFrom = of.event === "chat" && setup.chat === stallChat.onHoliday;
        const extra = [
          of.event === "sold-out",
          isRefused,
          isAskedWhereFrom,
          isAskedWhereFrom,
        ].filter(Boolean);
        expect(run.page).toBe("paid");
        expect(run.said).toHaveLength((of.event === "chat" ? 5 : 6) + extra.length);
        expect(countOf(of, run).total).toBe(run.said.length);
        expect(run.understood).toBe(run.asked);
        expect(run.story.pays).toBe(
          setup.pay === stallPhrases.askToPay && of.takesCards ? "by card" : "in cash",
        );
      }),
      seeded,
    );
  });

  test("the first three visits are three different talks", () => {
    const events = [undefined, last, { ...last, visits: 2 }].map((before) => {
      const { plan: of, turns } = played({ last: before });
      return [of.event, turns.map(({ run }) => run.step).join(" ")];
    });
    expect(events).toEqual([
      ["none", "order wish price pay reply thanks"],
      ["chat", "order chat price pay thanks"],
      ["sold-out", "order reorder wish price pay reply thanks"],
    ]);
  });

  test("once more prices are recorded, a later smoothie has its three to hear, and the first talk keeps to those it showed", () => {
    const [cheapest] = talk.prices;
    const more = [60, 70].map((baht) => ({ ...cheapest, baht }));
    const [, ...others] = talk.prices.filter(({ baht }) => baht <= 50);
    const prices: StallTalk["prices"] = [cheapest, ...others, ...more];
    const costs = [undefined, last].flatMap((before) =>
      [0.1, 0.5, 0.9].map((number) => {
        const { turns } = played({
          values: [number],
          last: before,
          talk: { ...talk, prices },
          drink: "dish: mango-smoothie",
        });
        const asked = turns.find(({ run }) => run.step === "price")?.turn.ways[0]?.answer.question;
        return `${before === undefined ? "first" : "later"} ${asked?.options.join(", ")}: ${asked?.right}`;
      }),
    );
    expect([...new Set(costs)]).toEqual([
      "first 20 baht, 30 baht, 50 baht: 50 baht",
      "later 50 baht, 60 baht, 70 baht: 50 baht",
      "later 50 baht, 60 baht, 70 baht: 60 baht",
      "later 50 baht, 60 baht, 70 baht: 70 baht",
    ]);
  });

  test("the Learner says the country of their first conversation, or chooses one", () => {
    expect(countriesAfter("from-germany")).toEqual(["from-germany"]);
    expect(countriesAfter("another")).toEqual([...stallCountries]);
  });

  test("a drink that is gone is never the one that the Learner gets", () => {
    assert(
      property(talks, (setup) => {
        const { run, plan: of } = played({ ...setup, last: { ...last, visits: 2 } });
        expect(of.event).toBe("sold-out");
        expect(run.story.missed?.card.id).toBe(setup.drink);
        expect(run.story.drink?.card.id).not.toBe(setup.drink);
      }),
      seeded,
    );
  });

  test("the seller asks about the sugar at once, before they make the drink", () => {
    const { turns } = played({ wish: stallWishes.lessSweet });
    expect(turns.map(({ run }) => run.step).join(" ")).toBe("order wish reply price pay thanks");
  });

  test("after a wish for the packing the seller comes back to it, and asks about a receipt only where they take cards", () => {
    assert(
      property(talks, (setup) => {
        const { turns, plan: of } = played(setup);
        const asked = turns.find(({ run }) => run.step === "reply")?.turn.opens;
        const expected = {
          [stallWishes.lessSweet]: undefined,
          [stallPhrases.toGo]: "Would you like a bag?",
          [stallWishes.noBag]: of.takesCards
            ? "Would you like a receipt?"
            : "Would you like a bag?",
        }[setup.wish];
        expect(asked?.card.meaning).toBe(of.event === "chat" ? undefined : expected);
      }),
      seeded,
    );
  });

  test("a later talk begins at the stall, and each line is said from memory first", () => {
    const said = [...drinks.map(({ card }) => card.id), ...Object.values(stallChat)];
    const later = plan({ last: { ...last, said } });
    const run = startStall(later);
    expect([run.page, run.isFromMemory]).toEqual(["find", true]);
    const open = stallRun(later, run, { type: "showed-choices" });
    expect(open.isFromMemory).toBe(false);
    const next = play(later, open, [
      { type: "chose-line", id: drinks[0].card.id },
      { type: "said-line" },
    ]);
    expect(next).toMatchObject({ step: "chat", isFromMemory: true });
  });

  test.each([
    { said: ["dish: thai-iced-tea", "how-much"], tried: ["price"] },
    { said: ["how-much", "can-i-pay-by-card", "thank-you"], tried: ["price", "thanks"] },
    { said: [...drinks.map(({ card }) => card.id), "how-much"], tried: ["order", "price"] },
    { said: [], tried: [] },
  ])("after $said only $tried are asked from memory, whatever else was met", ({ said, tried }) => {
    const { turns } = played({ last: { ...last, said } });
    const asked = turns.filter(({ run }) => run.isFromMemory).map(({ run }) => run.step);
    expect(asked).toEqual(tried);
  });

  test("no talk asks from memory for a line that the Learner has not said at the stall", () => {
    assert(
      property(talks, subarray([...everything]), (setup, said) => {
        const before = setup.last && { ...setup.last, said };
        const asked = played({ ...setup, last: before }).turns.filter(
          ({ run }) => run.isFromMemory,
        );
        const ids = asked.flatMap(({ turn }) => turn.ways.map((way) => way.own.id));
        expect(ids.filter((id) => !said.includes(id))).toEqual([]);
      }),
      seeded,
    );
  });

  test("nobody hears of sugar where the Learner decides how to pay or answers about a bag", () => {
    assert(
      property(talks, (setup) => {
        const later = played(setup).turns.filter(({ run }) => ["pay", "reply"].includes(run.step));
        for (const { turn } of later.filter(({ run }) => run.story.wish !== "lessSweet"))
          expect(turn.choices.map(({ id }) => id)).not.toContain(stallWishes.lessSweet);
      }),
      seeded,
    );
  });

  test("the seller says thank you only as the very last line", () => {
    assert(
      property(talks, (setup) => {
        const answers = played(setup).turns.flatMap(({ turn }) => turn.ways);
        const thanked = answers.filter(({ answer }) => answer.card === lines.thanksToo);
        expect(thanked.map(({ next }) => next)).toEqual([undefined]);
      }),
      seeded,
    );
  });

  test("who knows how to say thank you says it from memory and finds nothing, and in the first talk they find it", () => {
    const met = new Set(["thank-you", "how-much"]);
    const thanks = (before: LastVisit | undefined) => {
      const { turns, plan: of } = played({ last: before, met });
      const at = (step: string) =>
        turns.find(({ run }) => run.step === step)?.run ?? startStall(of);
      return ["price", "thanks"].map((step) => stallRun(of, at(step), { type: "recalled" }).page);
    };
    expect(thanks({ ...last, said: ["thank-you", "how-much"] })).toEqual(["find", "say"]);
    expect(thanks(last)).toEqual(["find", "find"]);
    expect(thanks(undefined)).toEqual(["find", "find"]);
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
      { type: "recalled" },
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

  test("a talk from before, with a price that is gone and without its lines, is still read", () => {
    const storage = mapStorage();
    storage.setItem(stallVisitKey, '{"visits":2,"drink":"A mango smoothie","baht":100}');
    const kept = createStallVisits(() => storage).last();
    expect(kept).toEqual({ visits: 2, drink: "A mango smoothie", baht: 100, said: [] });
    expect(played({ last: kept }).run.page).toBe("paid");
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

  test("is gone for the next person after a sign-out", async () => {
    const all = mapStorage(new Map());
    const area = createArea(() => all);
    createStallVisits(area.openStorage).finished(visit);
    const browser = { area, openAll: () => all, inTurn, newName: () => "next", loadAnew: () => {} };
    await leaveArea(browser, { learnerId: "ann", token: "a-token" });
    const next = createStallVisits(createArea(() => all).openStorage);
    expect(next.last()).toBeUndefined();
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

/** One tab alone has every turn. */
function inTurn<Result>(work: () => Promise<Result>): Promise<Result> {
  return work();
}

interface PlanSetup {
  readonly talk?: StallTalk;
  readonly values?: readonly number[];
  readonly met?: ReadonlySet<string>;
  readonly last?: LastVisit | undefined;
  readonly countryId?: string | undefined;
}

interface Decisions extends PlanSetup {
  readonly drink?: string;
  readonly wish?: string;
  readonly pay?: string;
  readonly offer?: string;
  readonly chat?: string;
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

function plan({
  talk: of = talk,
  values = [0.5],
  met = everything,
  last: before,
  countryId,
}: PlanSetup): StallPlan {
  if (of === undefined) throw new Error("the library has no talk at the stall");
  let at = 0;
  const random = () => values[at++ % values.length] ?? 0;
  return planVisit({ talk: of, met, last: before, countryId, random });
}

function play(of: StallPlan, run: StallRun, events: readonly StallEvent[]): StallRun {
  return events.reduce((before, event) => stallRun(of, before, event), run);
}

/** Plays a talk to its end with these decisions, and does the right thing on every other page. */
function played({ drink, wish, pay, offer, chat, ...setup }: Decisions): Played {
  const of = plan(setup);
  const wants = [drink, wish, pay, offer, chat];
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

/** The countries that the Learner can say when the seller asks for theirs. */
function countriesAfter(countryId: string | undefined): readonly string[] | undefined {
  const { turns } = played({ last, chat: stallChat.onHoliday, countryId });
  return turns.find(({ run }) => run.step === "country")?.turn.ways.map((way) => way.own.id);
}

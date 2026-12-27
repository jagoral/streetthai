import {
  createContentCatalog,
  stallOthers,
  stallPhrases,
  type ConversationCard,
} from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { array, assert, double, property, subarray } from "fast-check";
import { describe, expect, test } from "vitest";
import { pauseToSay } from "../src/features/stall/stall-pause.ts";
import { planVisit, type StallPlan } from "../src/features/stall/stall-plan.ts";
import { stallRun, startStall, turnOf, type StallRun } from "../src/features/stall/stall-run.ts";
import {
  createStallVisits,
  stallVisitKey,
  type LastVisit,
} from "../src/features/stall/stall-visits.ts";
import { areaKey, createArea } from "../src/lib/area.ts";
import { mapStorage } from "./map-storage.ts";

const talk = await createContentCatalog("user-testing", committedLibrary).getStallTalk();
if (talk === undefined) throw new Error("the library has no talk at the stall");

const own = new Set<string>(Object.values(stallPhrases));
const everything = new Set<string>([...own, ...Object.values(stallOthers).flat()]);
const numbers = array(double({ min: 0, max: 1, maxExcluded: true, noNaN: true }), {
  minLength: 30,
  maxLength: 30,
});

describe("the plan of a talk", () => {
  test("every turn has three choices: the line, and two others that do not belong there now", () => {
    assert(
      property(numbers, subarray([...everything]), (values, met) => {
        const { turns } = plan({ values, met: new Set([...own, ...met]) });
        const phrases = Object.values(stallPhrases);
        for (const [at, turn] of turns.entries()) {
          const ids = turn.choices.map(({ id }) => id);
          expect(new Set(ids).size).toBe(3);
          expect(ids).toContain(phrases[at]);
          expect(ids).not.toContain(phrases[at - 1]);
        }
      }),
      { seed: 20261227 },
    );
  });

  test("a phrase that the Learner did not meet is no choice, except one that the talk itself holds", () => {
    assert(
      property(numbers, (values) => {
        const { turns } = plan({ values, met: own });
        const shown = turns.flatMap(({ choices }) => choices.map(({ id }) => id));
        expect(shown.filter((id) => !own.has(id) && id !== "speak-slowly")).toEqual([]);
      }),
      { seed: 20261227 },
    );
  });

  test("with enough phrases the right one never stands out by its length", () => {
    assert(
      property(numbers, (values) => {
        for (const { own: right, choices } of plan({ values, met: everything }).turns) {
          const lengths = choices.filter((card) => card !== right).map(syllables);
          expect(Math.max(...lengths)).toBeGreaterThanOrEqual(syllables(right));
          expect(Math.min(...lengths)).toBeLessThanOrEqual(syllables(right));
        }
      }),
      { seed: 20261227 },
    );
  });

  test("never two ways to say thank you as the wrong choices", () => {
    assert(
      property(numbers, (values) => {
        const { turns } = plan({ values });
        for (const { own: right, choices } of turns) {
          const wrong = choices.filter((card) => card !== right).map(({ id }) => id);
          expect(wrong.filter((id) => id.startsWith("thank-you")).length).toBeLessThan(2);
        }
      }),
      { seed: 20261227 },
    );
  });

  test("the right phrase can stand in each of the three places", () => {
    const places = new Set<number>();
    assert(
      property(numbers, (values) => {
        const [first] = plan({ values }).turns;
        places.add(first.choices.indexOf(first.own));
      }),
      { seed: 20261227 },
    );
    expect([...places].toSorted()).toEqual([0, 1, 2]);
  });

  test.each([
    ["male", ["kráp"]],
    ["female", ["kâ", "ká"]],
  ] as const)("every line and every choice of a %s Learner ends in %j", (voice, words) => {
    assert(
      property(numbers, (values) => {
        const { turns } = plan({ values });
        for (const { lines } of turns.flatMap(({ own: right, choices }) => [right, ...choices]))
          expect(words).toContain(lines[voice].syllables.at(-1)?.soundSpelling);
      }),
      { seed: 20261227 },
    );
  });

  test("the first seller takes only cash, and the next talk has another drink and price", () => {
    const later = new Set<boolean>();
    assert(
      property(numbers, (values) => {
        const first = plan({ values });
        const second = plan({ values, last: first });
        expect([first.isFirst, first.visits, first.paysByCard]).toEqual([true, 1, false]);
        expect([second.isFirst, second.visits]).toEqual([false, 2]);
        later.add(second.paysByCard);
        expect(second.drink).not.toBe(first.drink);
        expect(second.baht).not.toBe(first.baht);
        expect(first.turns[2]?.answer.meaning).toBe("I only take cash.");
        expect(second.turns[2]?.answer.meaning).toBe(
          second.paysByCard ? "Yes, you can." : "I only take cash.",
        );
      }),
      { seed: 20261227 },
    );
    expect(later.size).toBe(2);
  });
});

describe("the talk", () => {
  const first = plan({});
  const later = plan({ last: first });

  test("goes from the prices over four lines to the end", () => {
    let run = startStall(first);
    const pages = [run.page];
    for (let step = 0; step < 20 && run.page !== "paid"; step += 1) {
      run = goOn(first, run);
      pages.push(run.page);
    }
    expect(pages).toEqual([
      "prices",
      "find",
      "say",
      "find",
      "say",
      "listen",
      "find",
      "say",
      "listen",
      "find",
      "say",
      "goodbye",
      "paid",
    ]);
    expect([run.found, run.understood]).toEqual([4, 2]);
  });

  test("a later talk begins at the stall, and each line is said from memory first", () => {
    const run = startStall(later);
    expect([run.page, run.isFromMemory]).toEqual(["find", true]);
    const open = stallRun(later, run, { type: "showed-choices" });
    expect(open.isFromMemory).toBe(false);
    expect(goOn(later, goOn(later, open))).toMatchObject({ at: 1, isFromMemory: true });
  });

  test("a wrong phrase is ruled out once and stays on the page of its turn", () => {
    const run = goOn(first, startStall(first));
    const { choices, own: right } = turnOf(first, run);
    const wrong = choices.find((card) => card !== right)?.id ?? "";
    const next = stallRun(first, run, { type: "chose-line", id: wrong });
    expect([next.page, next.ruledOut]).toEqual(["find", [wrong]]);
    expect(stallRun(first, next, { type: "chose-line", id: wrong })).toBe(next);
    expect(goOn(first, goOn(first, next))).toMatchObject({ ruledOut: [], found: 0 });
  });

  test("a wrong answer counts and goes along to the next page, and a silent one counts nothing", () => {
    let run = startStall(first);
    while (run.page !== "listen") run = goOn(first, run);
    expect(stallRun(first, run, { type: "picked", option: "7 baht" })).toMatchObject({
      page: "find",
      at: 2,
      picked: "7 baht",
      understood: 0,
    });
    expect(stallRun(first, run, { type: "skipped" })).toMatchObject({
      page: "find",
      at: 2,
      picked: undefined,
      understood: 0,
    });
  });

  test("an event of another page changes nothing", () => {
    const run = startStall(first);
    for (const type of ["showed-choices", "said-line", "skipped", "heard-goodbye"] as const)
      expect(stallRun(first, run, { type })).toBe(run);
    expect(stallRun(first, run, { type: "picked", option: "20 baht" })).toBe(run);
    expect(stallRun(first, run, { type: "chose-line", id: "takeaway" })).toBe(run);
  });
});

test("the pause is a little longer than the line, also when the clip has no times", () => {
  expect(pauseToSay(1.2)).toBe(1700);
  expect(pauseToSay(undefined)).toBe(2000);
});

describe("the last talk on the device", () => {
  const visit: LastVisit = { visits: 3, drink: "a lime juice", baht: 50 };

  test("comes back after a reload, without the rest of the plan", () => {
    const storage = mapStorage();
    const visits = createStallVisits(() => storage);
    expect(visits.last()).toBeUndefined();
    visits.finished({ ...plan({}), ...visit });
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
  readonly last?: LastVisit;
}

function plan({ values = [0.5], met = everything, last }: PlanSetup): StallPlan {
  if (talk === undefined) throw new Error("the library has no talk at the stall");
  let at = 0;
  const random = () => values[at++ % values.length] ?? 0;
  return planVisit({ talk, met, last, random });
}

function syllables({ lines }: ConversationCard): number {
  return lines.male.syllables.length;
}

/** Does the right thing on the open page. */
function goOn(of: StallPlan, run: StallRun): StallRun {
  const { own: right, question } = turnOf(of, run);
  switch (run.page) {
    case "prices":
      return stallRun(of, run, { type: "went-to-stall" });
    case "find":
      return stallRun(of, run, { type: "chose-line", id: right.id });
    case "say":
      return stallRun(of, run, { type: "said-line" });
    case "listen":
      return stallRun(of, run, { type: "picked", option: question?.right ?? "" });
    case "goodbye":
      return stallRun(of, run, { type: "heard-goodbye" });
    case "paid":
      return run;
  }
}

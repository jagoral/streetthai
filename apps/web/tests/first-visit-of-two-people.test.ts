import { describe, expect, test } from "vitest";
import { politeWordKey, startedKey } from "../src/db/learner-voice-store.ts";
import { createFirstVisitStore } from "../src/features/first-visit/first-visit-store.ts";
import { startVisit, type FirstVisit } from "../src/features/first-visit/visit-run.ts";
import { beforeLearning, goesAlong } from "../src/lib/area-owners.ts";
import { Household } from "./people-walks.ts";

const day = "2026-12-27";
const places = {
  "over, and its evening with it": { step: "done", linesReady: ["hello", "there-yet#1"] },
  "left halfway": { step: "falls-or-rises", linesReady: ["hello", "there-yet#1"] },
} as const satisfies Record<string, Partial<FirstVisit>>;

/** One phone on which a guest holds their first visit. */
class VisitPhone extends Household {
  async go(...steps: readonly (readonly [what: string, who: "ann" | "bo" | "guest"])[]) {
    for (const [what, who] of steps) {
      await this.steps[what]?.(who);
      await this.loadWhenAsked();
      this.check();
      if (this.faults.length > 0) throw new Error(`After ${what}: ${this.faults.join("; ")}`);
    }
  }

  async holds(who: "ann" | "bo", at: Partial<FirstVisit>) {
    const storage = this.tab.area.openStorage();
    storage.setItem(startedKey, "1");
    storage.setItem(politeWordKey, "ka");
    this.#visits().save({ ...startVisit("spicy", day), ...at });
    await this.go(["be checked on a line", who]);
  }

  /** The visit that whoever uses the phone now would find. */
  get visit(): FirstVisit | undefined {
    return this.#visits().read();
  }

  get hasStarted(): boolean {
    return this.tab.area.openStorage().getItem(startedKey) !== null;
  }

  #visits() {
    return createFirstVisitStore({ openStorage: this.tab.area.openStorage });
  }
}

describe.each(Object.entries(places))("a first visit that is %s", (_, at) => {
  test("stays with its owner when somebody new on this phone says that it is not theirs", async () => {
    const phone = new VisitPhone();
    await phone.start();
    await phone.holds("ann", at);
    await phone.go(["sign in", "bo"], ["answer", "bo"]);
    expect(phone.asked).toBe(1);
    expect(phone.hasStarted).toBe(true);
    expect(phone.visit).toBeUndefined();

    await phone.go(["sign out", "bo"], ["sign in", "ann"], ["answer", "ann"]);
    expect(phone.visit).toMatchObject(at);
  });

  test("never goes to somebody who learned here before and says no to it", async () => {
    const phone = new VisitPhone();
    await phone.start();
    await phone.go(
      ["sign in", "ann"],
      ["learn", "ann"],
      ["start", "ann"],
      ["sign out in the old tab", "ann"],
      ["start", "guest"],
    );
    await phone.holds("bo", at);
    await phone.go(["sign in", "ann"], ["answer", "ann"]);
    expect(phone.asked).toBe(1);
    expect(phone.visit).toBeUndefined();
  });

  test("never goes to the owner of an area that somebody else used after them", async () => {
    const phone = new VisitPhone();
    await phone.start();
    await phone.go(
      ["sign in", "ann"],
      ["tell a day", "ann"],
      ["start", "ann"],
      ["sign out in the old tab", "ann"],
      ["start", "guest"],
    );
    await phone.holds("bo", at);
    await phone.go(["sign in", "bo"], ["answer", "bo"], ["sign out", "bo"], ["start", "guest"]);
    await phone.go(["sign in", "ann"]);
    expect(phone.hasStarted).toBe(true);
    expect(phone.visit).toBeUndefined();
  });
});

test("only what says nothing about a person goes along with somebody who says no", () => {
  expect([...goesAlong].toSorted()).toEqual([politeWordKey, startedKey].toSorted());
  expect([...goesAlong].filter((key) => !beforeLearning.has(key))).toEqual([]);
});

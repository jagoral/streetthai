import { flushSync } from "react-dom";
import { describe, expect, test } from "vitest";
import { talksDoneKey } from "../src/features/daily-talk/talks-done.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import type { AreaStorage } from "../src/lib/area.ts";
import { newLinesOf, startVisit } from "../src/features/first-visit/visit-run.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { OpenVisit, type FirstVisitSetup } from "./first-visit-harness.tsx";
import {
  rightAnswers,
  soupButtons,
  walkToEnd,
  walkUntil,
  type Walker,
} from "./first-visit-walk.ts";
import { mapStorage } from "./map-storage.ts";
import { nameOf } from "./talk-in-hand.ts";
import { TalkPhone } from "./talk-phone.ts";

/** A phone that refuses to write these keys. */
class FullPhone extends TalkPhone {
  refused: readonly string[] = [];
  override readonly openStorage = (): AreaStorage => {
    const storage = mapStorage(this.local);
    return Object.assign(storage, {
      setItem: (key: string, value: string) => {
        if (this.refused.includes(key)) throw new DOMException("full", "QuotaExceededError");
        this.local.set(key, value);
      },
    });
  };
}

useAppPage("first-visit-test", [390, 844]);

const red: Walker = { soup: "spicy", voice: "female" };
const pale: Walker = { soup: "mild", voice: "male" };

const allLearned = [
  "hello unsure",
  "there-yet#1 unsure",
  "and-you unsure",
  "hello passed",
  "there-yet#1 passed",
  "and-you passed",
  "thank-you unsure",
];

async function begun(walker: Walker = red, setup: FirstVisitSetup = {}): Promise<OpenVisit> {
  const visit = new OpenVisit(setup);
  await visit.press(soupButtons[walker.soup]);
  await visit.settle();
  return visit;
}

const clipsOf = ({ audio }: OpenVisit) => audio.started.map((url) => url.split("/").at(-1));

/** Holds the button for this time, as somebody does with the space bar. */
async function hold(visit: OpenVisit, ms: number): Promise<void> {
  await visit.until(() => visit.button(/^Speak/) !== undefined);
  visit.button(/^Speak/)?.dispatchEvent(spaceBar("keydown"));
  await visit.until(() => visit.button("Done") !== undefined);
  visit.pass(ms);
  visit.button("Done")?.dispatchEvent(spaceBar("keyup"));
  await visit.settle();
}

function spaceBar(type: "keydown" | "keyup"): KeyboardEvent {
  return new KeyboardEvent(type, { key: " ", bubbles: true });
}

describe("the whole visit", () => {
  test("rule 18: no screen asks for an account, a name or an address", async () => {
    const visit = await begun();
    const words: string[] = [];
    const fields: number[] = [];
    await walkToEnd(visit, red, () => {
      words.push(visit.words());
      fields.push(visit.container.querySelectorAll("input, textarea, a[href]").length);
    });
    expect(words.length).toBeGreaterThan(20);
    expect(words.join(" ")).not.toMatch(/account|sign in|e-?mail|your name|address|remind/i);
    expect(new Set(fields)).toEqual(new Set([0]));
  });

  test.each([
    ["the red soup and kâ", red, "is-this-one-spicy#1 unsure"],
    ["the pale soup and kráp", pale, "not-spicy unsure"],
  ] as const)("with %s", async (_, walker, answer) => {
    const visit = await begun(walker);
    await walkToEnd(visit, walker);
    expect(visit.results).toEqual([...allLearned, answer, "delicious unsure"]);
    expect(visit.chosen).toEqual([walker.voice]);
    expect(visit.visit).toMatchObject({ step: "done", soup: walker.soup });
    expect(visit.talk.talksDone.nextEvening()).toBe(2);
    expect(visit.talk.diary.read().entries).toMatchObject([
      { kind: "day", evening: 1, picture: "ploy/desk" },
    ]);
  });

  test("rule 12: with no recording at all it still goes to its end, in writing", async () => {
    const visit = new OpenVisit();
    visit.audio.clips = "never";
    await visit.press(soupButtons.spicy);
    await walkToEnd(visit, red);
    expect(visit.talk.talksDone.nextEvening()).toBe(2);
  });

  test("rules 10 and 13: “I can’t talk here” lasts to the end, and no line counts as said", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "say-hello");
    await visit.press("I can't talk here");
    await walkToEnd(visit, red);
    expect(visit.visit?.said).toEqual([]);
    expect(new Set(visit.results.map((one) => one.split(" ")[1]))).toEqual(new Set(["unsaid"]));
  });

  test("rule 23: “Never ask me to speak” asks for a choice, also in the visit of another day", async () => {
    const phone = new TalkPhone();
    phone.open().switches.neverSpeak.set(true);
    const visit = await begun(red, { phone });
    await walkToEnd(visit, red);
    expect(visit.buttons().map(nameOf)).not.toContain("Speak hold or tap");
    expect(visit.results).toContain("hello passed");
    expect(visit.visit?.said).toEqual([]);
  });

  test("somebody from the old app hears only what is new to them", async () => {
    const learned = ["hello", "thank-you", "is-this-one-spicy", "not-spicy"];
    const visit = new OpenVisit({ learned, polite: "female" });
    await visit.isAt("before-talk");
    expect(visit.words()).toContain("You know it");
    const steps = await walkToEnd(visit, pale);
    expect(steps).not.toContain("polite-word");
    expect(steps).not.toContain("say-hello");
    expect(steps).not.toContain("say-thanks");
    expect(steps).toContain("buy-soup");
    expect(steps).toContain("thanks-from-memory");
    expect(visit.chosen).toEqual([]);
    expect(visit.results).toContain("thank-you passed");
  });
});

describe("a phone whose storage is full at the last tap", () => {
  test.each([
    ["nothing but the visit", [talkRecordKey, talksDoneKey]],
    ["everything but the mark of the evening", [talksDoneKey]],
  ] as const)("when it still writes %s, the visit goes on and ends", async (_, refused) => {
    const phone = new FullPhone();
    const visit = await begun(red, { phone });
    await walkUntil(visit, red, "go-inside");
    phone.refused = refused;
    await visit.press("Go inside");
    visit.close();
    expect(phone.open().firstVisit.read()?.step).toBe("done");
    expect(phone.open().talksDone.nextEvening()).toBe(1);

    phone.refused = [];
    const again = new OpenVisit({ phone, polite: "female", learned: ["hello"] });
    await again.press("Go inside");
    await again.until(() => again.hasLeft);
    expect(phone.open().talksDone.nextEvening()).toBe(2);
  });
});

/** What a finger does, which a click from a test alone is not. */
function finger(button: HTMLElement | undefined, ...types: readonly string[]): void {
  const press = { bubbles: true, cancelable: true, isPrimary: true, pointerId: 1, detail: 1 };
  for (const type of types) flushSync(() => button?.dispatchEvent(new PointerEvent(type, press)));
}

const tap = (button: HTMLElement | undefined) => finger(button, "pointerdown", "click");

test("“Speak” that is held at once on a new screen counts, and a short tap there doesn’t", async () => {
  const visit = await begun();
  await walkUntil(visit, red, "say-and-you");
  await visit.speak();
  await visit.settle();
  const speak = () => visit.button(/^Speak/);
  tap(visit.button("Go on"));
  expect(visit.visit?.step).toBe("hello");
  await expect.poll(() => speak() !== undefined, { interval: 1 }).toBe(true);
  finger(speak(), "pointerdown");
  visit.letPass(100);
  finger(speak(), "pointerup", "click");
  visit.letPass(150);
  expect(visit.button("Done")).toBeUndefined();

  const before = visit.results.length;
  finger(speak(), "pointerdown");
  visit.pass(300);
  const held = visit.button("Done");
  expect(held).toBeDefined();
  visit.pass(4000);
  finger(held, "pointerup", "click");
  await visit.isAt("answer-her");
  expect(visit.results.slice(before)).toEqual(["hello passed"]);
});

test("the second of two fast taps skips no screen, and the bar answers at once", async () => {
  const visit = new OpenVisit({ polite: "female" });
  await visit.until(() => visit.button(soupButtons.spicy) !== undefined);
  const way = [
    [soupButtons.spicy, "your-word"],
    ["Listen to them", "her-order"],
    [soupButtons.answerMild, "his-order"],
    [soupButtons.answerSpicy, "written"],
    ["Hear what she asks you", "she-asks"],
    [/^pèt/, "you-answered"],
    ["Meet somebody to talk to", "before-talk"],
    ["Get the first one", "say-hello"],
  ] as const;
  for (const [name, next] of way) {
    visit.letPass(300);
    tap(visit.button(name));
    await expect.poll(() => visit.container.querySelector(`[data-step="${next}"]`)).not.toBeNull();
    const buttons = () => visit.buttons().filter((one) => one.closest(bar) === null);
    expect(buttons().length).toBeGreaterThan(0);
    for (const one of buttons()) tap(one);
    visit.letPass(250);
    for (const one of buttons()) tap(one);
    expect(visit.visit).toMatchObject({ step: next, wrong: null });
  }
  visit.letPass(250);
  tap(visit.button("Sound"));
  await expect.poll(() => document.querySelector('[role="dialog"]')).not.toBeNull();
});

const bar = '[data-slot="talk-bar"]';

describe("two tabs on the last screen", () => {
  test("when the visit ends in the other one, “Go inside” leads to Today here too", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "go-inside");
    const other = visit.phone.open().firstVisit;
    const now = other.read();
    if (now !== undefined) other.save({ ...now, step: "done" });
    visit.phone.tellOtherTabs();
    await visit.isAt("done");
    visit.button("Go inside")?.click();
    visit.button("Go inside")?.click();
    await visit.until(() => visit.hasLeft);
    expect(visit.router.state.location.pathname).toBe(where.start);
  });

  test("when the other one has put the visit away, this one goes to Today by itself", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "go-inside");
    visit.phone.open().firstVisit.save(undefined);
    visit.phone.tellOtherTabs();
    await visit.until(() => visit.hasLeft);
    expect(visit.visit).toBeUndefined();
  });
});

describe("the two soups", () => {
  test("rule 1: nothing sounds before a tap, and the tap itself starts the voice", async () => {
    const visit = new OpenVisit();
    await visit.until(() => visit.buttons().length > 2);
    visit.letPass(10_000);
    expect([visit.audio.started, visit.audio.prepared]).toEqual([[], []]);
    visit.button(soupButtons.spicy)?.click();
    expect(visit.audio.prepared).toHaveLength(1);
    await visit.isAt("your-word");
    expect(visit.audio.started[0]).toBe(visit.audio.prepared[0]);
    expect(visit.hasStarted).toBe(true);
  });

  test("rule 3: a voice without an answer has eight dots, and its words are nowhere", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "her-order");
    const inPage = () => visit.container.textContent;
    expect(inPage()).not.toMatch(/mâi|pèt|ไม่|เผ็ด/);
    await visit.press("Show it");
    expect(inPage()).toMatch(/mâi/);
  });

  test("rule 4: after a wrong tap nobody is praised for both", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "her-order");
    await visit.press(soupButtons.answerSpicy);
    expect(visit.visit).toMatchObject({ step: "her-order", hasMissed: true });
    await walkUntil(visit, red, "written");
    expect(visit.words()).toContain("Here is the difference.");
    expect(visit.words()).not.toContain("You understood both");
  });

  test("“Other soup” leads back to the two bowls, and another tap begins anew", async () => {
    const visit = await begun();
    await visit.press("Other soup");
    await visit.press(soupButtons.mild);
    await visit.settle();
    expect(visit.visit).toMatchObject({ step: "your-word", soup: "mild" });
    expect(visit.words()).toContain("That means “not spicy”.");
  });
});

describe("the three lines", () => {
  test("another soup forgets no line that this visit taught, also after the app was closed", async () => {
    const phone = new TalkPhone();
    const visit = await begun(red, { phone });
    await walkUntil(visit, red, "find-not-yet");
    while (visit.button(soupButtons.mild) === undefined) await visit.back();
    await visit.press(soupButtons.mild);
    await visit.isAt("your-word");
    expect(visit.visit).toMatchObject({ soup: "mild", linesReady: ["hello"], said: ["hello"] });
    visit.close();

    const again = new OpenVisit({ phone, polite: "female", learned: ["hello"] });
    await again.isAt("your-word");
    expect(again.visit).toMatchObject({ from: "start", soup: "mild" });
    expect(newLinesOf(again.visit ?? startVisit("mild", phone.day))).toHaveLength(6);
  });

  test("rule 6: “Change it” changes every line after it", async () => {
    const visit = await begun();
    await walkUntil(visit, { ...red, voice: "male" }, "say-hello");
    await visit.press("Not kráp? Change it");
    expect(visit.chosen).toEqual(["male", "female"]);
    expect(visit.words()).toContain("kâ");
    await walkUntil(visit, red, "falls-or-rises");
    const from = visit.audio.started.length;
    await walkToEnd(visit, red);
    const own = clipsOf(visit).slice(from);
    expect(own.some((clip) => clip?.includes("kráp"))).toBe(false);
    expect(visit.visit?.step).toBe("done");
  });

  test("rule 9: after a new line the page waits for the Learner, however long", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "say-hello");
    await visit.speak();
    visit.letPass(60_000);
    await visit.settle();
    expect(visit.visit?.step).toBe("say-hello");
    expect(visit.button("Once more")).toBeDefined();
    await visit.press("Go on");
    await walkUntil(visit, red, "hello");
    await visit.speak();
    await visit.isAt("answer-her");
  });

  test("rule 8: too short is asked once, and the second time goes on as unsaid", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "hello");
    await visit.speak(600);
    expect(visit.visit?.step).toBe("hello");
    await visit.speak(600);
    await visit.isAt("answer-her");
    expect(visit.results.at(-1)).toBe("hello unsaid");
  });

  test("rule 7: one syllable is never too short", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "stairs");
    await hold(visit, 200);
    await visit.isAt("whole-answer");
    expect(visit.visit?.step).toBe("whole-answer");
  });

  test("Help has two steps, and a line with the whole help is not known", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "answer-her");
    expect(visit.words()).not.toContain("Not yet. And you?");
    await visit.press("Help");
    expect(visit.words()).toContain("Not yet. And you?");
    expect(visit.words()).not.toMatch(/yang/);
    await visit.press("Help");
    expect(visit.words()).toMatch(/yang/);
    await visit.speak();
    await visit.settle();
    expect(visit.results.slice(-2)).toEqual(["there-yet#1 failed", "and-you failed"]);
  });
});

describe("leaving and coming back", () => {
  test("rule 14: the next line stands there, and on another day those that are ready sound first", async () => {
    const phone = new TalkPhone();
    const first = await begun(red, { phone });
    await walkUntil(first, red, "falls-or-rises");
    await first.press("Leave the talk");
    expect(first.hasLeft).toBe(true);
    first.close();

    const same = new OpenVisit({ phone, polite: "female" });
    await same.isAt("falls-or-rises");
    expect(same.words()).not.toContain("Hear your lines once more.");
    same.close();

    phone.day = "2027-01-05";
    const later = new OpenVisit({ phone, polite: "female" });
    await later.isAt("falls-or-rises");
    expect(later.words()).toContain("Hear your lines once more.");
    await later.until(() => later.audio.started.length > 1);
    expect(later.words()).not.toMatch(/\bday/);
    await later.press("Go on");
    expect(later.words()).toContain("Does it fall, or go up?");
  });

  test("Back of the phone leads one screen back until Ploy is there, and then out", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "before-talk");
    await visit.back();
    expect(visit.visit?.step).toBe("you-answered");
    await visit.back();
    expect(visit.visit?.step).toBe("she-asks");
    expect(visit.hasLeft).toBe(false);
    await walkUntil(visit, red, "hello");
    await visit.back();
    await visit.until(() => visit.hasLeft);
    expect(visit.visit?.step).toBe("hello");
  });

  test("Back never takes a line away that is ready", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "find-not-yet");
    await visit.back();
    expect(visit.visit).toMatchObject({ step: "say-hello", linesReady: ["hello"] });
  });
});

describe("the stairs", () => {
  test("rule 21: “Your soup” is no wrong answer that costs the last one", async () => {
    const visit = await begun();
    await walkUntil(visit, red, "her-word");
    await visit.press("Your soup");
    expect(visit.visit?.step).toBe("her-word");
    await visit.press("Answer her");
    await visit.isAt("was-it-good");
  });

  test.each([
    ["very stands in the line of the red soup already", red, false],
    ["very is explained to somebody with the pale soup", pale, true],
  ] as const)(
    "rule 24: her word is explained before the answer, and %s",
    async (_, walker, has) => {
      const visit = await begun(walker);
      await walkUntil(visit, walker, "was-it-good");
      expect(visit.words()).toContain("à-rɔ̀i is “good”.");
      expect(visit.words().includes("mâak “very”") || visit.words().includes("“very”")).toBe(true);
      expect(visit.words().includes("and then:")).toBe(has);
    },
  );
});

test("with the sound off every voice is written, and nobody is asked whether they heard it", async () => {
  const phone = new TalkPhone();
  phone.open().switches.soundOff.set(true);
  const visit = await begun(red, { phone });
  const names: string[] = [];
  await walkToEnd(visit, red, () => names.push(...visit.buttons().map(nameOf)));
  expect(visit.audio.started).toEqual([]);
  expect(names).not.toContain("I heard nothing");
  expect(names).not.toContain("Play");
  expect(visit.talk.talksDone.nextEvening()).toBe(2);
});

test("the letters ɔ and ʉ are each explained once on this phone", async () => {
  const phone = new TalkPhone();
  const visit = await begun(red, { phone });
  await walkUntil(visit, red, "find-not-yet");
  expect(visit.words()).toContain("The line is part of the letter.");
  await walkUntil(visit, red, "say-thanks");
  expect(visit.words()).toContain("The letter ɔ:");
  expect([...phone.open().lettersTold.read()].toSorted()).toEqual(["ɔ", "ʉ"]);
});

test("“I hear nothing” leads to the phone’s sound and back, or to the written visit", async () => {
  const visit = await begun();
  await visit.press("I heard nothing");
  await visit.press("I hear it now");
  expect(visit.words()).toContain("That means “spicy”.");
  await walkUntil(visit, red, "she-asks");
  await rightAnswers(visit, red);
  expect(visit.visit?.step).toBe("you-answered");
});

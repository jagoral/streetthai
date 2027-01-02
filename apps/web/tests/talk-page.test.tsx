import { flushSync } from "react-dom";
import { momentNow, startEvening, type Minutes } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import { you } from "@streetthai/talk/write";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { MangoTable } from "../src/features/acts/mango-table.tsx";
import { createLearnNext } from "../src/features/lines/learn-next.ts";
import { pageGate } from "../src/features/lines/line-gate.ts";
import { actingParts, type PartLoaders } from "../src/features/talk-page/acting-parts.ts";
import { talkRecordKey } from "../src/features/talk-page/talk-record-key.ts";
import { talkWorld } from "../src/features/talk-page/talk-world.ts";
import { linesOfFirstWeeks, OpenTalk } from "./talk-page-harness.tsx";
import { nameOf } from "./talk-in-hand.ts";
import { catalog, daysBefore, TalkPhone } from "./talk-phone.ts";
import { useTalkPage } from "./talk-harness.tsx";
import {
  walkTo,
  walkToTheEnd,
  waysOn,
  wordsOfScreen,
  type Hand,
  type ScreenSeen,
} from "./talk-walker.ts";

useTalkPage();
beforeEach(() => page.viewport(390, 844));

const isTurn = (_: string, [first = ""]: readonly string[]) => /^(Speak|Done$)/.test(first);

async function opened(evening: number, minutes: Minutes = 3, more = {}): Promise<OpenTalk> {
  const talk = new OpenTalk({ evening, ...more });
  await talk.start(minutes);
  await talk.settle();
  return talk;
}

const helps: Hand = (names) => Math.max(0, names.indexOf("Help"));

const isPlate = (words: string) => words.includes("She puts a plate in front of you.");

function cardsOfAi(seen: readonly Pick<ScreenSeen, "words">[]): number {
  return seen.filter(({ words }) => words.includes("AI voice")).length;
}

async function hints(evening: number, daysAway: number): Promise<readonly boolean[]> {
  const talk = new OpenTalk({ evening, daysAway });
  await talk.start(3);
  const seen = await walkToTheEnd(talk);
  talk.close();
  return seen.flatMap(({ tap }) => (tap.startsWith("Speak") ? [tap.includes("hold or tap")] : []));
}

function linesToTake(talk: OpenTalk): readonly string[] {
  return [
    ...talk.container.querySelectorAll<HTMLElement>('[data-slot="talk-ground"] h1 ~ ul button'),
  ].map(nameOf);
}

function namesOf(talk: OpenTalk): readonly string[] {
  return waysOn(talk).map(nameOf);
}

const lost = () => Promise.reject(new TypeError("Importing a module script failed."));

const nothingLoads: PartLoaders = {
  WalkingGecko: lost,
  BagsAtDoor: lost,
  PlaceThing: lost,
  MangoTable: lost,
  BagOnDesk: lost,
};

async function saidAfterHelp(talk: OpenTalk): Promise<void> {
  await talk.press("Help");
  await talk.press("Help");
  await talk.speak();
}

function tableIn({ container }: OpenTalk): Element | null {
  return container.querySelector('[data-slot="mango-table"]');
}

test("rule 10: a strong line said without help goes straight on, and after Help its page with the tones comes", async () => {
  const strong = await opened(4);
  await strong.speak();
  expect(wordsOfScreen(strong)).not.toContain("Tap a word.");
  strong.close();
  const helped = await opened(4);
  await helped.press("Help");
  await helped.press("Help");
  await helped.speak();
  expect(wordsOfScreen(helped)).toContain("Missed a word? Tap it and see it.");
  await expect.poll(() => tableIn(helped), { interval: 4 }).toBeInstanceOf(SVGElement);
  expect(helped.results).toEqual([]);
  await helped.press("Go on");
  expect(helped.results).toEqual(["like-it-a-lot failed"]);
  expect(tableIn(helped)).toBeNull();
});

test("while the table is still on its way nothing says that a word acts, and early taps are there when it comes", async () => {
  const { promise, resolve } = Promise.withResolvers<typeof MangoTable>();
  const talk = await opened(4, 3, { parts: { MangoTable: () => promise } });
  await saidAfterHelp(talk);
  expect(wordsOfScreen(talk)).toContain("Missed a word? Tap it to hear it.");
  await talk.press(/^mâak/);
  await talk.press(/^mâak/);
  expect(tableIn(talk)).toBeNull();

  resolve(MangoTable);
  await expect.poll(() => tableIn(talk), { interval: 4 }).toBeInstanceOf(SVGElement);
  expect(wordsOfScreen(talk)).toContain("Missed a word? Tap it and see it.");
  expect(tableIn(talk)?.querySelectorAll('[data-slot="fallen-mango"]')).toHaveLength(16);
});

test("when nothing that moves can load, the words still sound and the talk goes on", async () => {
  const talk = await opened(4, 3, { parts: nothingLoads });
  await saidAfterHelp(talk);
  expect(wordsOfScreen(talk)).toContain("Missed a word? Tap it to hear it.");
  await talk.press(/^mâak/);
  expect(talk.audio.parts).toHaveLength(1);
  await talk.press("Go on");
  expect(talk.results).toEqual(["like-it-a-lot failed"]);
});

test("the table and the bag are asked for before a page needs them, and not before the first voice or the second screen", async () => {
  const asked: string[] = [];
  const talk = new OpenTalk({
    evening: 1,
    parts: {
      MangoTable: () => (asked.push("table"), actingParts.MangoTable()),
      BagOnDesk: () => (asked.push("bag"), actingParts.BagOnDesk()),
    },
  });
  await talk.start(3);
  await talk.settle();
  expect([talk.audio.started, asked]).toEqual([[], []]);
  waysOn(talk)[0]?.click();
  await expect.poll(() => new Set(asked), { interval: 4 }).toEqual(new Set(["table", "bag"]));
  expect(tableIn(talk)).toBeNull();
});

test("rule 11: no page with tones comes in a Big Talk, also after Help", async () => {
  const talk = await opened(8);
  const seen = await walkToTheEnd(talk, helps);
  const inTalk = seen.filter(({ beat }) => beat === "big-talk");
  expect(inTalk.filter(({ tap }) => tap === "Help").length).toBeGreaterThan(2);
  expect(inTalk.filter(({ words }) => words.includes("Tap a word"))).toEqual([]);
  expect(talk.talk.talksDone.talksHeld().size).toBe(1);
});

test("rule 12: “I can't talk here” stays until the end of a visit, and the next one begins with “Speak”", async () => {
  const talk = await opened(4);
  await talk.press("I can't talk here");
  const seen = await walkToTheEnd(talk);
  expect(seen.filter(({ tap }) => tap === "Done").length).toBeGreaterThan(3);
  expect(seen.filter(({ words }) => words.includes("Speak"))).toEqual([]);
  await talk.press("One more talk now");
  await walkTo(talk, isTurn);
  expect(namesOf(talk)[0]).toMatch(/^Speak/);
});

test("rule 13: who never wants to speak is never asked, also on the next day, and every line counts as said", async () => {
  const phone = new TalkPhone();
  phone.open().switches.neverSpeak.set(true);
  for (const evening of [1, 2]) {
    const talk = new OpenTalk({ phone });
    await talk.start(3);
    const seen = await walkToTheEnd(talk);
    expect(seen.filter(({ words }) => words.includes("Speak"))).toEqual([]);
    expect(talk.results.length).toBeGreaterThan(2);
    expect(talk.results.filter((result) => result.endsWith("unsaid"))).toEqual([]);
    expect(talk.talk.talksDone.nextEvening()).toBe(evening + 1);
    talk.close();
    phone.day = "2027-01-03";
  }
});

test("rule 17: who only nodded can tell them after all, and that is one result", async () => {
  const phone = new TalkPhone();
  const talk = await opened(2, 3, { phone, random: () => 0.9 });
  await walkTo(talk, isPlate);
  const before = talk.results.length;
  await talk.press("Just nod");
  expect(wordsOfScreen(talk)).toMatch(/So tonight you eat .+\./);
  await talk.press("Tell her after all");
  expect(wordsOfScreen(talk)).toContain("She puts a plate in front of you. Is it yours?");
  await talk.speak();
  await walkToTheEnd(talk);
  const ofDish = talk.results.slice(before).filter((result) => result.startsWith("order-"));
  expect(ofDish).toEqual([expect.stringMatching(/ unsure$/)]);
});

test("rule 23: who leaves comes back to the same screen, also after a restart without a signal", async () => {
  const phone = new TalkPhone();
  const talk = await opened(4, 3, { phone });
  await talk.speak();
  await walkTo(talk, (words) => words.includes("holds it out to you"));
  await talk.speak();
  const left = await walkTo(talk, isTurn);
  expect(left.length).toBeGreaterThan(0);
  const words = wordsOfScreen(talk);
  await talk.press("Leave the talk");
  expect(wordsOfScreen(talk)).toMatch(/^You were at /);
  expect(namesOf(talk)).toEqual([
    expect.stringMatching(/^Go on, \d minutes? left$/),
    "Begin again",
  ]);
  await talk.press(/^Go on/);
  expect(wordsOfScreen(talk).replace(/You (told|asked) [^:]+: [^.?!]+[.?!] /, "")).toBe(words);
  talk.close();

  phone.onPhone = new Set(phone.needed);
  phone.setSignal(false);
  phone.day = "2027-01-03";
  const again = new OpenTalk({ phone });
  await again.press(/^Go on/);
  expect(wordsOfScreen(again).replace(/You (told|asked) [^:]+: [^.?!]+[.?!] /, "")).toBe(words);
  await walkToTheEnd(again);
  expect(again.talk.talksDone.nextEvening()).toBe(5);
});

test("an Evening that was left can begin again", async () => {
  const talk = await opened(4);
  const first = "She means the mango from Golf. What do you tell her?";
  expect(wordsOfScreen(talk)).toContain(first);
  await talk.speak();
  expect(wordsOfScreen(talk)).not.toContain(first);
  await talk.press("Leave the talk");
  await talk.press("Begin again");
  expect(wordsOfScreen(talk)).toContain(first);
  expect(talk.results).toEqual(["like-it-a-lot passed"]);
});

test("rule 25: nothing tells how long somebody was away", async () => {
  for (const { evening, daysAway } of [
    { evening: 7, daysAway: 9 },
    { evening: 9, daysAway: 21 },
  ]) {
    const talk = new OpenTalk({ evening, daysAway });
    await talk.until(() => talk.buttons().length > 2);
    const today = wordsOfScreen(talk).replaceAll(/[136] minutes?/g, "");
    await talk.start(1);
    const seen = await walkToTheEnd(talk);
    const all = [today, ...seen.map(({ words }) => words), wordsOfScreen(talk)].join(" ");
    expect(all).not.toMatch(/\d|\b(seven|nine|twenty|weeks?|been away|missed you)\b/i);
    talk.close();
  }
});

test("rule 27: “AI voice” stands once in a visit, also when it goes on in the middle", async () => {
  const phone = new TalkPhone();
  const talk = await opened(4, 3, { phone });
  const seen = await walkTo(talk, (words) => words.includes("What is true?"));
  expect(cardsOfAi(seen) + Number(wordsOfScreen(talk).includes("AI voice"))).toBe(1);
  talk.close();
  const again = new OpenTalk({ phone });
  await again.press(/^Go on/);
  expect(cardsOfAi(await walkToTheEnd(again))).toBe(1);
  await again.press("One more talk now");
  expect(cardsOfAi(await walkToTheEnd(again))).toBe(1);
});

test("rule 29: “hold or tap” stands on every Speak until Evening 3, then on none, and once after a week away", async () => {
  expect(new Set(await hints(3, 1))).toEqual(new Set([true]));
  expect(new Set(await hints(4, 1))).toEqual(new Set([false]));
  const [first, ...others] = await hints(7, 8);
  expect(first).toBe(true);
  expect(new Set(others)).toEqual(new Set([false]));
});

test("rule 31: coming back counts once, as the Evening that was next", async () => {
  const talk = await opened(7, 3, { daysAway: 9 });
  await walkToTheEnd(talk);
  expect(talk.talk.talksDone.nextEvening()).toBe(8);
  await talk.press("One more talk now");
  await walkToTheEnd(talk);
  expect(talk.talk.talksDone.nextEvening()).toBe(8);
});

test("somebody who taps Play three times gets a word about a silent phone, once in a visit", async () => {
  const talk = await opened(4);
  await walkTo(talk, (words) => words.includes("holds it out to you"));
  const tapPlay = async () => {
    for (const _ of [1, 2, 3]) await talk.press("Play");
  };
  await tapPlay();
  expect(wordsOfScreen(talk)).toContain("Can't hear her? Is your phone on silent, or very quiet?");
  await talk.press("Write what people say");
  expect(wordsOfScreen(talk)).toContain("holds it out to you");
  expect(talk.container.querySelector('[data-slot="speaker-card"] [lang="th"]')).not.toBeNull();
  await tapPlay();
  expect(wordsOfScreen(talk)).toContain("holds it out to you");
});

test("without the sound nobody is heard, every line stands in writing, and the talk goes on", async () => {
  for (const evening of [2, 17]) {
    const phone = new TalkPhone();
    phone.open().switches.soundOff.set(true);
    const talk = await opened(evening, 3, { phone });
    await walkTo(talk, () => talk.container.querySelector('[data-slot="speaker-card"]') !== null);
    expect(talk.container.querySelector('[data-slot="speaker-card"] [lang="th"]')).not.toBeNull();
    expect(talk.button("Play")).toBeUndefined();
    await walkToTheEnd(talk);
    expect([...talk.audio.started, ...talk.audio.parts]).toEqual([]);
    talk.close();
  }
});

test("when no clip loads the line stands there, the talk goes on, and Today says what is missing", async () => {
  const talk = new OpenTalk({ evening: 4 });
  talk.audio.clips = "never";
  await talk.start(3);
  await walkTo(talk, (words) => words.includes("No sound right now. Read it."));
  await walkToTheEnd(talk);
  expect(talk.talk.talksDone.nextEvening()).toBe(5);
  expect(wordsOfScreen(talk)).toContain("The sounds of this talk are missing.");
  expect(talk.results.length).toBeGreaterThan(2);
});

test.each([
  { has: "all clips of the next talk", clips: 500, next: 6 },
  { has: "a few of them, so the story waits for a signal", clips: 40, next: 5 },
])("without a signal a visit plays what the phone has: $has", async ({ clips, next }) => {
  const phone = new TalkPhone();
  const before = new OpenTalk({ phone, evening: 5 });
  await before.until(() => phone.needed.length > 0);
  before.close();
  phone.onPhone = new Set(phone.needed.slice(0, clips));
  phone.setSignal(false);
  const talk = new OpenTalk({ phone });
  await talk.start(3);
  await walkToTheEnd(talk);
  expect(talk.audio.started.length).toBeGreaterThan(1);
  expect(talk.audio.started.filter((url) => !phone.onPhone.has(url))).toEqual([]);
  expect(talk.talk.talksDone.nextEvening()).toBe(next);
});

test("when the signal goes in the middle of a turn, the turn stays as it is", async () => {
  const phone = new TalkPhone();
  const talk = await opened(4, 3, { phone });
  await talk.press("I can't talk here");
  const before = [wordsOfScreen(talk), ...namesOf(talk)];
  const answer = Promise.withResolvers<ReadonlySet<string>>();
  phone.looksOnPhone = () => answer.promise;
  phone.setSignal(false);
  await talk.settle();
  expect([wordsOfScreen(talk), ...namesOf(talk)]).toEqual(before);
  answer.resolve(new Set(phone.needed));
  await talk.settle();
  expect([wordsOfScreen(talk), ...namesOf(talk)]).toEqual(before);
});

test("a page that stays open over night has the next Evening when somebody comes back to it", async () => {
  const phone = new TalkPhone();
  const talk = await opened(4, 1, { phone });
  await walkToTheEnd(talk);
  const again = new OpenTalk({ phone });
  await again.until(() => again.button(/One more/) !== undefined);
  phone.day = daysBefore(phone.day, -1);
  window.dispatchEvent(new Event("focus"));
  await again.settle();
  await again.start(1);
  expect(again.talk.store.read().visit?.evening).toBe(5);
});

test("a visit that a newer app began in another tab, with a line that this one never loaded, goes on here", async () => {
  const phone = new TalkPhone();
  const here = new OpenTalk({ phone, evening: 4 });
  await here.until(() => here.buttons().length > 2);
  const there = phone.open();
  const learner = { ...phone.learner(there), saved: ["wifi-password"] };
  const world = talkWorld(await phone.textsOf(there, learner), learner, undefined);
  const evenings = street.evenings.map((one) =>
    one.evening === 4 && "whole" in one
      ? { ...one, whole: [you("wifi-password"), ...one.whole] }
      : one,
  );
  const visit = startEvening({
    record: there.store.read(),
    world: { ...world, scripts: { ...street, evenings } },
    minutes: 3,
    random: () => 0.5,
  });
  phone.local.set(talkRecordKey, JSON.stringify(visit));
  phone.tellOtherTabs();
  await here.settle();
  await here.press(/^Go on/);
  expect(wordsOfScreen(here)).toContain("What is the Wi-Fi password?");
  await walkToTheEnd(here);
});

test("who leaves while the voice says their line has said it", async () => {
  const knows = [...linesOfFirstWeeks, "are-you-tired"];
  const talk = await opened(7, 3, { daysAway: 9, knows });
  await walkTo(talk, (words) => words.includes("Listen first, then ask her:"));
  const before = talk.results.length;
  talk.audio.clips = "by hand";
  await talk.speak();
  expect(talk.results.slice(before)).toEqual([]);
  await talk.press("Leave the talk");
  expect(talk.results.slice(before)).toEqual(["are-you-tired unsure"]);
});

test("on Evening 17 the words of the night come also where no clip loads", async () => {
  const talk = await opened(17);
  talk.audio.clips = "never";
  await walkTo(talk, (words) => words.includes("You catch a few words."));
  await talk.until(() => wordsOfScreen(talk).includes("Not spicy"));
  expect(wordsOfScreen(talk)).toMatch(/A hundred and twenty.+Not spicy/);
  await walkToTheEnd(talk);
});

test("somebody without the Thailand Pass hears its lines in the talk, and the page of such a line stays locked", async () => {
  const phone = new TalkPhone();
  const talk = await opened(9, 3, { phone });
  await walkToTheEnd(talk);
  const { lines } = await phone.textsOf(talk.talk);
  const isHeard = (id: string) =>
    (["female", "male"] as const).some((voice) =>
      talk.audio.started.includes(lines.find(id, voice)?.spoken.clip?.url ?? "nowhere"),
    );
  const sold = catalog.phrases.filter(
    ({ id, access }) => access === "pass" && lines.has(id) && isHeard(id),
  );
  expect(sold.length).toBeGreaterThan(0);
  const inTalk = { byTalk: new Set(sold.map(({ id }) => id)) };
  const noPass = { hasPaidAccess: false };
  expect(sold.map((phrase) => pageGate(phrase, noPass, inTalk))).toEqual(sold.map(() => "locked"));
});

test("a line that is asked from memory and has two right answers shows both after Help", async () => {
  const knows = [...linesOfFirstWeeks, "are-you-tired#1", "are-you-tired#2"];
  const talk = await opened(6, 3, { knows });
  await walkTo(talk, (words) => words.includes("but he asks about you"));
  await talk.press("Help");
  const [, second] = linesToTake(talk);
  expect(linesToTake(talk)).toEqual(["A little.", "Not at all!"]);
  const before = talk.results.length;
  await talk.press(second ?? "");
  expect(linesToTake(talk)).toEqual([]);
  expect(wordsOfScreen(talk)).toContain(second);
  await talk.speak();
  await talk.press("Go on");
  expect(talk.results.slice(before)).toEqual(["are-you-tired#2 unsure"]);
});

test("who comes back reads what they told, in the words that fit that day", async () => {
  const talk = await opened(15, 1);
  await walkTo(talk, (words) => words.includes("What did you do?"));
  await talk.press("Something else");
  await userEvent.fill(page.getByRole("searchbox"), "market");
  await talk.press(/^(?!Say).*market/i);
  await talk.speak();
  await talk.press("Leave the talk");
  await talk.press(/^Go on/);
  expect(wordsOfScreen(talk)).toMatch(/You told .+: I went to the market\./);
});

test("a line of “Learn it next” is the new one of the next talk, also when another tab took it just before", async () => {
  const phone = new TalkPhone();
  const talk = new OpenTalk({ phone, evening: 4 });
  await talk.until(() => talk.buttons().length > 2);
  createLearnNext(phone.openStorage).take("wifi-password");
  await talk.start(3);
  const seen = await walkToTheEnd(talk);
  const grown = seen.flatMap(({ moment }) => (moment?.kind === "grow" ? [moment.clip.line] : []));
  expect(grown).toContain("wifi-password");
});

test("the page tells when a voice begins and ends, and when another screen comes", async () => {
  const talk = new OpenTalk({ evening: 4 });
  talk.audio.clips = "by hand";
  await talk.start(3);
  const now = () => {
    const { voice, screen } = talk.container.querySelector<HTMLElement>(
      '[data-slot="running-talk"]',
    )?.dataset ?? { voice: "gone" };
    return { voice, screen };
  };
  await talk.until(() => now().voice === "speaks");
  const first = now();
  talk.audio.finish();
  await talk.settle();
  expect(now()).toEqual({ voice: "rests", screen: first.screen });
  await talk.press("Help");
  expect(now().screen).not.toBe(first.screen);
});

test("a screen reader hears what the Learner has to say after Help", async () => {
  const talk = await opened(4);
  const status = () => talk.container.querySelector('[role="status"]')?.textContent;
  expect(status()).toBe("");
  await talk.press("Help");
  expect(status()).toBe("I like it a lot.");
});

test("after a whole talk somebody can hear it all once more, and a word that they missed comes back", async () => {
  const talk = await opened(8);
  await walkTo(talk, (_, names) => names.includes("Hear it all once more"));
  const before = talk.results.length;
  await talk.press("Hear it all once more");
  expect(wordsOfScreen(talk)).toContain("Tap a word that you missed.");
  const heard = talk.audio.started.length;
  expect(heard).toBeGreaterThan(5);
  const own = talk.container.querySelector<HTMLButtonElement>(
    '[data-slot="talk-ground"] li li button',
  );
  own?.click();
  await talk.settle();
  expect(wordsOfScreen(talk)).toContain("This line comes back soon.");
  expect(talk.results.slice(before)).toEqual([expect.stringMatching(/ unsure$/)]);
  await talk.press("Go on");
  expect(namesOf(talk)).toContain("Hear it all once more");
  await walkToTheEnd(talk);
});

test("the second of two fast taps, and any tap in the first moment of a screen, skips nothing", async () => {
  const talk = await opened(8);
  await talk.settle();
  const at = () => momentNow(talk.talk.store.read())?.at;
  const tap = () => {
    const button = talk.container.querySelector('[data-slot="talk-foot"] button');
    for (const type of ["pointerdown", "click"]) {
      const finger = { bubbles: true, cancelable: true, detail: 1 };
      flushSync(() => button?.dispatchEvent(new PointerEvent(type, finger)));
    }
  };
  const first = at();
  tap();
  const second = at();
  expect(second).not.toBe(first);
  tap();
  talk.clock.advance(250);
  tap();
  expect(at()).toBe(second);
  talk.clock.advance(50);
  tap();
  expect(at()).not.toBe(second);
});

test("the click of the tap that ended a turn does not press the button that came in its place", async () => {
  const talk = await opened(4);
  await talk.press("Help");
  await talk.press("Help");
  const speak = talk.button(/^Speak/);
  const finger = { bubbles: true, isPrimary: true, pointerId: 1, button: 0 };
  speak?.click();
  talk.pass(4000);
  speak?.dispatchEvent(new PointerEvent("pointerdown", finger));
  speak?.dispatchEvent(new PointerEvent("pointerup", finger));
  await talk.settle();
  const next = talk.button("Go on");
  next?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  await talk.settle();
  expect(wordsOfScreen(talk)).toContain("Missed a word? Tap it and see it.");
  await talk.press("Go on");
  expect(wordsOfScreen(talk)).not.toContain("Missed a word? Tap it and see it.");
});

test("the tip for a new letter waits until the whole line stands there", async () => {
  const talk = new OpenTalk({ evening: 5 });
  await talk.start(3);
  const tips: boolean[] = [];
  await walkToTheEnd(talk, undefined, () => {
    for (const tip of talk.container.querySelectorAll('[data-slot="letter-note"]')) {
      if (!tip.checkVisibility({ visibilityProperty: true })) continue;
      const letter = tip.querySelector("[aria-hidden]")?.textContent?.trim() ?? "";
      const line = [...talk.container.querySelectorAll('[data-slot="tone-syllable-text"]')];
      tips.push(line.some((one) => one.textContent.normalize("NFD").includes(letter)));
    }
  });
  expect(tips.length).toBeGreaterThan(0);
  expect(tips).not.toContain(false);
});

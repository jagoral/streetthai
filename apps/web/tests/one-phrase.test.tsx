import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { learnNextKey } from "../src/features/lines/learn-next.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces, withPass } from "./places-device.ts";
import {
  expectBeside,
  expectOnTop,
  expectTargets,
  expectTextInside,
  soundBegins,
  swipeToNext,
} from "./screen-checks.ts";
import { thaiHeldOut } from "./thai-held-out.ts";
import { forceText, resetText } from "./zoom-text.ts";

useAppPage("one-phrase-test", [390, 844]);

test("rule 2: a phrase has a page with its tip and both answers, by their sounds too", async () => {
  await mountPlaces(phrase("not-spicy"));
  await expect.element(title("Not spicy, please.")).toBeVisible();
  expect(page.getByRole("heading", { level: 1 }).elements()).toHaveLength(1);
  await expect
    .element(page.getByText("The cook may still use a little chili.", { exact: false }))
    .toBeVisible();
  const answers = page.getByRole("region", { name: "The cook may say" });
  const replies = answers.getByRole("listitem").elements();
  expect(replies).toHaveLength(2);
  for (const reply of replies)
    expect(reply.querySelector('[data-slot="sounds-in-row"]')).not.toBeNull();
  expectTargets(answers.element());
  expectTextInside(openPhrase());
  expect(reachOf(key("Play: No chili, please.").element())).toBeGreaterThanOrEqual(44);
});

test("nothing on the page says that the lines have an order to learn them in", async () => {
  await mountPlaces(phrase("not-spicy"));
  await expect.element(title("Not spicy, please.")).toBeVisible();
  expect(document.body.innerText).not.toMatch(/\d+ of \d+|Next phrase|Finish|begins here/);
});

test("the line in the tip plays in its place, and the sound of the phrase stops", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  const play = key("Play: Not spicy, please.");
  await play.click();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  const inTip = key("Play: No chili, please.");
  await expect.element(inTip).toBeEnabled();
  await inTip.click();
  await expect.element(inTip).toHaveAttribute("aria-pressed", "true");
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(app.audio.started).toHaveLength(2);
});

test("a press anywhere on an answer makes it large with its strokes and single words, and plays it", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  const answer = key("Play: This dish isn't spicy.");
  await expect.element(answer).toBeVisible();
  const before = answer.element().getBoundingClientRect().top;
  await page.elementLocator(rowOf("This dish isn't spicy.")).click({ position: { x: 200, y: 20 } });
  await expect.element(title("This dish isn't spicy.")).toBeVisible();
  await expect.element(answer).toHaveAttribute("aria-pressed", "true");
  await expect.element(answer).toHaveAttribute("aria-current", "true");
  expect(answer.element().getBoundingClientRect().top).toBe(before);
  expect(app.audio.started).toHaveLength(1);
  const large = document.querySelector('[data-slot="large-words"]');
  expect(large?.querySelectorAll("svg").length).toBeGreaterThan(0);
  expect(large?.querySelectorAll('[data-slot="word-meaning"]').length).toBeGreaterThan(1);
  expect(openPhrase().querySelector("[data-slot=tip]")).toBeNull();
  expectTextInside(openPhrase());

  await key("Play their line").click();
  await expect.element(answer).toHaveAttribute("aria-pressed", "false");
  await key("Play: No chili at all, right?").click();
  await expect.element(title("No chili at all, right?")).toBeVisible();
  await expect.element(answer).not.toHaveAttribute("aria-current");

  await key("Back to Not spicy, please").click();
  await expect.element(title("Not spicy, please.")).toHaveFocus();
  await expect.element(key("Play: Not spicy, please.")).toHaveAttribute("aria-pressed", "true");
  expect(openPhrase().querySelector("[data-slot=tip]")).not.toBeNull();
});

test("a word of a large answer plays alone, the dots explain the answer, and Show still holds the phrase out", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  await key("Play: This dish isn't spicy.").click();
  await expect.element(title("This dish isn't spicy.")).toBeVisible();
  const word = document.querySelector('[data-slot="large-words"] button');
  if (!(word instanceof HTMLElement)) throw new Error("no word to press");
  word.click();
  await expect.poll(() => app.audio.parts.length).toBe(1);
  await key("More").click();
  await page.getByRole("button", { name: /^Hear each word/ }).click();
  await expect
    .element(page.getByRole("list", { name: /^They may say: This dish isn't spicy/ }))
    .toBeVisible();
  await userEvent.keyboard("{Escape}");
  await key("Show").click();
  await expect.poll(thaiHeldOut).toContain("ไม่เผ็ดครับ");
});

test("a large answer fits a small phone and text at 200 percent, and comes into sight when it was scrolled away", async () => {
  await page.viewport(360, 640);
  await mountPlaces(phrase("bottle-of-water"));
  forceText(2);
  onTestFinished(resetText);
  window.dispatchEvent(new Event("resize"));
  const answer = key("Play: Would you like ice with that?");
  await answer.click();
  const large = title("Would you like ice with that?");
  await expect.element(large).toBeVisible();
  await expect.poll(() => large.element().getBoundingClientRect().top).toBeGreaterThanOrEqual(0);
  expect(large.element().getBoundingClientRect().top).toBeLessThan(window.innerHeight);
  expectTextInside(openPhrase());
});

test("another phrase opens with its own line, also after an answer was large", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  await key("Play: This dish isn't spicy.").click();
  await expect.element(title("This dish isn't spicy.")).toBeVisible();
  await app.router.navigate({ to: where.phrase, params: { id: "no-chili" } });
  await expect.element(title("No chili, please.")).toBeVisible();
  await expect.element(key("Play: No chili, please.")).toHaveAttribute("aria-pressed", "false");
});

test("an answer that is a question has what the Learner can say back, also both answers to an offer", async () => {
  const app = await mountPlaces(phrase("bottle-of-water"));
  const answers = page.getByRole("region", { name: "They may say" });
  const back = answers.getByRole("button", { name: /^You can say: That's right! Play$/ });
  await expect.element(back).toBeVisible();
  const toAnOffer = [/^You can say: Yes, please\. Play$/, /^You can say: No, thank you\. Play$/];
  for (const name of toAnOffer)
    await expect.element(answers.getByRole("button", { name })).toBeVisible();
  await back.click();
  await expect
    .element(answers.getByRole("button", { name: /^You can say: .* Stop$/ }))
    .toBeVisible();
  expect(app.audio.started).toHaveLength(1);
  expectTargets(answers.element());
});

test("Slower is also for the answers, for what the Learner can say back, and for the line in the tip", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  await key("Slower").click();
  for (const name of [
    "Play: No chili, please.",
    "You can say: That's right! Play",
    "Play: No chili at all, right?",
  ]) {
    const before = app.audio.started.length;
    await key(name).click();
    await expect.poll(() => app.audio.started.length).toBeGreaterThan(before);
    expect([name, app.audio.speed < 1]).toEqual([name, true]);
  }
});

test("a tip that says a line of the Thailand Pass is plain text until the Learner has it", async () => {
  const without = await mountPlaces(phrase("how-do-you-say"));
  await expect.element(key("Learn it next")).toBeVisible();
  const text = tip()?.textContent;
  expect(tip()?.querySelectorAll("button")).toHaveLength(0);
  await without.close();
  await mountPlaces(phrase("how-do-you-say"), withPass);
  await expect.element(key("Play: What is this dish called?")).toBeEnabled();
  expect(tip()?.textContent).toBe(text);
});

test("Slower stays on for the next line, and Show holds the Thai out", async () => {
  const app = await mountPlaces(phrase("not-spicy"));
  const slower = key("Slower");
  await slower.click();
  await expect.element(slower).toHaveAttribute("aria-pressed", "true");
  await soundBegins(app.audio);
  expect(app.audio.speed).toBeLessThan(1);
  const show = key("Show");
  await show.click();
  await expect.poll(thaiHeldOut).toContain("ไม่เผ็ดครับ");
  await userEvent.keyboard("{Escape}");
  await expect.element(show).toHaveFocus();
});

test("rule 16: Learn it next puts the line first, twice changes nothing, and Undo restores the order before", async () => {
  const local = new Map<string, string>();
  const app = await mountPlaces(phrase("no-chili"), { local });
  await expect.element(key("Learn it next")).toBeVisible();
  expect(openPhrase().textContent).toContain("Your next talk brings it.");
  await key("Learn it next").click();
  const undo = key("Undo: learn it next");
  await expect.element(undo).toHaveFocus();
  await expect.element(undo).toHaveAccessibleDescription("Your next talk brings it.");
  await expect.element(key("Learn it next")).not.toBeInTheDocument();
  const withOne = local.get(learnNextKey);

  await app.router.navigate({ to: where.phrase, params: { id: "eat-here" } });
  await expect.element(title("We'll eat here.")).toBeVisible();
  await key("Learn it next").click();
  await expect.element(undo).toHaveAccessibleDescription("One of your next talks brings it.");
  expect(local.get(learnNextKey)).toMatch(/no-chili.*eat-here/);
  await key("Undo: learn it next").click();
  await expect.element(key("Learn it next")).toHaveFocus();
  expect(local.get(learnNextKey)).toBe(withOne);

  await app.router.navigate({ to: where.phrase, params: { id: "no-chili" } });
  await expect.element(key("Undo: learn it next")).toBeVisible();
});

test("a line that somebody has said has its tick, and one that comes back by itself has no button", async () => {
  const app = await mountPlaces(phrase("not-spicy"), {
    learned: ["not-spicy"],
    taught: ["no-chili"],
  });
  await expect.element(page.getByText("You have said or picked this without Help")).toBeVisible();
  await expect.element(key("Learn it next")).not.toBeInTheDocument();
  await app.router.navigate({ to: where.phrase, params: { id: "no-chili" } });
  await expect.element(page.getByText("Your talks bring it back.")).toBeVisible();
  await expect.element(key("Learn it next")).not.toBeInTheDocument();
});

test("rule 4, until the Pass includes it: the page of a taught line stays with the Thailand Pass", async () => {
  const app = await mountPlaces(phrase("iced-coffee"), { taught: ["iced-coffee"] });
  await expect.poll(app.address).toBe("/plans?phrase=iced-coffee");
  await app.close();
  await mountPlaces(phrase("iced-coffee"), withPass);
  await expect.element(title("One iced coffee, please.")).toBeVisible();
});

test("rule 24: a phrase leads back to the list that opened it, and a swipe stays in that list", async () => {
  const app = await mountPlaces(where.phrases, {
    learned: ["not-spicy", "how-much", "check-bill"],
  });
  await page.getByRole("link", { name: /^Learned/ }).click();
  await page.getByRole("link", { name: "Not spicy, please. Open" }).click();
  await expect.poll(app.address).toBe(`${phrase("not-spicy")}?list=learned`);
  await expectBeside("after", "How much is this?");
  swipeToNext();
  await expect.element(title("How much is this?")).toBeVisible();
  expect(app.address()).toBe(`${phrase("how-much")}?list=learned`);
  await page.getByRole("link", { name: "Back to Your lines" }).click();
  await expect.poll(app.address).toBe(`${where.lines}?show=learned`);
  await expect.element(page.getByRole("link", { name: "How much is this? Open" })).toHaveFocus();
});

test("rule 24: a phrase that a link opens leads back to its place, and the others stay in it", async () => {
  const app = await mountPlaces(phrase("no-chili"));
  await page.getByRole("link", { name: "Back to Eat and drink" }).click();
  await expect.poll(app.address).toBe(where.place.replace("$id", "eat"));
});

test("rule 24: an address with a list or a place that the app does not have leads back to the place of the phrase", async () => {
  await mountPlaces(`${phrase("no-chili")}?list=nobodys&place=nowhere`);
  await expect.element(page.getByRole("link", { name: "Back to Eat and drink" })).toBeVisible();
});

test("rule 2: an older address of a phrase leads on to the one of today, and keeps its list", async () => {
  const app = await mountPlaces(`${phrase("medium-spicy")}?list=topic`, withPass);
  await expect.poll(app.address).toBe(`${phrase("less-spicy")}?list=topic`);
  await expect.element(title("A bit less spicy, please.")).toBeVisible();
});

test("rule 20: a phrase has the same words at 100 and at 200 percent, and no key covers one", async () => {
  await mountPlaces(phrase("not-spicy"));
  await expect.element(title("Not spicy, please.")).toBeVisible();
  await expect.element(key("Learn it next")).toBeVisible();
  const usual = wordsOnPage();
  forceText(2);
  onTestFinished(resetText);
  window.dispatchEvent(new Event("resize"));
  await expect.poll(() => document.querySelector("main > [data-slot=screen-footer]")).toBeNull();
  expect(wordsOnPage().toSorted()).toEqual(usual.toSorted());
  expectTextInside(openPhrase());
});

test("rule 20: the page ends with its keys, also while a longer phrase waits beside it", async () => {
  await page.viewport(360, 640);
  await mountPlaces(phrase("not-spicy"));
  await expect
    .poll(() => document.querySelector(".left-full > *")?.scrollHeight ?? 0)
    .toBeGreaterThan(window.innerHeight + openPhrase().clientHeight / 2);
  const end = document.querySelector("main")?.getBoundingClientRect().bottom ?? 0;
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(Math.ceil(end));
});

test("everything works with the keyboard, and the keys never cover what has the focus", async () => {
  await page.viewport(360, 640);
  await mountPlaces(phrase("no-chili"));
  await expect.element(key("Learn it next")).toBeVisible();
  const stops = new Set<string>();
  for (let press = 0; press < 30; press += 1) {
    await userEvent.tab();
    const stop = document.activeElement;
    if (!(stop instanceof HTMLElement) || stop === document.body) break;
    const name = stop.ariaLabel ?? stop.innerText;
    if (stops.has(name)) break;
    stops.add(name);
    await expectOnTop(page.elementLocator(stop));
  }
  for (const name of ["Back to Eat and drink", "Save phrase", "More", "Learn it next", "Show"])
    expect([...stops].map((stop) => stop.trim())).toContain(name);
});

test("the dots have each word, both voices, the meanings and the letters", async () => {
  await mountPlaces(phrase("not-spicy"));
  await key("More").click();
  const sheet = page.getByRole("dialog");
  for (const name of [/^Hear each word/, /^Their voice/, /^Polite word/, /^How to read/])
    await expect
      .element(sheet.getByRole("button", { name }).or(sheet.getByRole("link", { name })))
      .toBeVisible();
  const meanings = sheet.getByRole("switch", { name: "Word meanings" });
  await expect.element(meanings).toBeChecked();
  expect(document.querySelectorAll('main [data-slot="word-meaning"]').length).toBeGreaterThan(0);
  await meanings.click();
  await expect.element(meanings).not.toBeChecked();
  expect(document.querySelectorAll('main [data-slot="word-meaning"]')).toHaveLength(0);
});

/** The phrase itself, without those that wait beside it for a swipe. */
function openPhrase(): Element {
  const open = document.querySelector('[data-slot="phrase-swipe"] > :not(.left-full, .right-full)');
  if (open === null) throw new Error("no open phrase");
  return open;
}

/** How high the part of a word in a sentence is that hears a thumb. */
function reachOf(word: Element): number {
  const { left, top, width, height } = word.getBoundingClientRect();
  const heard = Array.from({ length: 61 }, (_, place) => top + height / 2 - 30 + place).filter(
    (y) => word.contains(document.elementFromPoint(left + width / 2, y)),
  );
  return heard.length;
}

/** With the words of the head and of the keys, wherever those stand. */
function wordsOnPage(): readonly string[] {
  const parts = [
    document.querySelector("main header"),
    openPhrase(),
    document.querySelector("main > [data-slot=screen-footer]"),
  ];
  return parts.flatMap((part) =>
    part instanceof HTMLElement ? part.innerText.split(/\s+/).filter(Boolean) : [],
  );
}

function rowOf(meaning: string): Element {
  const row = key(`Play: ${meaning}`).element().closest("li");
  if (row === null) throw new Error("no answer");
  return row;
}

function tip(): Element | null {
  return document.querySelector('[data-slot="tip"]');
}

function phrase(id: string): string {
  return where.phrase.replace("$id", id);
}

function key(name: string) {
  return page.getByRole("button", { name, exact: true });
}

function title(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

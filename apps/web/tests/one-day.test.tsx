import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { lineChecksKey } from "../src/features/daily-talk/kept-lines.ts";
import { createLineMemory } from "../src/features/daily-talk/line-memory.ts";
import { createTalkSwitches } from "../src/features/daily-talk/talk-switches.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { letPass, mountDays, soundEnds, today, type MountedDays } from "./days-device.ts";
import { dayTold, dayWithoutLine } from "./diary-samples.ts";
import { mapStorage } from "./map-storage.ts";
import { boxOf, framesPassed, saidAfterSound } from "./screen-checks.ts";
import { allowMotion, fingerOn } from "./talk-harness.tsx";
import { firstDay, twoMonths } from "./told-days.ts";
import { touch } from "./touch.ts";

useAppPage("one-day-test", [390, 844]);

const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });
const button = (name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const link = (name: string) => page.getByRole("link", { name, exact: true });
const speak = button(/^Speak/);

const seaDay = `${where.day}#2026-11-28`;
const seaLine = "what-did-you-do-yesterday#2";
const wentToTheSea = { told: twoMonths, learned: [seaLine] };

const openSea = async (setup: Parameters<typeof mountDays>[1] = wentToTheSea) => {
  const app = await mountDays(seaDay, setup);
  await expect.element(title("I went to the sea.")).toBeVisible();
  await expect.element(page.getByText("The app can’t hear you.", { exact: false })).toBeVisible();
  return app;
};

/** Holds the round button as a finger does, for as long as the line lasts. */
async function sayIt(app: MountedDays, name: string | RegExp = /^Speak/): Promise<void> {
  await expect.element(button(name)).toBeVisible();
  const finger = fingerOn(button(name));
  await finger.down();
  await letPass(app, 2000);
  await finger.up();
}

const pageText = () => document.body.innerHTML;

const strength = ({ local }: MountedDays) => local.get(lineChecksKey);

/** How the last check of the line of the sea went, as the talks read it. */
function returnOfSea({ local }: MountedDays) {
  const metDays = { read: () => new Map(), daysAway: () => 0, today: () => today };
  const lines = createLineMemory(() => mapStorage(local), metDays).read();
  return lines.asked().find(({ id }) => id === seaLine);
}

test("rule 11: nothing of the Thai is on the page before it was said, also not for a screen reader", async () => {
  const app = await openSea();
  const hidden = ["bpai", "tá", "lee", "maa", "kráp", "ไป", "ทะเล", "before now", "polite word"];
  for (const word of hidden) expect(pageText()).not.toContain(word);

  await button("First word").click();
  await expect.poll(pageText).toContain("bpai");
  for (const word of hidden.slice(1, 7)) expect(pageText()).not.toContain(word);
  await expect.poll(() => app.audio.parts.length).toBe(1);

  await button("Hear it first").click();
  for (const word of hidden) await expect.poll(pageText).toContain(word);
  expect(app.audio.started).toHaveLength(1);
});

test("rule 12: opening and hearing a day change no strength, and saying it does once a day", async () => {
  const app = await openSea();
  const before = strength(app);
  expect(before).toContain(seaLine);

  await button("Hear it first").click();
  await soundEnds(app, 1);
  await button("Hear it").click();
  await soundEnds(app, 2);
  await button("Slower").click();
  await soundEnds(app, 3);
  await sayIt(app, "Say it again");
  await soundEnds(app, 4);
  await expect.element(button("Say it again")).toBeVisible();
  expect(strength(app)).toBe(before);

  await link("Later day").click();
  await expect.element(title("I was on an island.")).toBeVisible();
  await link("Earlier day").click();
  await expect.element(title("I went to the sea.")).toBeVisible();
  await sayIt(app);
  await soundEnds(app, 5);
  await expect.element(button("Say it again")).toBeVisible();
  const said = strength(app);
  expect(said).not.toBe(before);
  expect(returnOfSea(app)).toMatchObject({ last: today, passedOn: 3 });

  await link("Later day").click();
  await expect.element(title("I was on an island.")).toBeVisible();
  await link("Earlier day").click();
  await expect.element(title("I went to the sea.")).toBeVisible();
  await sayIt(app);
  await soundEnds(app, 6);
  expect(strength(app)).toBe(said);
});

test("rule 12: a day that is said with its first word as help counts as unsure", async () => {
  const app = await openSea();
  await button("First word").click();
  await sayIt(app);
  await soundEnds(app, 1);
  expect(returnOfSea(app)).toMatchObject({ last: today, passedOn: 2 });
});

test("rule 27: the round button and Slower stand still from the first tap to the end of the voice", async () => {
  const app = await openSea();
  const middle = (name: string | RegExp) => {
    const { left, right, top, bottom } = boxOf(button(name).element());
    return { x: (left + right) / 2, y: (top + bottom) / 2 };
  };
  const place = middle(/^Speak/);

  const finger = fingerOn(speak);
  await finger.down();
  await expect.element(button("Done")).toBeVisible();
  expect(middle("Done")).toEqual(place);
  await letPass(app, 2000);
  await finger.up();

  await expect.element(button("Stop")).toBeVisible();
  expect(middle("Stop")).toEqual(place);
  const slower = boxOf(button("Slower").element());
  await soundEnds(app, 1);
  await expect.element(button("Say it again")).toBeVisible();
  expect(middle("Say it again")).toEqual(place);
  expect(boxOf(button("Slower").element())).toEqual(slower);
});

test("after the line was said, it stands there and the voice says it at once", async () => {
  const app = await openSea();
  const finger = fingerOn(speak);
  await finger.down();
  await expect.element(button("Done")).toBeVisible();
  await expect.element(button("Hear it first")).not.toBeInTheDocument();
  await letPass(app, 2000);
  expect(app.audio.started).toEqual([]);
  await finger.up();
  await expect.element(page.getByText("You also said: The sea is beautiful.")).toBeVisible();
  await expect.poll(() => app.audio.started).toHaveLength(1);
});

test("the tap that ends the turn does not stop the voice that it begins", async () => {
  const app = await openSea();
  const finger = fingerOn(speak);
  await finger.down();
  await finger.up();
  await expect.element(button("Done")).toBeVisible();
  await letPass(app, 2000);
  await finger.down();
  await expect.element(button("Stop")).toBeVisible();
  await finger.up();
  await framesPassed();
  await expect.element(button("Stop")).toBeVisible();
  expect(app.audio.stops).toBe(0);

  await fingerOn(button("Stop")).down();
  await finger.up();
  await expect.element(button("Say it again")).toBeVisible();
});

test("a tap in the very moment in which the keys appear leaves Stop there while the voice speaks", async () => {
  const tapped = Promise.withResolvers<void>();
  const observer = new MutationObserver(() => {
    const key = [...document.querySelectorAll("button")].find(({ textContent }) =>
      textContent.includes("Hear it first"),
    );
    if (key === undefined) return;
    observer.disconnect();
    key.click();
    tapped.resolve();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  const app = await mountDays(seaDay, wentToTheSea);
  await tapped.promise;
  await expect.poll(() => app.audio.started).toHaveLength(1);
  await expect.element(button("Stop")).toBeVisible();
  await soundEnds(app, 1);
  await expect.element(button("Say it again")).toBeVisible();
});

test("the second sentence has a Play of its own, and only one of the two sounds", async () => {
  const app = await openSea();
  await button("Hear it first").click();
  await expect.element(button("Stop")).toBeVisible();
  await page.getByRole("group", { name: "The sea is beautiful." }).getByRole("button").click();
  await expect.poll(() => app.audio.started).toHaveLength(2);
  await expect.element(button("Say it again")).toBeVisible();
  expect(new Set(app.audio.started).size).toBe(2);
});

test("a day can be said with the keyboard alone, from the list to the line", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await expect.element(link("Say it in Thai")).toBeVisible();
  while (document.activeElement !== link("Say it in Thai").element()) await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expect.element(title("Not yet. I'm hungry!")).toBeVisible();
  await expect.element(speak).toBeVisible();

  await userEvent.keyboard("[Space>]");
  await letPass(app, 2000);
  await userEvent.keyboard("[/Space]");
  await expect.element(button("Stop")).toBeVisible();
  await soundEnds(app, 1);
  await expect.element(button("Say it again")).toBeVisible();

  while (document.activeElement !== button("Say it again").element()) await userEvent.tab();
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Done")).toHaveFocus();
  await letPass(app, 2000);
  await userEvent.keyboard("{Enter}");
  await expect.element(button("Stop")).toHaveFocus();
  await soundEnds(app, 2);
  await expect.element(button("Say it again")).toHaveFocus();
});

test("a screen reader taps twice, and hears the line once the voice is over", async () => {
  const app = await openSea();
  await expect
    .element(speak)
    .toHaveAccessibleDescription("Double tap, say it, and double tap again.");
  tapOfScreenReader(speak.element());
  await expect.element(button("Done")).toBeVisible();
  await letPass(app, 2000);
  tapOfScreenReader(button("Done").element());
  await expect.element(button("Stop")).toBeVisible();
  expect(saidAfterSound()).toBe("");
  await soundEnds(app, 1);
  await expect
    .poll(saidAfterSound)
    .toBe(
      "I went to the sea. bpai, go, mid tone. tá-lee, sea, high tone, mid tone. maa, before now, mid tone. kráp, high tone",
    );
});

test("a swipe to the right opens the earlier day, and to the left the later one", async () => {
  await openSea();
  await swipe(60, 300);
  await expect.element(title("It was so hot!")).toBeVisible();
  await swipe(300, 60);
  await expect.element(title("I went to the sea.")).toBeVisible();
  await swipe(300, 60);
  await expect.element(title("I was on an island.")).toBeVisible();
});

test("a swipe from the edge, over the keys, up the page or past the last day opens no other day", async () => {
  await openSea();
  await swipe(8, 300);
  await swipe(300, 60, 760);
  await touch("touchStart", [{ x: 200, y: 500 }]);
  await touch("touchMove", [{ x: 220, y: 300 }]);
  await touch("touchEnd", []);
  await expect.element(title("I went to the sea.")).toBeVisible();
});

test("the last day gives way only a little, and springs back", async () => {
  await allowMotion();
  await mountDays(`${where.day}#2027-01-01`, { told: twoMonths });
  await expect.element(title("Noodles.")).toBeVisible();
  await expect.element(speak).toBeVisible();
  await expect.element(link("Later day")).not.toBeInTheDocument();
  const moved = document.querySelector<HTMLElement>('[data-slot="day-moved"]');
  await touch("touchStart", [{ x: 300, y: 400 }]);
  for (const x of [280, 200, 100]) await touch("touchMove", [{ x, y: 400 }]);
  await expect.poll(() => Number.parseFloat(moved?.style.translate ?? "0")).toBeLessThan(-10);
  expect(Number.parseFloat(moved?.style.translate ?? "0")).toBeGreaterThan(-60);
  await touch("touchEnd", []);
  await expect.poll(() => moved?.style.translate).toBe("");
  await expect.element(title("Noodles.")).toBeVisible();
});

test("without the sound the line stays, a note says why, and the keys go on", async () => {
  const app = await openSea();
  await button("Hear it first").click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  app.audio.fail(new ClipPlaybackError("no signal"));
  await expect
    .element(page.getByText("This sound isn’t on your phone yet.", { exact: false }))
    .toBeVisible();
  await expect.element(button("Say it again")).toBeVisible();
  await button("Hear it").click();
  await soundEnds(app, 2);
  await expect
    .element(page.getByText("This sound isn’t on your phone yet.", { exact: false }))
    .not.toBeInTheDocument();
});

test("how to hold the button stands on the first three days that somebody opens", async () => {
  const hint = page.getByText("Hold the button while you speak, or tap, speak, tap.", {
    exact: false,
  });
  const local = new Map<string, string>();
  for (const [day, isShown] of [
    ["2026-11-03", true],
    ["2026-11-04", true],
    ["2026-11-05", true],
    ["2026-11-06", false],
  ] as const) {
    const app = await mountDays(`${where.day}#2026-11-02`, {
      told: firstDay,
      today: day,
      local,
    });
    await expect.element(speak).toBeVisible();
    expect(hint.query() !== null).toBe(isShown);
    await app.close();
  }
});

test("somebody who never wants to be asked to speak hears the day instead", async () => {
  const { neverSpeak } = createTalkSwitches(() => window.localStorage);
  neverSpeak.set(true);
  onTestFinished(() => neverSpeak.set(false));
  const app = await mountDays(where.days, { told: twoMonths });
  await link("Open this day").click();
  await expect.element(page.getByText("Say it in your head, then compare.")).toBeVisible();
  await expect.element(speak).not.toBeInTheDocument();
  await button("Hear it").click();
  await soundEnds(app, 1);
  await expect.element(button("Hear it")).toBeVisible();
  await expect.element(button("Slower")).toBeVisible();
});

test("a single word says why it has no polite word", async () => {
  await mountDays(`${where.day}#2026-11-13`, { told: twoMonths });
  await button("Hear it first").click();
  await expect
    .element(page.getByText("A short answer, as friends give it. It needs no polite word."))
    .toBeVisible();
});

test("an own word without a recording stands there as it was told, without keys that do nothing", async () => {
  await mountDays(`${where.day}#2026-11-03`, { told: twoMonths });
  await expect.element(title("Lasagne.")).toBeVisible();
  await expect
    .element(page.getByText("“Lasagne” is your own word, so no voice says it here. You say it."))
    .toBeVisible();
  await expect.element(speak).not.toBeInTheDocument();
});

test("a wrong picture is changed in two taps, and the second sentence goes with it", async () => {
  const app = await openSea();
  await button("Change this day").click();
  await button(/^Choose another answer/).click();
  await button("the gym").click();
  await expect.element(title("I went to the gym.")).toBeVisible();
  expect(app.address()).toBe(seaDay);
  expect(app.kept()).not.toContain("The sea is beautiful.");
  await expect.element(link("Earlier day")).toBeVisible();
});

test("a picture with more than one line asks which one", async () => {
  await openSea();
  await button("Change this day").click();
  await button(/^Choose another answer/).click();
  await button("the park").click();
  await expect.element(page.getByRole("heading", { name: "What do you say?" })).toBeVisible();
  await button("I went for a walk.").click();
  await expect.element(title("I went for a walk.")).toBeVisible();
});

test("a word of their own takes the place of an answer", async () => {
  const app = await openSea();
  await button("Change this day").click();
  await button(/^Say something else for this day/).click();
  await page.getByRole("textbox").fill("Lasagne");
  await userEvent.keyboard("{Enter}");
  await expect.element(title("Lasagne.")).toBeVisible();
  expect(app.kept()).toContain("Lasagne");
});

test("the address of a day that is gone says so, and leads to the others", async () => {
  await mountDays(`${where.day}#2025-01-01`, { told: twoMonths });
  await expect.element(title("This day is not here")).toBeVisible();
  await link("Back to My days").click();
  await expect.element(title("My days")).toBeVisible();
});

test("two days of one date have an address each", async () => {
  const told = [
    dayTold("2026-11-28", { evening: 1 }),
    dayWithoutLine("2026-11-28", { evening: 2, english: "I read.", line: "word-reading" }),
    dayTold("2026-12-20", { evening: 3, english: "I went out.", line: "out-for-walk" }),
  ];
  const app = await mountDays(`${where.day}#2026-12-20`, { told });
  await link("Earlier day").click();
  await expect.element(title("I read.")).toBeVisible();
  const second = app.address();
  await link("Earlier day").click();
  await expect.element(title("I went to the sea.")).toBeVisible();
  expect(app.address()).not.toBe(second);
});

async function swipe(from: number, to: number, y = 450): Promise<void> {
  await touch("touchStart", [{ x: from, y }]);
  const step = (to - from) / 4;
  for (const part of [1, 2, 3, 4]) await touch("touchMove", [{ x: from + step * part, y }]);
  await touch("touchEnd", []);
}

/** A screen reader sends a click without a finger before it. */
function tapOfScreenReader(element: Element): void {
  element.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 0 }));
}

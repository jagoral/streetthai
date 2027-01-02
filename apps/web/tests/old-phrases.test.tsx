import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { afterEach, expect, test } from "vitest";
import { page } from "vitest/browser";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage, type MountedApp } from "./app-harness.tsx";
import { day0 } from "./billing-harness.ts";
import {
  course,
  longDayCatalog,
  longNameCatalog,
  oldPhrasesCatalog as content,
  secondPartOfALongDay,
  warningCatalog,
} from "./old-phrases-library.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectTargets,
  pressButton,
  underlinedIn,
} from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";
import { libraryIsThere } from "./library-there.ts";

/** Home loads the program of today late. A test doesn't wait for that. */
await Promise.all([
  libraryIsThere(),
  import("../src/features/old-lines/day-on-home.tsx"),
  import("../src/features/old-lines/old-phrase-stage.tsx"),
]);

const wholeLibrary = createContentCatalog("internal", committedLibrary);

useAppPage("old-phrases", [320, 640]);

afterEach(resetZoom);

const met = course.slice(0, 7);
const next = course[7] ?? "";
/** The last phrase of the Scene that holds the first new one, and the first of the Scene after it. */
const [lastNew = "", nextScene = ""] = course.slice(9);

test("Home shows the program of today, and the phrases from earlier days are the step of now", async () => {
  await openHome();
  await expect.poll(stepOfNow).toContain("Repeat 4 phrases");
  expect(steps()).toEqual([
    "Repeat 4 phrases",
    "Learn “The Scene snack”2 of 5 doneThe Topic first-days",
  ]);
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(window.innerHeight);
  expect(wayOn().element().textContent).toBe("Repeat 4 phrases");
  await zoomText(2);
  expectNoHorizontalOverflow(page.getByRole("main").element());
});

test("the button leads through four of them, and then to the first new phrase", async () => {
  const app = await openHome();
  await wayOn().click();
  await expect.poll(app.address).toBe("/earlier");
  for (const [index, id] of met.slice(0, 4).entries()) {
    await expect.element(title()).toHaveTextContent(meaningOf(id));
    await expect.element(placeOf(index + 1, 4)).toBeInTheDocument();
    expect(isHidden(firstWord())).toBe(true);
    expect(isHidden(only('[data-slot="tone-syllables"] .sr-only'))).toBe(true);
    const before = boxOf(firstStroke());
    await hear(app);
    expect(isHidden(firstWord())).toBe(false);
    expect(boxOf(firstStroke())).toEqual(before);
    await page.getByRole("button", { name: index < 3 ? "Next phrase" : "New phrases" }).click();
  }
  await expect.element(title()).toHaveTextContent(meaningOf(next));
  expect(app.address()).toBe(`/phrases/${next}`);
  await app.router.navigate({ to: "/" });
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  await expect.poll(stepOfNow).toContain("Learn “The Scene snack”2 of 5 done");
});

test("somebody who has never chosen a polite word is asked over the first old phrase", async () => {
  const app = await openHome(met, 1, met, true);
  await pressButton(wayOn());
  const question = page.getByRole("dialog", { name: "Choose your polite word" });
  await expect.element(question).toBeVisible();
  await question.getByRole("button").first().click();
  await expect.element(question).not.toBeInTheDocument();
  expect(app.address()).toBe("/earlier");
  await expect.element(title()).toHaveTextContent(meaningOf(met[0]));
});

test("New phrases leaves them for the rest of the day, and Back goes on where the Learner was", async () => {
  const app = await openHome();
  await pressButton(wayOn());
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(title()).toHaveTextContent(meaningOf(met[1]));
  await page.getByRole("link", { name: "Back to Learn" }).click();
  await pressButton(wayOn());
  await expect.element(title()).toHaveTextContent(meaningOf(met[1]));
  await expect.element(placeOf(2, 4)).toBeInTheDocument();
  await page.getByRole("button", { name: /new phrases$/i }).click();
  await expect.element(title()).toHaveTextContent(meaningOf(next));
  expect(app.address()).toBe(`/phrases/${next}`);
  await app.router.navigate({ to: "/earlier" });
  await expect.poll(app.address).toBe("/");
});

test("the day is done after the last new phrase, and offers the other three, which lead back to it", async () => {
  const app = await openHome();
  await finishTheDay(app);
  await expect.element(page.getByText("That is all for today")).toBeVisible();
  const offer = page.getByRole("link", { name: "Repeat 3 more phrases if you like" });
  const goOn = page.getByRole("link", { name: "Go on to “The Scene way”" });
  expect(boxOf(offer.element()).bottom).toBeLessThanOrEqual(boxOf(goOn.element()).top);
  await offer.click();
  await expect.poll(app.address).toBe("/earlier");
  await expect.element(title()).toHaveTextContent(meaningOf(met[4]));
  await expect.element(trail(1, 3)).toBeInTheDocument();
  await expect.element(page.getByRole("button", { name: "Finish" })).toBeVisible();
  await hear(app);
  await pressButton(page.getByRole("button", { name: "Next phrase" }));
  await expect.element(title()).toHaveTextContent(meaningOf(met[5]));
  await hear(app);
  await page.getByRole("button", { name: "Finish" }).click();
  await expect.poll(app.address).toBe("/");
  await expect.element(page.getByText("That is all for today")).toBeVisible();
  await expect.poll(stepOfNow).toBeUndefined();
  expect(steps().slice(2)).toEqual(["Repeat 2 more phrases, done"]);
  await expect.element(offer).not.toBeInTheDocument();
});

test("Home says that the day is done, shows its Scene, and leads on, also after a visit elsewhere", async () => {
  const app = await openHome();
  await finishTheDay(app);
  const heading = page.getByRole("heading", { level: 2, name: "That is all for today" });
  await expect.element(heading).toBeVisible();
  await expect
    .element(
      page.getByText(
        "Tomorrow you repeat a few phrases and learn “The Scene way”. You can also go on now.",
      ),
    )
    .toBeVisible();
  expect(steps()).toEqual(["Repeat 4 phrases, done", "Learn “The Scene snack”, done5 phrases"]);
  expectTargets(page.getByRole("main").element());
  expectDoneFits();
  expectWayOnInSight();
  await zoomText(2);
  expectDoneFits();
  await resetZoom();
  await app.router.navigate({ to: "/phrases" });
  await app.router.navigate({ to: "/" });
  await expect.element(heading).toBeVisible();
  await page.getByRole("link", { name: "Go on to “The Scene way”" }).click();
  await expect.poll(app.address).toBe(`/phrases/${nextScene}`);
  await hear(app);
  await app.router.navigate({ to: "/" });
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  await expect.element(heading).not.toBeInTheDocument();
});

test("with the longest name of a Scene the end of the day still fits a small phone", async () => {
  const app = await openHome(met, 1, met, false, longNameCatalog);
  await finishTheDay(app);
  await expect.element(page.getByText(/Learn “When something goes wrong”/)).toBeVisible();
  expectDoneFits();
  expectWayOnInSight();
});

test("a Topic chosen once the day is done stands first, over the phrases to repeat", async () => {
  const app = await openHome();
  await finishTheDay(app);
  await page.getByRole("button", { name: "Choose a Topic" }).click();
  await page.getByRole("button", { name: /^The Topic getting-around/ }).click();
  await expect
    .element(page.getByRole("heading", { name: "“The Topic getting-around” comes next" }))
    .toBeVisible();
  await expect
    .element(page.getByText(/^You have done everything for today, .* waits at phrase 11 /))
    .toBeVisible();
  const goOn = page.getByRole("link", { name: "Start “The Topic getting-around”" });
  const offer = page.getByRole("link", { name: /^Repeat 3 more phrases/ });
  expect(boxOf(goOn.element()).bottom).toBeLessThanOrEqual(boxOf(offer.element()).top);
});

test("a phone that was closed overnight starts the next day when it is opened again", async () => {
  const app = await openHome();
  await finishTheDay(app);
  await expect.element(page.getByText("That is all for today")).toBeVisible();
  await app.clock.sleep(24 * 60 * 60 * 1000);
  document.dispatchEvent(new Event("visibilitychange"));
  await expect.element(page.getByText("That is all for today")).not.toBeInTheDocument();
  await expect.poll(stepOfNow).toContain("Repeat 4 phrases");
});

test("Finish over the first of the three leaves them all, and no old phrase comes any more today", async () => {
  const app = await openHome();
  await finishTheDay(app);
  await page.getByRole("link", { name: /^Repeat 3 more phrases/ }).click();
  await expect.element(trail(1, 3)).toBeInTheDocument();
  await pressButton(page.getByRole("button", { name: "Finish" }));
  await expect.poll(app.address).toBe("/");
  await expect.element(page.getByRole("link", { name: /more phrases/ })).not.toBeInTheDocument();
  await pressButton(page.getByRole("link", { name: "Go on to “The Scene way”" }));
  await expect.element(title()).toHaveTextContent(meaningOf(nextScene));
  expect(app.address()).toBe(`/phrases/${nextScene}`);
  await app.router.navigate({ to: "/" });
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  await expect.poll(stepOfNow).toContain("Learn “The Scene way”");
});

test("where the Topic ends too, the end of the day leads to the next new Topic", async () => {
  const following = content.topics[1];
  const app = await openHome(course.slice(0, -3));
  await pressButton(wayOn());
  await pressButton(page.getByRole("button", { name: /new phrases$/i }));
  await goTo(app, course.at(-1));
  await pressButton(page.getByRole("link", { name: "Finish" }));
  await page.getByRole("link", { name: `Go on to “${following?.title}”` }).click();
  await expect.poll(app.address).toBe(`/phrases/${following?.scenes[0]?.phrases[0]?.id}`);
});

test("the same phrase opened from Phrases, a link or Saved leads on as always", async () => {
  const app = await openHome();
  await leaveFirstPart();
  await app.router.navigate({ to: "/phrases/$id", params: { id: lastNew } });
  await expect.element(title()).toHaveTextContent(meaningOf(lastNew));
  await expect.element(page.getByRole("link", { name: "Next phrase" })).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "Finish", exact: true }))
    .not.toBeInTheDocument();
});

test("where four or fewer are old, the last new phrase ends the day with Finish", async () => {
  const app = await openHome(met.slice(0, 7), 1, met.slice(0, 4));
  await leaveFirstPart();
  await expect.element(page.getByRole("link", { name: "Next phrase" })).toBeVisible();
  await goToTheLastNewOne(app);
  await expect.element(page.getByText("“The Scene snack” ends here.").first()).toBeVisible();
  await expect.element(page.getByText(/^Next: /)).not.toBeInTheDocument();
  await hear(app);
  await page.getByRole("link", { name: "Finish" }).click();
  await expect.poll(app.address).toBe("/");
  await expect.element(page.getByText("That is all for today")).toBeVisible();
});

const gap = [...course.slice(0, 5), ...course.slice(6, 10)];

test("from Home Next passes over what is done, and the line under the phrase names the Scene that comes", async () => {
  const app = await openHome(gap, 0);
  await page.getByRole("link", { name: /^Continue: / }).click();
  await expect.element(title()).toHaveTextContent(meaningOf(course[5]));
  await expect.poll(endLines).toContain("“The Scene snack” ends here. Next: “The Scene way”");
  await hear(app);
  await pressButton(page.getByRole("link", { name: "Next phrase" }));
  await expect.poll(app.address).toBe(`/phrases/${course[10]}`);
  await expect.element(title()).toHaveTextContent(meaningOf(course[10]));
  await pressButton(page.getByRole("link", { name: "Next phrase" }));
  await expect.poll(app.address).toBe(`/phrases/${course[11]}`);
});

test("opened from the list, the same phrase leads on in the order of the list", async () => {
  const app = await openHome(gap, 0);
  await app.router.navigate({ to: "/phrases/$id", params: { id: course[5] ?? "" } });
  await expect.element(page.getByText("“The Scene snack” begins here.").first()).toBeVisible();
  await pressButton(page.getByRole("link", { name: "Next phrase" }));
  await expect.poll(app.address).toBe(`/phrases/${course[6]}`);
});

test("where nothing new is left in the Topic, Next is Done and leads back to Learn", async () => {
  const app = await openHome(
    course.filter((id) => id !== course[5]),
    0,
  );
  await pressButton(page.getByRole("link", { name: /^Continue: / }));
  await expect.element(page.getByText("“The Topic first-days” ends here.").first()).toBeVisible();
  await page.getByRole("link", { name: "Done", exact: true }).click();
  await expect.poll(app.address).toBe("/");
});

test("somebody who repeats everything goes through all of it", async () => {
  const all = content.phrases.map(({ id }) => id);
  const app = await openHome(all, 0);
  await page.getByRole("link", { name: /^Repeat: / }).click();
  const from = app.address();
  await pressButton(page.getByRole("link", { name: "Next phrase" }));
  const at = all.indexOf(from.replace("/phrases/", ""));
  await expect.poll(app.address).toBe(`/phrases/${all[at + 1]}`);
});

test("somebody who hears every old phrase again and the new ones sees that the day is done, also after a visit elsewhere", async () => {
  const old = course.slice(0, 2);
  const app = await openHome(old);
  await pressButton(wayOn());
  await hear(app);
  await pressButton(page.getByRole("button", { name: "Next phrase" }));
  await expect.element(title()).toHaveTextContent(meaningOf(old[1]));
  await hear(app);
  await pressButton(page.getByRole("button", { name: /new phrases$/i }));
  for (const id of course.slice(2, 5)) {
    await expect.element(title()).toHaveTextContent(meaningOf(id));
    await hear(app);
    await page.getByRole("link", { name: id === course[4] ? "Finish" : "Next phrase" }).click();
  }
  const heading = page.getByRole("heading", { level: 2, name: "That is all for today" });
  await expect.element(heading).toBeVisible();
  await app.router.navigate({ to: "/phrases" });
  await app.router.navigate({ to: "/" });
  await expect.element(heading).toBeVisible();
});

test("the first day ends after its Scene too", async () => {
  const app = await openHome(met, 0);
  await pressButton(page.getByRole("link", { name: /^Continue: / }));
  await goToTheLastNewOne(app);
  await pressButton(page.getByRole("link", { name: "Finish" }));
  await expect.poll(app.address).toBe("/");
  await expect.element(page.getByText("That is all for today")).toBeVisible();
  expect(steps()).toEqual(["Learn “The Scene snack”, done5 phrases"]);
});

test("one that the Learner did not remember is kept, also when they say so before the sound ends", async () => {
  const app = await openHome();
  await pressButton(wayOn());
  await page.getByRole("button", { name: "Play your line" }).click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  app.audio.setClipTime({ position: 0.4, length: 1 });
  await twoFrames();
  await page.getByRole("button", { name: "I forgot it. Show it again tomorrow" }).click();
  app.audio.finish();
  await expect.poll(() => kept(app).lines).toContainEqual([met[0], { days: 2, last: dayOf(0) }]);
  expect(kept(app).missed).toEqual([met[0]]);
});

test.each([
  ["a phone", 390, "/earlier"],
  ["a desktop", 1280, "/"],
])(
  "on %s the way back from “How to read the sounds” leads to the same old phrase",
  async (_, width, path) => {
    await page.viewport(width, 844);
    const last = dayOf(1);
    const ids = ["hello", "my-name-sam", "from-uk", "whats-your-name"];
    const local = new Map([
      [placesKey, JSON.stringify({ opened: ids, recent: ids })],
      [metDaysKey, JSON.stringify({ last, lines: ids.map((id) => [id, { days: 1, last }]) })],
    ]);
    const app = await mountApp(path, { content: wholeLibrary, local });
    const heading = page.getByRole("heading", { name: "My name's Sam", exact: true });
    await expect.element(page.getByText(/^1 of 4/).first()).toBeVisible();
    await pressButton(page.getByRole("button", { name: "Next phrase" }));
    await expect.element(heading).toBeVisible();
    await page.getByRole("button", { name: /^Play/ }).click();
    await expect.poll(() => app.audio.started).toHaveLength(1);
    app.audio.setClipTime({ position: 0.4, length: 1 });
    await twoFrames();
    app.audio.finish();
    const sounds = page.getByRole("link", { name: /How to read the sounds/ });
    await sounds.hover();
    expect(underlinedIn(sounds.element())).toEqual(["How to read the sounds"]);
    await sounds.click();
    await expect.poll(app.address).toMatch(/^\/sounds/);
    app.router.history.back();
    await expect.poll(app.address).toBe(path);
    await expect.element(heading).toBeVisible();
    await expect.element(page.getByText(/^2 of 4/).first()).toBeVisible();
    await pressButton(page.getByRole("button", { name: "Next phrase" }));
    await expect
      .element(page.getByRole("heading", { name: "I'm from the UK", exact: true }))
      .toBeVisible();
  },
);

test("the bookmark in the header saves an old phrase, and the next one is not saved", async () => {
  const app = await openHome();
  app.clock.hold();
  await pressButton(wayOn());
  const save = page.getByRole("button", { name: "Save phrase" });
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.element(page.getByText("Saved on this device")).toBeVisible();
  await expect.poll(app.stored).toEqual([met[0]]);
  expectNoHorizontalOverflow(only("main > header"));
  await pressButton(page.getByRole("button", { name: "Next phrase" }));
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  await expect.element(placeOf(2, 4)).toBeVisible();
});

test("the warning of a phrase stands on its page before Play and after it", async () => {
  const { id = "" } = warningCatalog.phrases[0] ?? {};
  const app = await openHome([id, ...met.slice(1)], 1, undefined, false, warningCatalog);
  await pressButton(wayOn());
  const warning = page.getByText("Only for real danger", { exact: true });
  await expect.element(warning).toBeVisible();
  const before = boxOf(warning.element());
  await hear(app);
  await expect.element(warning).toBeVisible();
  expect(boxOf(warning.element())).toEqual(before);
});

test("two old phrases are two strokes, and they stay one step until both are done", async () => {
  await openHome(met.slice(0, 2));
  await pressButton(wayOn());
  await expect.element(placeOf(1, 2)).toBeInTheDocument();
  await pressButton(page.getByRole("button", { name: "Next phrase" }));
  await pressButton(page.getByRole("link", { name: "Back to Learn" }));
  await expect.poll(stepOfNow).toContain("Repeat 2 phrases");
});

test("the page fits a small phone, and with text twice as large nothing stands outside of it", async () => {
  await openHome();
  await pressButton(wayOn());
  await expect.element(title()).toBeVisible();
  await expect.poll(() => document.querySelector('[data-slot="tone-syllables"]')).not.toBeNull();
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(640);
  expectTargets(page.getByRole("main").element());
  expectInside();
  await zoomText(2);
  expectInside();
});

test("at 360 px the 14 strokes of a long second part stand between the buttons, also with large text", async () => {
  await openSecondPart(360);
  await expect.element(page.getByText("1 of 14", { exact: true })).not.toBeVisible();
  expectBetweenButtons(trail(1, 14).element());
  await zoomText(2);
  expectInside();
});

test("at 320 px, where the 14 strokes have no room, a number says how far the Learner is", async () => {
  await openSecondPart(320);
  const place = page.getByText("1 of 14", { exact: true });
  await expect.element(place).toBeVisible();
  expectBetweenButtons(place.element());
  await zoomText(2);
  expectInside();
});

test("somebody who learned everything today sees Home as always", async () => {
  await openHome(met, 0);
  await expect.element(page.getByRole("link", { name: /^Continue: / })).toBeVisible();
  expect(steps()).toEqual(["Learn “The Scene snack”2 of 5 doneThe Topic first-days"]);
});

/** The program of today, step by step. */
function steps(): string[] {
  return [...document.querySelectorAll('[data-slot="day-steps"] li')].map(
    ({ textContent }) => textContent,
  );
}

function stepOfNow(): string | undefined {
  return document.querySelector('[data-slot="day-steps"] [aria-current="step"]')?.textContent;
}

/** Those of this phrase and of the ones beside it, which a swipe shows. */
function endLines(): string[] {
  const lines = document.querySelectorAll('[data-slot="end-line"]');
  return [...lines].map(({ textContent }) => textContent);
}

async function openSecondPart(width: number) {
  await page.viewport(width, 640);
  const local = secondPartOfALongDay(dayOf(1), dayOf(0));
  await mountApp("/earlier", { content: longDayCatalog, local });
  await expect.element(page.getByRole("button", { name: "Finish" })).toBeVisible();
}

function expectBetweenButtons(element: Element) {
  const { left, right } = boxOf(element);
  const back = boxOf(page.getByRole("link", { name: "Back to Learn" }).element());
  const finish = boxOf(page.getByRole("button", { name: "Finish" }).element());
  expect(left).toBeGreaterThanOrEqual(back.right);
  expect(right).toBeLessThanOrEqual(finish.left);
}

async function leaveFirstPart() {
  await pressButton(wayOn());
  await pressButton(page.getByRole("button", { name: /new phrases$/i }));
  await expect.element(title()).toHaveTextContent(meaningOf(next));
}

function expectDoneFits() {
  for (const part of only('[data-slot="day-done"]').children) expectNoHorizontalOverflow(part);
}

/** The offer and the way on stand over the tab bar before any scrolling. The exercises under it may need some. */
function expectWayOnInSight() {
  const goOn = boxOf(page.getByRole("link", { name: /^Go on to / }).element());
  expect(goOn.bottom).toBeLessThanOrEqual(boxOf(page.getByRole("navigation").element()).top);
}

async function finishTheDay(app: MountedApp) {
  await leaveFirstPart();
  await goToTheLastNewOne(app);
  await pressButton(page.getByRole("link", { name: "Finish" }));
  await expect.poll(app.address).toBe("/");
}

function goToTheLastNewOne(app: MountedApp) {
  return goTo(app, lastNew);
}

async function goTo(app: MountedApp, id: string | undefined) {
  while (app.address() !== `/phrases/${id}`) {
    const from = app.address();
    await pressButton(page.getByRole("link", { name: "Next phrase" }));
    await expect.poll(app.address).not.toBe(from);
  }
  await expect.element(title()).toHaveTextContent(meaningOf(id));
}

interface OnDevice {
  lines: [string, { days: number; last: string }][];
  missed?: string[];
}

const devices = new WeakMap<MountedApp, Map<string, string>>();

/** Those of `ids` that are not `old` were learned today. */
async function openHome(
  ids: readonly string[] = met,
  daysAgo = 1,
  old = ids,
  hasNoWord = false,
  catalog = content,
): Promise<MountedApp> {
  const last = dayOf(daysAgo);
  const lines = ids.map((id) => [id, { days: 1, last: old.includes(id) ? last : dayOf(0) }]);
  const local = new Map([
    [placesKey, JSON.stringify({ opened: ids, recent: ids.toReversed() })],
    [metDaysKey, JSON.stringify({ last, lines })],
  ]);
  const app = await mountApp("/", { content: catalog, local, hasNoWord });
  devices.set(app, local);
  return app;
}

function kept(app: MountedApp): OnDevice {
  return JSON.parse(devices.get(app)?.get(metDaysKey) ?? "{}");
}

function dayOf(daysAgo: number): string {
  const day = new Date(day0.getFullYear(), day0.getMonth(), day0.getDate() - daysAgo, 12);
  const [month, date] = [day.getMonth() + 1, day.getDate()].map((n) => String(n).padStart(2, "0"));
  return `${day.getFullYear()}-${month}-${date}`;
}

async function hear({ audio }: MountedApp) {
  const before = audio.started.length;
  await pressButton(page.getByRole("button", { name: "Play your line" }));
  await expect.poll(() => audio.started.length).toBe(before + 1);
  audio.setClipTime({ position: 0.4, length: 1 });
  await twoFrames();
  audio.finish();
}

function twoFrames() {
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(resolve));
  });
}

/** The word under Next is wider than its button, as on the page of a phrase, but it stays on the screen. */
function expectInside() {
  expectNoHorizontalOverflow(only("main > header"));
  expectNoHorizontalOverflow(only('[data-slot="card-head"]'));
  for (const caption of document.querySelectorAll('[data-slot="key-caption"]')) {
    expect(boxOf(caption).right).toBeLessThanOrEqual(window.innerWidth);
  }
}

function wayOn() {
  return page.getByRole("link", { name: /^Repeat (one phrase|\d+ phrases)$/ });
}

function title() {
  return page.getByRole("heading", { level: 1 });
}

/** The words right over the phrase, which are there on every phone. */
function placeOf(at: number, of: number) {
  return page.getByText(`${at} of ${of} from earlier days`);
}

function trail(at: number, of: number) {
  return page.getByRole("img", { name: `Phrases from earlier days, ${at} of ${of}` });
}

function meaningOf(id: string | undefined): string {
  return asTitle(content.phrases.find((phrase) => phrase.id === id)?.meaning ?? "");
}

function firstWord(): Element {
  return only('[data-slot="tone-syllable-text"]');
}

function firstStroke(): Element {
  return only('[data-slot="tone-stroke"]');
}

function only(selector: string): Element {
  const element = document.querySelector(selector);
  if (element === null) throw new Error(`no ${selector}`);
  return element;
}

function isHidden(element: Element): boolean {
  return getComputedStyle(element).visibility === "hidden";
}

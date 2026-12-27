import type { ContentCatalog } from "@streetthai/content";
import { afterEach, describe, expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { lastAccessKey } from "../src/billing/last-access.ts";
import { placesKey } from "../src/features/topics/places.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { learnedToday } from "./home-source.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  settle,
} from "./screen-checks.ts";
import { topicCatalog } from "./topic-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const greetings = ["how-much", "takeaway", "delicious"];
const everyFree = [...greetings, "pay-cash"];
const everyPhrase = [...everyFree, "pay-by-card", "split-bill"];
const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const hadPass = [
  [
    lastAccessKey,
    JSON.stringify({
      learnerId: learner.learnerId,
      paidUntil: daysAfter(20).toISOString(),
      endedAt: null,
    }),
  ],
] as const;
const allFree = "You have finished all the free phrases";
const all = "You have finished all the phrases";
const topicDone = "You have finished “The Topic greetings”";

useAppPage("finished-test", [390, 844]);

afterEach(resetZoom);

describe("Home on a phone, once every phrase was opened", () => {
  test("says that the free phrases are finished, keeps every stroke in colour and offers to repeat", async () => {
    await open("/", everyFree);
    await expect.element(heading(allFree)).toBeVisible();
    const main = page.getByRole("main").element();
    expect(main.textContent).toContain(
      "You can repeat them, and they stay finished. For the Topics with a lock, you need the paid Thailand Pass.",
    );
    expect(slots("path-stroke-done")).toBe(slots("path-stroke"));
    await expect.element(link("Repeat: How much is this?")).toBeVisible();
    await expect
      .element(page.getByText("Repeat from: How much is this? 1 of 2."))
      .toBeInTheDocument();
    expect(main.textContent).not.toMatch(/\bNext\b|\bStart\b|\$|%/);
  });

  test("leads to the list of the Topics, and Back returns to the same link", async () => {
    const app = await open("/", everyFree);
    await link("the Topics with a lock").click();
    await expect.element(link("The Topic shopping, 2 phrases, locked")).toBeVisible();
    expect(app.address()).toBe("/phrases");
    app.router.history.back();
    await expect.element(link("the Topics with a lock")).toHaveFocus();
  });

  test("goes on through the phrases from the one that was repeated last", async () => {
    const app = await open("/", everyFree);
    await link("Repeat: How much is this?").click();
    await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
    await app.router.navigate({ to: "/" });
    await expect.element(link("Repeat: I'll take it to go, please")).toBeVisible();
    await expect.element(heading(allFree)).toBeVisible();
  });

  test("says nothing about the Pass to a Learner who has it", async () => {
    await open("/", everyPhrase, withPass);
    await expect.element(heading(all)).toBeVisible();
    expect(page.getByRole("main").element().textContent).not.toContain("Pass");
    expect(link("the Topics with a lock").elements()).toEqual([]);
  });

  test("shows the first paid phrase to a Learner who has just got the Pass", async () => {
    await open("/", everyFree, withPass);
    await expect.element(page.getByText("The Topic shopping", { exact: true })).toBeVisible();
    await expect.element(heading("You have finished “The Topic first-days”")).toBeVisible();
    await expect.element(link("Start: Do you take cards?")).toBeVisible();
    expect(heading(allFree).elements()).toEqual([]);
  });
});

test.each([
  { width: 390, height: 844, zoom: 1 },
  { width: 360, height: 640, zoom: 1 },
  { width: 320, height: 568, zoom: 1 },
  { width: 844, height: 390, zoom: 1 },
  { width: 360, height: 740, zoom: 2 },
])("the finished Home fits $width x $height at zoom $zoom", async ({ width, height, zoom }) => {
  await page.viewport(width, height);
  await open("/", everyFree);
  await expect.element(heading(allFree)).toBeVisible();
  if (zoom > 1) await zoomText(zoom);
  const main = page.getByRole("main").element();
  expectNoHorizontalOverflow(main);
  expectReadable(main);
  const path = main.querySelector('[data-slot="scene-path"]');
  if (path === null) throw new Error("Home has no path");
  expectNoOverlap([...main.querySelectorAll("p:not(.sr-only), h2, a:not(p a)"), path]);
});

test.each([
  [390, 844],
  [360, 640],
  [320, 568],
  [844, 390],
  [667, 375],
])("at %i x %i Repeat stands above the tab bar, without scrolling", async (width, height) => {
  await page.viewport(width, height);
  await open("/", freeIds(frozenCatalog), { content: frozenCatalog });
  const repeat = page.getByRole("link", { name: /^Repeat: / });
  await expect.element(repeat).toBeVisible();
  expect(slots("path-stroke")).toBeGreaterThan(3);
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(height);
  const bar = page.getByRole("navigation").element().getBoundingClientRect();
  expect(boxOf(repeat.element()).bottom).toBeLessThanOrEqual(bar.top);
});

test("a finger hits the link in the sentence 22 px over and under its middle", async () => {
  await open("/", everyFree);
  const way = link("the Topics with a lock");
  await expect.element(way).toBeVisible();
  const { left, width, top, height } = boxOf(way.element());
  const middle = top + height / 2;
  for (const y of [middle - 22, middle, middle + 22]) {
    expect(document.elementFromPoint(left + width / 2, y)).toBe(way.element());
  }
});

describe.each([
  ["a phone", 390, 844],
  ["a desktop", 1280, 800],
])("while the access is not known, on %s", (_screen, width, height) => {
  test("Home says what is finished and nothing about the Pass", async () => {
    await page.viewport(width, height);
    await open("/", everyFree, { signedInAs: learner, neverAnswers: true });
    await expect.element(heading(allFree)).toBeVisible();
    await expect
      .element(page.getByText("You can repeat them, and they stay finished.", { exact: true }))
      .toBeVisible();
    expect(page.getByRole("main").element().textContent).not.toContain("Pass");
  });

  test("a Learner who had the Pass sees no message before the answer", async () => {
    await page.viewport(width, height);
    document.documentElement.dataset["place"] = "";
    onTestFinished(() => {
      delete document.documentElement.dataset["place"];
    });
    await open("/", everyFree, { signedInAs: learner, neverAnswers: true }, hadPass);
    await expect.poll(() => document.querySelector('[data-slot="finished-note"]')).not.toBeNull();
    const note = document.querySelector('[data-slot="finished-note"]');
    expect(note?.checkVisibility({ visibilityProperty: true })).toBe(false);
  });

  test("the Pass that is known after a touch takes the message away and keeps the phrase", async () => {
    await page.viewport(width, height);
    const held = Promise.withResolvers<void>();
    await open("/", everyFree, {
      signedInAs: learner,
      serve: (server) => {
        server.passUntil(daysAfter(30));
        const pass = server.answer;
        server.answer = () => held.promise.then(pass);
      },
    });
    await expect.element(heading(allFree)).toBeVisible();
    await userEvent.keyboard("{Tab}");
    held.resolve();
    await expect.element(heading(allFree)).not.toBeInTheDocument();
    expect(page.getByRole("main").element().textContent).toContain("How much is this?");
    expect(page.getByText(all).elements()).toEqual([]);
  });
});

test("after a Pass ended Home is finished with the free phrases only", async () => {
  await open("/", everyPhrase, {
    signedInAs: learner,
    serve: (server) => server.free(daysAfter(-20)),
  });
  await expect.element(heading(allFree)).toBeVisible();
  await expect.element(link("the Topics with a lock")).toBeVisible();
});

describe("Home between two Topics", () => {
  const canSay = "You can ask for the price, take food with you and say that it was good, in Thai.";
  const content: ContentCatalog = {
    ...topicCatalog,
    topics: topicCatalog.topics.map((topic) =>
      topic.id === "greetings" ? { ...topic, canSay } : topic,
    ),
  };

  test("says what is finished and what the Learner can say now, and has one way on", async () => {
    await open("/", greetings, { content });
    await expect.element(heading(topicDone)).toBeVisible();
    await expect.element(page.getByText(canSay)).toBeVisible();
    await expect.element(page.getByText("New Topic", { exact: true })).toBeVisible();
    await expect.element(page.getByText("The Topic first-days", { exact: true })).toBeVisible();
    await expect.element(page.getByText(/^Each line is one phrase/)).toBeVisible();
    const links = page.getByRole("main").getByRole("link").elements();
    expect(links.map((one) => one.getAttribute("href"))).toEqual(["/phrases/pay-cash"]);
  });

  test("says only what is finished while the Topic has no sentence", async () => {
    await open("/", greetings);
    await expect.element(heading(topicDone)).toBeVisible();
    expect(page.getByRole("main").element().textContent).not.toContain("You can");
  });

  test.each([
    [390, 844],
    [360, 640],
    [320, 568],
    [800, 360],
    [1024, 768],
    [1280, 660],
    [1280, 800],
  ])("at %i x %i it fits without scrolling", async (width, height) => {
    await page.viewport(width, height);
    await open("/", greetings, { content });
    await expect.element(heading(topicDone)).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(height);
    expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
    expectNoHorizontalOverflow(main);
    expectReadable(main, '[data-slot="tone-syllable-text"], h2, p:not(.sr-only)');
  });

  test("on a desktop it stays while the first phrase plays, and goes with Next phrase", async () => {
    await page.viewport(1280, 800);
    await open("/", everyFree, withPass);
    const note = heading("You have finished “The Topic first-days”");
    await expect.element(note).toBeVisible();
    await expect.element(page.getByText("New Topic: The Topic shopping")).toBeVisible();
    await page.getByRole("button", { name: /^Play: / }).click();
    await expect
      .element(page.getByRole("button", { name: /^Play: /, pressed: true }))
      .toBeVisible();
    await expect.element(note).toBeVisible();
    await page.getByRole("button", { name: "Next phrase" }).click();
    await expect.element(note).not.toBeInTheDocument();
  });
});

describe("a finished Topic on a phone", () => {
  test("says so, keeps its rows quiet and leads on to the next Topic", async () => {
    const app = await open("/topics/greetings", greetings);
    await expect.element(page.getByText(topicDone)).toBeVisible();
    await expect.element(page.getByText("Finished", { exact: true })).toBeVisible();
    await link("Next: The Topic first-days").click();
    await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
    expect(app.address()).toBe("/phrases/pay-cash");
  });

  test("repeats from its first phrase, and neither its ticks nor the way on of Home change", async () => {
    const app = await open("/topics/greetings", greetings);
    const repeat = link("Repeat this Topic: How much is this?");
    await repeat.click();
    await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
    expect(app.address()).toBe("/phrases/how-much");
    app.router.history.back();
    await expect.element(repeat).toHaveFocus();
    await repeat.click();
    await page.getByRole("link", { name: /^Next phrase/ }).click();
    await page.getByRole("link", { name: /^Next phrase/ }).click();
    await page.getByRole("link", { name: /^Done/ }).click();
    await expect.element(page.getByText(topicDone)).toBeVisible();
    expect(link("Open: How much is this? Done before.").elements()).toHaveLength(1);
    await expect.element(link("Next: The Topic first-days")).toBeVisible();
    await link("Go to Home").click();
    await expect.element(link("Start: I'll pay in cash")).toBeVisible();
    await expect.element(heading(topicDone)).toBeVisible();
  });

  test.each([
    { width: 390, height: 844, zoom: 1 },
    { width: 360, height: 640, zoom: 1 },
    { width: 320, height: 568, zoom: 1 },
    { width: 320, height: 640, zoom: 2 },
  ])(
    "after Done, at $width x $height and zoom $zoom, Repeat is clear of the button",
    async (room) => {
      await page.viewport(room.width, room.height);
      await open("/phrases/delicious", greetings);
      await page.getByRole("link", { name: /^Done/ }).click();
      const repeat = link("Repeat this Topic: How much is this?");
      await expect.element(repeat).toBeVisible();
      if (room.zoom > 1) {
        await zoomText(room.zoom);
        window.scrollTo(0, document.documentElement.scrollHeight);
      }
      const foot = document.querySelector('[data-slot="screen-footer"] a');
      if (foot === null) throw new Error("the Topic has no button");
      const home = link("Go to Home");
      for (const way of [repeat, home]) {
        await expect
          .poll(() => boxOf(foot).top - boxOf(way.element()).bottom)
          .toBeGreaterThanOrEqual(0);
        expect(boxOf(way.element()).height).toBeGreaterThanOrEqual(44);
      }
      expectNoOverlap([repeat.element(), home.element()]);
      expectNoHorizontalOverflow(page.getByRole("main").element());
    },
  );

  test("says that all is finished once no Topic has anything new, and repeats", async () => {
    const app = await open("/topics/greetings", everyFree);
    await expect.element(link("Repeat this Topic: How much is this?")).toBeVisible();
    await expect.element(page.getByText(allFree)).toBeVisible();
    await link("the Topics with a lock").click();
    await expect.element(link("The Topic shopping, 2 phrases, locked")).toBeVisible();
    expect(app.address()).toBe("/phrases");
  });

  test.each([
    [390, 844],
    [360, 640],
    [320, 568],
  ])("at %i x %i Done leads to the whole message, clear of the button", async (width, height) => {
    await page.viewport(width, height);
    const ids = freeIds(frozenCatalog);
    await open(`/phrases/${ids.at(-1)}`, ids.slice(0, -1), { content: frozenCatalog });
    await page.getByRole("link", { name: /^Done/ }).click();
    const text = page.getByText(/^You can repeat them, and they stay finished/);
    await expect.element(text).toBeVisible();
    const foot = document.querySelector('[data-slot="screen-footer"]');
    if (foot === null) throw new Error("The Topic has no button");
    await expect
      .poll(() => boxOf(foot).top - boxOf(text.element()).bottom)
      .toBeGreaterThanOrEqual(0);
  });

  test("while the access is not known it says nothing about all phrases", async () => {
    await open("/topics/greetings", everyFree, { signedInAs: learner, neverAnswers: true });
    await expect.element(page.getByText(topicDone)).toBeVisible();
    expect(page.getByText(allFree).elements()).toEqual([]);
  });

  test("a Topic with a new phrase says nothing of the kind", async () => {
    await open("/topics/greetings", ["how-much", "takeaway"]);
    await expect.element(link("Continue: It was really delicious")).toBeVisible();
    expect(page.getByText(topicDone).elements()).toEqual([]);
    expect(page.getByText("Finished", { exact: true }).elements()).toEqual([]);
  });
});

describe("on a desktop", () => {
  test.each([
    [1024, 768],
    [1280, 660],
    [1280, 800],
    [1920, 1080],
  ])("at %i x %i Home says that all is finished, without scrolling", async (width, height) => {
    await page.viewport(width, height);
    await open("/", everyFree);
    await expect.element(heading(allFree)).toBeVisible();
    await expect.element(heading("How much is this?")).toBeVisible();
    await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
    expectNoHorizontalOverflow(main);
    expectReadable(main, '[data-slot="tone-syllable-text"], h2');
  });

  test.each([
    [1024, 768],
    [1280, 660],
    [1280, 800],
  ])("at %i x %i the longest free phrase fits on the finished Home", async (width, height) => {
    await page.viewport(width, height);
    const ids = freeIds(frozenCatalog);
    const long = frozenCatalog.phrases
      .filter(({ access }) => access === "free")
      .toSorted((a, b) => b.meaning.length - a.meaning.length)[0];
    const before = ids[ids.indexOf(long?.id ?? "") - 1] ?? "";
    await open("/", [...ids.filter((id) => id !== before), before], { content: frozenCatalog });
    await expect.element(heading(asTitle(long?.meaning ?? ""))).toBeVisible();
    const main = page.getByRole("main").element();
    await settle(main);
    expect(main.scrollHeight).toBeLessThanOrEqual(main.clientHeight);
    expectNoHorizontalOverflow(main);
  });

  test("going on from the last phrase without playing it finishes all, and it does not come back", async () => {
    await page.viewport(1280, 800);
    await open("/", greetings);
    await expect.element(heading("I'll pay in cash")).toBeVisible();
    expect(page.getByText(allFree).elements()).toEqual([]);
    const count = page.getByText(/^\d+ of \d+ opened$/);
    const seen: (string | undefined)[] = [];
    for (const _ of everyFree) {
      await page.getByRole("button", { name: "Next phrase" }).click();
      await expect.element(heading(allFree)).toBeVisible();
      seen.push(document.querySelector("main h2.text-ui-title")?.textContent);
    }
    expect(count.elements()).toEqual([]);
    expect(seen.at(0)).toBe("How much is this?");
    expect(new Set(seen).size).toBe(everyFree.length);
    for (const _ of everyFree) {
      await page.getByRole("button", { name: "Previous phrase" }).click();
      await expect.element(heading(allFree)).toBeVisible();
    }
    expect(count.elements()).toEqual([]);
  });

  test("a finished Topic says so and leads on to the next one", async () => {
    await page.viewport(1280, 800);
    await open("/topics/greetings", greetings);
    await expect.element(link("The Topic greetings, 3 phrases, finished, open")).toBeVisible();
    await expect.poll(() => page.getByText("Finished", { exact: true }).elements()).toHaveLength(2);
    const next = link("Next: The Topic first-days");
    await expect.element(next).toBeVisible();
    expect(boxOf(next.element()).height).toBe(64);
    const key = page.getByText("Enter", { exact: true }).element();
    expect(key.closest("[data-settled]")).toBe(next.element().closest("[data-settled]"));
    expect(page.getByText(allFree).elements()).toEqual([]);
  });

  test.each([
    { width: 1024, height: 640 },
    { width: 1280, height: 720 },
  ])("a finished Topic repeats beside its button at $width x $height", async (room) => {
    await page.viewport(room.width, room.height);
    const app = await open("/topics/greetings", greetings);
    const repeat = link("Repeat this Topic: How much is this?");
    await expect.element(repeat).toBeVisible();
    expectNoOverlap([link("Next: The Topic first-days").element(), repeat.element()]);
    expect(boxOf(repeat.element()).right).toBeLessThanOrEqual(room.width);
    await repeat.click();
    await expect.element(heading("How much is this?")).toBeVisible();
    expect(app.address()).toBe("/phrases/how-much");
  });

  test("the last Topic says that all is finished", async () => {
    await page.viewport(1280, 800);
    await open("/topics/first-days", everyFree);
    await expect.element(page.getByText(allFree)).toBeVisible();
    await expect.element(page.getByRole("link", { name: /^Repeat this Topic: / })).toBeVisible();
    expect(link("the Topics with a lock").elements()).toEqual([]);
  });
});

/** Opens the app on a device where the phrases `opened` were opened today, in this order. */
function open(
  path: string,
  opened: readonly string[],
  setup: AppSetup = {},
  kept: readonly (readonly [string, string])[] = [],
) {
  const local = new Map([
    [placesKey, JSON.stringify({ opened, recent: opened })],
    learnedToday(opened),
    ...kept,
  ]);
  return mountApp(path, { content: topicCatalog, local, ...setup });
}

function freeIds({ phrases }: ContentCatalog): readonly string[] {
  return phrases.filter(({ access }) => access === "free").map(({ id }) => id);
}

function slots(name: string): number {
  return document.querySelectorAll(`[data-slot="${name}"]`).length;
}

function heading(name: string) {
  return page.getByRole("heading", { level: 2, name, exact: true });
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}

import { committedLibrary } from "@streetthai/content/committed";
import { createContentCatalog, libraryFrom, type StudioPack } from "@streetthai/content";
import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { lastAccessKey } from "../src/billing/last-access.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { placesKey } from "../src/features/topics/places.ts";
import {
  boxOf,
  expectBeside,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  framesPassed,
  pressButton,
  settle,
  soundBegins,
  swipeToNext,
} from "./screen-checks.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { topicCatalog, topicLibrary, topicOf } from "./topic-library.ts";
import { zoomText } from "./zoom-text.ts";
import { startFreeDays } from "./start-free-days.ts";

const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const afterPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.free(daysAfter(-20)),
};
const unknown: AppSetup = { signedInAs: learner, neverAnswers: true };

/** The phrases of "First days", as the list on a desktop shows them. */
const free = (frozenCatalog.topics.find(({ id }) => id === "first-days")?.scenes ?? [])
  .flatMap(({ phrases }) => phrases)
  .map(({ id, meaning }) => ({ id, title: asTitle(meaning) }));

useAppPage("topics-test", [390, 844]);

describe("the list on a phone", () => {
  test("without a Pass the free Topics stand first, and the others have a lock and open too", async () => {
    const app = await open("/phrases");
    await expect.element(link("The Topic shopping, 2 phrases, locked")).toBeVisible();
    expect(headings(2)).toEqual(["Free", "With the Thailand Pass"]);
    expect(rowNames()).toEqual([
      "Listen to answers. Opens after six phrases",
      "The Topic greetings, 3 phrases",
      "The Topic first-days, 1 phrase",
      "The Topic shopping, 2 phrases, locked",
    ]);
    await link("The Topic shopping, 2 phrases, locked").click();
    await expect.element(heading("The Topic shopping")).toBeVisible();
    expect(app.address()).toBe("/topics/shopping");
  });

  test("with a Pass all Topics are one list without headings and locks", async () => {
    await open("/phrases", withPass);
    await expect.element(link("The Topic shopping, 2 phrases")).toBeVisible();
    await expect.poll(() => headings(2)).toEqual([]);
    expect(document.querySelectorAll('[data-slot="topic-row"]')).toHaveLength(3);
  });

  test("after a Pass ended it says when, and the locks are back", async () => {
    await open("/phrases", afterPass);
    await expect.element(page.getByText("Your Thailand Pass ended on 6 Jan")).toBeVisible();
    await expect.element(link("Get it again")).toHaveAttribute("href", "/plans");
    await expect.element(link("The Topic shopping, 2 phrases, locked")).toBeVisible();
  });

  test("after a refused payment it says so and leads to the Pass, not to the offer", async () => {
    await open("/phrases", {
      signedInAs: learner,
      serve: (server) => server.refusedAt(daysAfter(-1)),
    });
    await expect
      .element(
        page.getByText(
          "Your last payment did not go through. Everything with a lock is closed until it is paid.",
        ),
      )
      .toBeVisible();
    await expect.element(link("See what to do")).toHaveAttribute("href", "/settings/pass");
    expect(link("Get it again").query()).toBeNull();
    await expect.element(link("The Topic shopping, 2 phrases, locked")).toBeVisible();
  });

  test("while the access is unknown no Topic has a lock, and the rows keep their heights", async () => {
    await open("/phrases", unknown);
    await expect.element(link("The Topic shopping, 2 phrases")).toBeVisible();
    expect(headings(2)).toEqual(["Free", "With the Thailand Pass"]);
    expect(document.querySelector('main [data-slot="locked-topic-row"]')).toBeNull();
    const row = document.querySelector('[data-slot="unknown-topic-row"]');
    expect(boxOf(row ?? document.body).height).toBe(72);
  });

  test("a device that knew an ended Pass shows that until the server answers", async () => {
    const kept = JSON.stringify({
      learnerId: learner.learnerId,
      paidUntil: null,
      endedAt: daysAfter(-20).toISOString(),
    });
    await open("/phrases", { ...unknown, local: new Map([[lastAccessKey, kept]]) });
    await expect.element(page.getByText("Your Thailand Pass ended on 6 Jan")).toBeVisible();
    await expect.element(link("The Topic shopping, 2 phrases, locked")).toBeVisible();
  });
});

describe("a Topic on a phone", () => {
  test("has its line, story, note and Scenes, and Start opens the first phrase", async () => {
    const app = await open("/topics/greetings");
    await expect.element(heading("The Topic greetings")).toBeVisible();
    await expect.element(page.getByText("A day with greetings.")).toBeVisible();
    expect(headings(2)).toEqual(["Sounding polite", "The Scene meet", "The Scene react"]);
    await link("Start: How much is this?").click();
    await expect.element(page.getByRole("button", { name: "Play your line" })).toBeVisible();
    expect(app.address()).toBe("/phrases/how-much");
    expect(app.audio.started).toEqual([]);
  });

  test.each([360, 390])(
    "at %s px the button is as wide as the card of a Build-up, in a free Topic and in a locked one",
    async (width) => {
      await page.viewport(width, 844);
      const content = createContentCatalog("user-testing", committedLibrary);
      const withCard = content.topics.filter(({ scenes }) =>
        scenes.some(({ buildUps }) => buildUps.length > 0),
      );
      const { router } = await open("/phrases", { content });
      for (const [access, name] of [
        ["free", /^Start: /],
        ["pass", /^See the Thailand Pass$/],
      ] as const) {
        const topic = withCard.find((one) => one.access === access);
        if (topic === undefined) throw new Error("no such Topic has a Build-up");
        await router.navigate({ to: "/topics/$id", params: { id: topic.id } });
        await expect
          .element(page.getByRole("heading", { level: 1, name: topic.title }))
          .toBeVisible();
        const act = page.getByRole("link", { name });
        await expect.element(act).toBeVisible();
        const card = page.getByRole("list", { name: "Build a sentence" }).getByRole("link").first();
        for (const box of [boxOf(card.element()), boxOf(act.element())]) {
          expect(box.left).toBeCloseTo(8, 0);
          expect(box.right).toBeCloseTo(width - 8, 0);
        }
      }
    },
  );

  test("Start becomes Continue, which opens the first phrase that is new, and once all are known the button leads on to the next Topic", async () => {
    const app = await open("/topics/greetings");
    for (const [index, [opened, next]] of (
      [
        ["how-much", "Continue: I'll take it to go, please"],
        ["takeaway", "Continue: It was really delicious"],
        ["delicious", "Next: The Topic first-days"],
      ] as const
    ).entries()) {
      await app.router.navigate({ to: "/phrases/$id", params: { id: opened } });
      await button("Play your line").click();
      await soundBegins(app.audio, index + 1);
      await link("Back to The Topic greetings").click();
      await expect.element(link(next)).toBeVisible();
    }
  });

  test("its best-known line plays and stops, and gives way to a row", async () => {
    const { audio } = await open("/topics/greetings");
    const name = "I'll take it to go, please";
    await button(`Play: ${name}`).click();
    await expect.element(button(`Stop: ${name}`)).toBeVisible();
    await button("Play: How much is this?").click();
    await expect.element(button(`Play: ${name}`)).toBeVisible();
    expect(audio.started).toHaveLength(2);
    await expect.element(button("Play: How much is this?")).toHaveAttribute("aria-pressed", "true");
  });

  test("a note opens in its place, and closes again", async () => {
    await open("/topics/greetings");
    const note = button("Sounding polite");
    const text = page.getByText("Every line ends with a polite word.");
    await expect.element(note).toHaveAttribute("aria-expanded", "false");
    await note.click();
    await expect.element(note).toHaveAttribute("aria-expanded", "true");
    await expect.element(text).toBeVisible();
    await pressButton(note);
    await expect.element(note).toHaveAttribute("aria-expanded", "false");
  });

  test("a locked one can be read, plays nothing, and leads to the Pass page and back", async () => {
    const app = await open("/topics/shopping");
    await expect.element(page.getByText("2 phrases with the Thailand Pass")).toBeVisible();
    expect(document.querySelector('main [data-slot="tone-syllables"]')).toBeNull();
    expect(page.getByRole("button", { name: /^Play/ }).elements()).toHaveLength(0);
    const row = link("Do you take cards? Locked. Opens the Thailand Pass.");
    await row.click();
    await expect.poll(app.address).toBe("/plans?topic=shopping");
    await page.getByRole("button", { name: "Close" }).click();
    await expect.element(row).toHaveFocus();
    await expect
      .element(link("See the Thailand Pass"))
      .toHaveAttribute("href", "/plans?topic=shopping");
    expect(app.audio.started).toEqual([]);
  });

  test("a device that knew no Pass shows the locked Topic at once", async () => {
    const note = JSON.stringify({ learnerId: learner.learnerId, paidUntil: null, endedAt: null });
    await open("/topics/shopping", { ...unknown, local: new Map([[lastAccessKey, note]]) });
    await expect.element(link("See the Thailand Pass")).toBeVisible();
  });

  test("a device that knew a Pass shows a paid Topic as text until the access is known", async () => {
    const paidUntil = daysAfter(20).toISOString();
    const note = JSON.stringify({ learnerId: learner.learnerId, paidUntil, endedAt: null });
    await open("/topics/shopping", { ...unknown, local: new Map([[lastAccessKey, note]]) });
    await expect.element(page.getByText("Do you take cards?").first()).toBeVisible();
    expect(link("See the Thailand Pass").query()).toBeNull();
    expect(button("Play: Do you take cards?").query()).toBeNull();
  });

  test("buying the Pass from a locked one opens it, and its phrases play", async () => {
    const app = await open("/plans?topic=shopping", {
      signedInAs: learner,
      serve: (server) => server.free(),
    });
    const title = page.getByRole("heading", { level: 1, name: "Thailand Pass" });
    await expect.element(title).toHaveFocus();
    await expect.element(title).toHaveAccessibleDescription("The Topic shopping");
    await startFreeDays();
    await expect.poll(() => app.paddle.opened).toHaveLength(1);
    app.server.freeDaysUntil(daysAfter(7));
    app.paddle.emit("checkout.completed", "checkout.closed");
    await button("Open The Topic shopping").click();
    await expect.poll(app.address).toBe("/topics/shopping");
    await button("Play: Do you take cards?").last().click();
    await expect.poll(() => app.audio.started).toHaveLength(1);
  });

  test("after buying from the page of a Topic, Back does not lead to the same Topic again", async () => {
    const app = await open("/phrases", {
      signedInAs: learner,
      serve: (server) => server.free(),
    });
    await pressButton(link("The Topic shopping, 2 phrases, locked"));
    await link("See the Thailand Pass").click();
    await startFreeDays();
    await expect.poll(() => app.paddle.opened).toHaveLength(1);
    app.server.freeDaysUntil(daysAfter(7));
    app.paddle.emit("checkout.completed", "checkout.closed");
    await pressButton(button("Open The Topic shopping"));
    await expect.poll(app.address).toBe("/topics/shopping");
    app.router.history.back();
    await expect.poll(app.address).toBe("/phrases");
  });

  test.each([
    ["/plans?topic=greetings", "/topics/greetings"],
    ["/plans?phrase=how-much&list=saved", "/phrases/how-much?list=saved"],
  ])("the address %s, which needs no Pass, leads to what is free", async (path, target) => {
    const app = await open(path);
    await expect.poll(app.address).toBe(target);
    expect(app.router.history.canGoBack()).toBe(false);
  });

  test("while the access is unknown a paid one is text alone", async () => {
    await open("/topics/shopping", unknown);
    await expect.element(page.getByText("Do you take cards?").first()).toBeVisible();
    const main = page.getByRole("main").element();
    const controls = [...main.querySelectorAll("a, button")].map(
      ({ ariaLabel, textContent }) => ariaLabel ?? textContent,
    );
    expect(controls).toEqual(["Back to Phrases", "At a stall"]);
    expect(main.textContent).not.toContain("Thailand Pass");
  });

  test("with a Pass a paid one asks for its own pack alone, and its rows play once it is there", async () => {
    const packs = slowPacks();
    await open("/topics/shopping", { ...withPass, content: packs.content });
    await expect.poll(countRows).toEqual([0, 2]);
    const plain = rowHeights("plain-row");
    packs.arrive();
    await expect.poll(countRows).toEqual([2, 0]);
    expect(Math.abs((plain[0] ?? 0) - (rowHeights("phrase-row")[0] ?? 0))).toBeLessThan(1);
    expect(packs.asked).toEqual(["shopping"]);
  });

  test("a pack that does not load leaves rows that open the phrase", async () => {
    const packs = slowPacks();
    await open("/topics/shopping", { ...withPass, content: packs.content });
    packs.fail();
    await expect.poll(countRows).toEqual([0, 2]);
    await expect
      .element(link("Open: Do you take cards?"))
      .toHaveAttribute("href", "/phrases/pay-by-card");
  });

  test("the way back from a phrase finds the row that opened it, with its arrow, and Start too", async () => {
    await open("/topics/greetings");
    const arrow = page.getByRole("link", { name: /^Open: It was really delicious\./ });
    const row = button("Play: It was really delicious.");
    const back = link("Back to The Topic greetings");
    await row.click();
    await arrow.click();
    await back.click();
    await expect.element(arrow).toHaveFocus();
    expect(getComputedStyle(arrow.element()).opacity).toBe("1");
    await page.getByRole("link", { name: /^(Start|Continue): / }).click();
    await pressButton(back);
    await expect.element(page.getByRole("link", { name: /^(Start|Continue): / })).toHaveFocus();
  });

  test.each(["the arrow", "the browser"])(
    "after Next phrase the way back by %s leads to the last phrase, in sight",
    async (by) => {
      await page.viewport(390, 560);
      const app = await mountApp("/topics/first-days");
      const [first] = free;
      const last = free.at(-1);
      if (first === undefined || last === undefined) throw new Error("the Topic has no phrases");
      await expect.poll(() => arrowOf(first)).toBeDefined();
      const arrow = arrowOf(first);
      if (arrow instanceof HTMLElement) arrow.click();
      await expect.poll(app.address).toBe(`/phrases/${first.id}`);
      for (const { id } of free.slice(1)) {
        await link("Next phrase").click();
        await expect.poll(app.address).toBe(`/phrases/${id}`);
      }
      await expect.element(heading(last.title)).toBeVisible();
      if (by === "the browser") app.router.history.back();
      else await link("Back to First days").click();
      await expect.poll(app.address).toBe("/topics/first-days");
      await expect.poll(() => document.activeElement === arrowOf(last)).toBe(true);
      await framesPassed();
      const { top, bottom } = boxOf(document.activeElement ?? document.body);
      expect(top).toBeGreaterThanOrEqual(0);
      const act = document.querySelector("main .screen-act") ?? document.body;
      expect(bottom).toBeLessThanOrEqual(boxOf(act).top);
    },
  );

  test("Next phrase and the way back to the first one keep Start as the place to go back to", async () => {
    const app = await mountApp("/topics/first-days");
    await page.getByRole("link", { name: /^Start: / }).click();
    await expect.poll(app.address).toBe(`/phrases/${free[0]?.id}`);
    await pressButton(link("Back to First days"));
    await expect.element(page.getByRole("link", { name: /^Start: / })).toHaveFocus();
    await page.getByRole("link", { name: /^Start: / }).click();
    await pressButton(link("Next phrase"));
    await expect.poll(app.address).toBe(`/phrases/${free[1]?.id}`);
    await pressButton(link("Back to First days"));
    await expect
      .poll(() => document.activeElement?.getAttribute("aria-label"))
      .toMatch(new RegExp(`^Open: ${free[1]?.title}`));
  });

  test("a swipe goes on in the Topic, and after its last phrase nothing opens", async () => {
    const app = await open("/phrases/takeaway");
    await expectBeside("after", "It was really delicious");
    swipeToNext();
    await expect.element(heading("It was really delicious")).toBeVisible();
    await expect
      .element(page.getByText(/^Phrase \d+ of \d+: It was really delicious$/))
      .toBeInTheDocument();
    swipeToNext();
    await framesPassed();
    expect(app.address()).toBe("/phrases/delicious");
  });

  test("Next phrase keeps the focus and leads through the Topic to Done, which finds the last row again", async () => {
    const app = await open("/phrases/takeaway");
    const onward = link("Next phrase");
    await onward.click();
    await expect.element(heading("It was really delicious")).toBeVisible();
    const done = link("Done");
    await expect.element(done).toHaveFocus();
    await done.click();
    await expect.element(link("Open: It was really delicious. Done before.")).toHaveFocus();
    await expect.element(link("Open: It was really delicious. Done before.")).toBeInViewport();
    expect(app.address()).toBe("/topics/greetings");
  });

  test("a reaction says when to say it, where others show what they may say", async () => {
    await open("/phrases/delicious");
    await expect.element(page.getByText("You like the food")).toBeVisible();
    expect(page.getByRole("button", { name: /They may say/ }).query()).toBeNull();
  });

  test("the old link of a retired phrase leads to the phrase that replaced it, inside its list", async () => {
    const retired = new Map([["to-go", "takeaway"]]);
    const content = createContentCatalog("internal", libraryFrom(topicLibrary), [], retired);
    const app = await open("/phrases/to-go?list=saved", { content });
    await expect.poll(app.address).toBe("/phrases/takeaway?list=saved");
  });

  test("the Pass page of a retired phrase shows the phrase that replaced it", async () => {
    const retired = new Map([["card-please", "pay-by-card"]]);
    const content = createContentCatalog("internal", libraryFrom(topicLibrary), [], retired);
    await open("/plans?phrase=card-please", { content });
    await expect.element(page.getByText("Do you take cards?")).toBeVisible();
  });

  test("Play on the line of a pack that did not load says so, and plays once it loads", async () => {
    const network = { isOffline: true };
    const app = await open("/topics/shopping", { ...withPass, content: flakyPacks(network) });
    const play = button("Play: Do you take cards?");
    await play.click();
    await expect.element(page.getByRole("alert")).toBeVisible();
    network.isOffline = false;
    await play.click();
    await expect.poll(() => app.audio.started).toHaveLength(1);
    await expect.element(page.getByRole("alert")).not.toBeInTheDocument();
  });

  test("an address without a Topic says so", async () => {
    await open("/topics/nowhere").catch(() => undefined);
    await expect
      .element(page.getByText(/not found|Not Found|doesn't exist/i).first())
      .toBeVisible();
  });
});

describe.each([
  ["a free Topic", "/topics/long", {}],
  ["a locked Topic", "/topics/shopping", {}],
  ["the list", "/phrases", afterPass],
] as const)("%s", (_, path, setup) => {
  test.each([
    [360, 1],
    [360, 2],
    [1024, 1],
    [1280, 1],
    [1920, 1],
  ])("fits, reads and can be tapped at %i px and zoom %i", async (width, zoom) => {
    await page.viewport(width, width < 1000 ? 640 : 800);
    await zoomText(zoom);
    await open(path, { ...setup, content: longCatalog });
    const main = page.getByRole("main").element();
    await expect.element(main).toBeVisible();
    for (const theme of ["light", "dark"]) {
      document.documentElement.classList.toggle("dark", theme === "dark");
      await settle(main);
      expectReadable(main);
    }
    if (width < 1000) {
      expectNoHorizontalOverflow(main);
      expectTargets(main);
      return;
    }
    for (const scroller of main.querySelectorAll("[data-ride-scroller], .overflow-y-auto")) {
      expect(scroller.scrollWidth).toBeLessThanOrEqual(scroller.clientWidth);
    }
  });
});

describe("on a desktop", () => {
  beforeEach(async () => {
    await page.viewport(1280, 800);
  });

  test("Phrases opens the Topic the Learner is in, and later the one that was open last", async () => {
    const app = await open("/phrases/pay-cash");
    await app.router.navigate({ to: "/phrases" });
    await expect.element(link("The Topic first-days, 1 phrase, open")).toBeVisible();
    await pressButton(link("The Topic shopping, 2 phrases, locked"));
    await expect.element(heading("The Topic shopping")).toBeVisible();
    await app.router.navigate({ to: "/phrases" });
    await expect.element(link("The Topic shopping, 2 phrases, locked, open")).toBeVisible();
    expect(app.address()).toBe("/phrases");
  });

  test("Up and Down walk through all Topics in silence and add no step to Back", async () => {
    const app = await open("/topics/greetings");
    await expect.element(heading("The Topic greetings")).toBeVisible();
    const before = app.router.history.length;
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(heading("The Topic first-days")).toBeVisible();
    await userEvent.keyboard("{ArrowDown}");
    await expect.element(heading("The Topic shopping")).toBeVisible();
    await expect.element(link("The Topic shopping, 2 phrases, locked, open")).toHaveFocus();
    expect([app.router.history.length, app.audio.started]).toEqual([before, []]);
  });

  test("at the end of the scroll the last phrases stand clear of the fade above Start", async () => {
    await page.viewport(1024, 500);
    await open("/topics/greetings");
    await expect.element(link("Start: How much is this?")).toBeVisible();
    const foot = document.querySelector('[data-slot="screen-footer"]') ?? document.body;
    const stage = foot.closest("[data-ride-scroller]");
    stage?.scrollTo({ top: stage.scrollHeight, behavior: "instant" });
    const fade = Number.parseFloat(getComputedStyle(foot, "::before").height);
    expect(fade).toBeGreaterThan(0);
    for (const row of stage?.querySelectorAll("section li") ?? []) {
      expect(boxOf(row).bottom).toBeLessThanOrEqual(boxOf(foot).top - fade);
    }
  });

  test.each(["Escape", "the arrow"])(
    "%s leads back to the place in the Topic where the phrase was opened, and a new visit starts at the top",
    async (way) => {
      await page.viewport(1024, 500);
      const app = await open("/topics/greetings");
      await expect.element(link("Start: How much is this?")).toBeVisible();
      openStage().scrollTo({ top: 40, behavior: "instant" });
      await framesPassed();
      expect(openStage().scrollTop).toBe(40);
      await app.router.navigate({ to: "/phrases/$id", params: { id: "delicious" } });
      await expect.element(link("Back to The Topic greetings")).toBeVisible();
      if (way === "Escape") await userEvent.keyboard("{Escape}");
      else await pressButton(link("Back to The Topic greetings"));
      await expect.poll(app.address).toBe("/topics/greetings");
      await framesPassed();
      expect(openStage().scrollTop).toBe(40);
      await link("The Topic first-days, 1 phrase").click();
      await link("The Topic greetings, 3 phrases").click();
      await expect.element(heading("The Topic greetings")).toBeVisible();
      await framesPassed();
      expect(openStage().scrollTop).toBe(0);
      await app.router.navigate({ to: "/phrases/$id", params: { id: "how-much" } });
      await expect.element(link("Back to The Topic greetings")).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await expect.poll(app.address).toBe("/topics/greetings");
      await framesPassed();
      expect(openStage().scrollTop).toBe(0);
    },
  );

  test.each(["Escape", "the arrow", "the browser"])(
    "%s leads from a phrase to its row in the Topic",
    async (way) => {
      const app = await open("/topics/greetings");
      focus(link("It was really delicious").element());
      await userEvent.keyboard("{Enter}");
      await expect.poll(app.address).toBe("/phrases/delicious");
      await expect.element(link("Back to The Topic greetings")).toBeVisible();
      if (way === "Escape") await userEvent.keyboard("{Escape}");
      else if (way === "the arrow") await pressButton(link("Back to The Topic greetings"));
      else app.router.history.back();
      await expect.element(link("It was really delicious")).toHaveFocus();
      expect(app.address()).toBe("/topics/greetings");
    },
  );

  test("the way back from Start leads to the button, by mouse and by Enter", async () => {
    const app = await open("/topics/greetings");
    for (const [name, press] of [
      ["Start: How much is this?", () => link("Start: How much is this?").click()],
      ["Start: How much is this?", () => userEvent.keyboard("{Enter}")],
    ] as const) {
      await expect.element(page.getByRole("link", { name })).toBeVisible();
      await press();
      await expect.element(link("Back to The Topic greetings")).toBeVisible();
      await userEvent.keyboard("{Escape}");
      await expect.element(link(name)).toHaveFocus();
      expect(app.address()).toBe("/topics/greetings");
    }
  });

  test("after Down the way back leads to the phrase that is open now, and brings it into sight", async () => {
    await page.viewport(1024, 500);
    const app = await open("/topics/greetings");
    await pressButton(link("Start: How much is this?"));
    await expect.poll(app.address).toBe("/phrases/how-much");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect.poll(app.address).toBe("/phrases/delicious");
    await userEvent.keyboard("{Escape}");
    const row = link("It was really delicious");
    await expect.element(row).toHaveFocus();
    await framesPassed();
    const foot = document.querySelector('[data-slot="screen-footer"]') ?? document.body;
    expect(boxOf(row.element()).bottom).toBeLessThanOrEqual(boxOf(foot).top);
  });

  test("after Down the way back of the browser leads to the phrase that is open now too", async () => {
    const app = await open("/topics/greetings");
    await link("How much is this?").click();
    await expect.poll(app.address).toBe("/phrases/how-much");
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(app.address).toBe("/phrases/takeaway");
    app.router.history.back();
    await expect
      .element(page.getByRole("link", { name: "I'll take it to go, please", exact: true }))
      .toHaveFocus();
    expect(app.address()).toBe("/topics/greetings");
  });

  test.each([
    ["Escape", 0],
    ["the browser", 60],
  ])("the way back by %s to Start leaves the page where it stood", async (by, place) => {
    await page.viewport(1280, 380);
    const app = await mountApp("/topics/first-days");
    const start = page.getByRole("link", { name: /^Start: / });
    await expect.element(start).toBeVisible();
    if (place > 0) openStage().scrollTo({ top: place, behavior: "instant" });
    await framesPassed();
    const startLink = start.element();
    if (startLink instanceof HTMLElement) startLink.click();
    await expect.poll(app.address).toMatch(/^\/phrases\//);
    await framesPassed();
    if (by === "Escape") await userEvent.keyboard("{Escape}");
    else app.router.history.back();
    await expect.element(start).toHaveFocus();
    await framesPassed();
    expect(openStage().scrollTop).toBe(place);
  });

  test("the browser's way back brings a phrase far down the Topic into sight", async () => {
    await page.viewport(1280, 380);
    const app = await mountApp("/topics/first-days");
    const [first, last] = [free.at(0), free.at(-1)];
    if (first === undefined || last === undefined) throw new Error("the Topic has no phrases");
    await expect.element(page.getByRole("link", { name: first.title, exact: true })).toBeVisible();
    openStage().scrollTo({ top: 60, behavior: "instant" });
    await framesPassed();
    await page.getByRole("link", { name: first.title, exact: true }).click();
    await expect.poll(app.address).toBe(`/phrases/${first.id}`);
    for (const { id } of free.slice(1)) {
      await userEvent.keyboard("{ArrowDown}");
      await expect.poll(app.address).toBe(`/phrases/${id}`);
    }
    app.router.history.back();
    const row = page.getByRole("link", { name: `${last.title}`, exact: false }).last();
    await expect.element(row).toHaveFocus();
    await framesPassed();
    const foot = document.querySelector('[data-slot="screen-footer"]') ?? document.body;
    expect(boxOf(row.element()).top).toBeGreaterThanOrEqual(0);
    expect(boxOf(row.element()).bottom).toBeLessThanOrEqual(boxOf(foot).top);
  });

  test("the line about new phrases leads back to the row of the phrase that it opened", async () => {
    const app = await open("/topics/greetings", {
      local: new Map([
        [placesKey, JSON.stringify({ opened: ["delicious"], recent: ["delicious"] })],
      ]),
    });
    await page.getByRole("link", { name: /^Still new: / }).click();
    await expect.poll(app.address).toBe("/phrases/how-much");
    await expect.element(link("Back to The Topic greetings")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.element(link("How much is this?")).toHaveFocus();
  });

  test.each(["the list", "the menu"])(
    "a phrase that was left another way does not take the focus when %s opens its Topic again",
    async (way) => {
      const app = await open("/topics/greetings");
      await pressButton(link("How much is this?"));
      await expect.element(link("Back to The Topic greetings")).toBeVisible();
      await soundBegins(app.audio);
      await app.router.navigate(
        way === "the menu" ? { to: "/food" } : { to: "/topics/$id", params: { id: "first-days" } },
      );
      if (way === "the list") await link("The Topic greetings, 3 phrases, 1 so far").click();
      else await app.router.navigate({ to: "/phrases" });
      await expect.element(link("How much is this? Done before.")).toBeVisible();
      await framesPassed();
      expect(openStage().contains(document.activeElement)).toBe(false);
    },
  );

  test("Back from a phrase far down its list shows the open Topic in the list of Topics", async () => {
    await page.viewport(1280, 380);
    const app = await mountApp("/topics/first-days");
    await expect.element(link("First days, 15 phrases, open")).toBeVisible();
    await app.router.navigate({ to: "/phrases/$id", params: { id: "stop-here" } });
    await expect.poll(app.address).toBe("/phrases/stop-here");
    await expect.poll(() => openSounds().scrollTop).toBeGreaterThan(100);
    await framesPassed();
    const before = openSounds().scrollTop;
    openSounds().scrollBy({ top: -8, behavior: "instant" });
    await framesPassed();
    expect(openSounds().scrollTop).toBeLessThan(before);
    app.router.history.back();
    await expect.element(link("First days, 15 phrases, open")).toBeInTheDocument();
    await framesPassed();
    const row = boxOf(link("First days, 15 phrases, open").element());
    const box = boxOf(openSounds());
    expect([row.top >= box.top, row.bottom <= box.bottom]).toEqual([true, true]);
  });

  test("Back to Phrases shows the Topic that stood there before the click", async () => {
    const app = await open("/phrases");
    await expect.element(link("The Topic greetings, 3 phrases, open")).toBeVisible();
    await pressButton(link("The Topic shopping, 2 phrases, locked"));
    await expect.element(heading("The Topic shopping")).toBeVisible();
    app.router.history.back();
    await expect.poll(app.address).toBe("/phrases");
    await expect.element(heading("The Topic greetings")).toBeVisible();
  });

  test("after a click on the line Space stops it, and after a click on a note Space still plays", async () => {
    const app = await open("/topics/greetings");
    await button("Play: I'll take it to go, please").click();
    await expect.element(button("Stop: I'll take it to go, please")).toBeVisible();
    await userEvent.keyboard(" ");
    await expect.element(button("Play: I'll take it to go, please")).toBeVisible();
    await button("Sounding polite").click();
    await userEvent.keyboard(" ");
    await expect.element(button("Stop: I'll take it to go, please")).toBeVisible();
    await expect.element(button("Sounding polite")).toHaveAttribute("aria-expanded", "true");
    expect(app.audio.started).toHaveLength(2);
  });

  test("Space asks again for a pack that did not load", async () => {
    const network = { isOffline: true };
    const app = await open("/topics/shopping", { ...withPass, content: flakyPacks(network) });
    await expect.element(button("Play: Do you take cards?")).toBeVisible();
    await userEvent.keyboard(" ");
    await expect.element(page.getByRole("alert")).toBeVisible();
    network.isOffline = false;
    await userEvent.keyboard(" ");
    await expect.poll(() => app.audio.started).toHaveLength(1);
  });

  test("Space plays the best-known line, and Enter opens the next phrase in silence", async () => {
    const app = await open("/topics/greetings");
    await expect.element(button("Play: I'll take it to go, please")).toBeVisible();
    await userEvent.keyboard(" ");
    await expect.element(button("Stop: I'll take it to go, please")).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await expect.poll(app.address).toBe("/phrases/how-much");
    expect(app.audio.started).toHaveLength(1);
  });

  test("a click on a phrase opens it and plays it", async () => {
    const app = await open("/topics/greetings");
    await link("It was really delicious").click();
    await expect.poll(app.address).toBe("/phrases/delicious");
    await expect.poll(() => app.audio.started).toHaveLength(1);
  });

  test.each([
    ["The Topic first-days, 1 phrase", "/topics/first-days"],
    ["The Topic shopping, 2 phrases, locked", "/topics/shopping"],
  ])(
    "Enter on the row %s opens that Topic, and Space still plays the open one",
    async (name, path) => {
      const app = await open("/topics/greetings");
      await expect.element(link("Start: How much is this?")).toBeVisible();
      focus(link(name).element());
      await userEvent.keyboard(" ");
      await expect.poll(() => app.audio.started).toHaveLength(1);
      await userEvent.keyboard("{Enter}");
      await expect.poll(app.address).toBe(path);
      await expect.element(link(`${name}, open`)).toHaveFocus();
    },
  );

  test("in a locked Topic Space rests and Enter opens the Pass page beside the Topics", async () => {
    const app = await open("/topics/shopping");
    await expect.element(link("See the Thailand Pass")).toBeVisible();
    await userEvent.keyboard(" {Enter}");
    await expect.poll(app.address).toBe("/plans?topic=shopping");
    await expect.element(link("The Topic shopping, 2 phrases, locked, open")).toBeVisible();
    expect(app.audio.started).toEqual([]);
  });

  test.each(["Escape", "Back", "the marked row"])(
    "%s on the Pass page returns to the locked Topic, with the focus on what opened it",
    async (way) => {
      const app = await open("/topics/shopping");
      const phrase = link("Do you take cards? Locked. Opens the Thailand Pass.");
      await phrase.click();
      await expect.poll(app.address).toBe("/plans?topic=shopping");
      if (way === "Escape") await userEvent.keyboard("{Escape}");
      else if (way === "Back") await button("Back").click();
      else await link("The Topic shopping, 2 phrases, locked, open").click();
      await expect.element(phrase).toHaveFocus();
      expect(app.address()).toBe("/topics/shopping");
    },
  );

  test("Escape in the popup of the agreement closes only the popup, and the next one goes back", async () => {
    const app = await open("/plans?topic=shopping", {
      signedInAs: learner,
      serve: (server) => server.free(),
    });
    await button("Try free for 7 days").click();
    const consent = page.getByRole("checkbox");
    await consent.click();
    await userEvent.keyboard(" ");
    await expect.element(consent).not.toBeChecked();
    await userEvent.keyboard("{Escape}");
    await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    expect(app.address()).toBe("/plans?topic=shopping");
    await userEvent.keyboard("{Escape}");
    await expect.poll(app.address).toBe("/topics/shopping");
  });

  test("after a reload of the offer, buying still leads back to the Topic that led there", async () => {
    const app = await open("/plans?topic=shopping", {
      before: ["/phrases"],
      signedInAs: learner,
      serve: (server) => server.free(),
    });
    await startFreeDays();
    await expect.poll(() => app.paddle.opened).toHaveLength(1);
    app.server.freeDaysUntil(daysAfter(7));
    app.paddle.emit("checkout.completed", "checkout.closed");
    await pressButton(button("Open The Topic shopping"));
    await expect.poll(app.address).toBe("/phrases");
    await expect.element(heading("The Topic shopping")).toBeVisible();
  });

  test("a double click on Back leaves the Pass page once", async () => {
    const app = await open("/phrases");
    await pressButton(link("The Topic shopping, 2 phrases, locked"));
    await pressButton(link("See the Thailand Pass"));
    await expect.poll(app.address).toBe("/plans?topic=shopping");
    await expect.element(button("Back")).toBeVisible();
    const back = button("Back").element();
    for (const _ of [1, 2]) back.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await expect.poll(app.address).toBe("/topics/shopping");
    await framesPassed();
    expect(app.address()).toBe("/topics/shopping");
  });

  test("while the access is unknown a paid Topic is text without a way on", async () => {
    await open("/topics/shopping", unknown);
    await expect.element(heading("The Topic shopping")).toBeVisible();
    expect(link("See the Thailand Pass").query()).toBeNull();
    expect(page.getByRole("link", { name: "Do you take cards?" }).query()).toBeNull();
    expect(page.getByText("Polite word").query()).toBeNull();
  });
});

const longCatalog = createContentCatalog(
  "internal",
  libraryFrom([
    ...topicLibrary,
    topicOf({
      id: "long",
      access: "free",
      title: "Appointments, technicians and everything about your apartment",
      scenes: { visit: ["order-holy-basil", "aircon-technician"], bill: ["pay-by-scan"] },
      note: {
        title: "What to say when a technician comes to your apartment",
        text: "Leave your shoes at the door.",
      },
    }),
  ]),
);

function open(path: string, setup: AppSetup = {}) {
  return mountApp(path, { content: topicCatalog, ...setup });
}

/** Free packs load at once. The others wait until the test lets them arrive or fail. */
function slowPacks() {
  const network = Promise.withResolvers<void>();
  const asked: string[] = [];
  network.promise.catch(() => {});
  return {
    asked,
    arrive: () => network.resolve(),
    fail: () => network.reject(new TypeError("offline")),
    content: createContentCatalog("internal", {
      ...libraryFrom(topicLibrary),
      entries: topicLibrary.map((pack) => ({
        id: pack.id,
        async load(): Promise<StudioPack> {
          if (pack.topic?.access === "pass") {
            asked.push(pack.id);
            await network.promise;
          }
          return pack;
        },
      })),
    }),
  };
}

interface Network {
  isOffline: boolean;
}

/** Paid packs load only while the network is not offline. */
function flakyPacks(network: Network) {
  return createContentCatalog("internal", {
    ...libraryFrom(topicLibrary),
    entries: topicLibrary.map((pack) => ({
      id: pack.id,
      async load(): Promise<StudioPack> {
        if (network.isOffline && pack.topic?.access === "pass") throw new TypeError("offline");
        return pack;
      },
    })),
  });
}

/** How many rows stand with strokes and without. */
function countRows(): readonly number[] {
  return ["phrase-row", "plain-row"].map((slot) => rowHeights(slot).length);
}

function rowHeights(slot: string): readonly number[] {
  return [...document.querySelectorAll(`[data-slot="${slot}"]`)].map((row) => boxOf(row).height);
}

function rowNames(): readonly (string | null)[] {
  return [...document.querySelectorAll("main li a")].map(({ ariaLabel }) => ariaLabel);
}

function headings(level: number): readonly (string | null)[] {
  return [...document.querySelectorAll(`main h${level}`)].map(({ textContent }) => textContent);
}

function focus(element: Element): void {
  if (!(element instanceof HTMLElement)) throw new Error("not a control");
  element.focus();
}

function openStage(): Element {
  return document.querySelector("[data-ride-scroller]") ?? document.body;
}

/** The list that holds the open row. */
function openSounds(): Element {
  return document.querySelector("[data-open]")?.closest(".overflow-y-auto") ?? document.body;
}

function heading(name: string) {
  return page.getByRole("heading", { name, exact: true });
}

/** The arrow of a phrase in its Topic on a phone. */
function arrowOf({ title }: (typeof free)[number]): Element | undefined {
  return [...document.querySelectorAll("main li a")].find((one) =>
    one.getAttribute("aria-label")?.startsWith(`Open: ${title}`),
  );
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function button(name: string) {
  return page.getByRole("button", { name, exact: true });
}

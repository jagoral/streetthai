import { createContentCatalog, libraryFrom } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { lastAccessKey } from "../src/billing/last-access.ts";
import { politeWordKey } from "../src/db/learner-voice-store.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { placesKey, type Places } from "../src/features/topics/places.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo, learnedToday, topicUpTo } from "./home-source.ts";
import { framesPassed, soundBegins } from "./screen-checks.ts";
import { topicOf } from "./topic-library.ts";

useAppPage("streetthai-home-place-test");

const untilStreetFood = [
  ...courseUpTo(frozenCatalog, "how-much"),
  ...topicUpTo(frozenCatalog, "fried-egg"),
];
const inStreetFood: Places = { opened: untilStreetFood, recent: untilStreetFood };

const twoTopicPacks = [
  topicOf({ id: "greetings", access: "free", scenes: { meet: ["how-much", "takeaway"] } }),
  topicOf({
    id: "city",
    access: "free",
    scenes: { pay: ["pay-cash", "less-sweet"], help: ["dont-understand"] },
  }),
];
const twoTopics = createContentCatalog("internal", libraryFrom(twoTopicPacks));

test("whoever comes back to the landing page finds the same content, so its film goes on as one", async () => {
  const { router } = await mountApp("/", { isNew: true });
  const isIdle = () => router.state.matches.every(({ isFetching }) => isFetching === false);
  const contentOfPage = () => router.state.matches.at(-1)?.loaderData;
  await expect.poll(isIdle).toBe(true);
  const before = contentOfPage();
  expect(before).toBeDefined();
  await router.navigate({ to: "/phrases" });
  router.history.back();
  await expect.poll(() => router.state.location.pathname).toBe("/");
  await router.load();
  await expect.poll(isIdle).toBe(true);
  expect(contentOfPage()).toBe(before);
});

test("whoever looked into a Topic from the landing page finds Learn under Learn, and the landing page with Back", async () => {
  await page.viewport(1440, 900);
  const local = new Map([[politeWordKey, "krap"]]);
  const { router } = await mountApp("/", { isNew: true, local });
  const [topic] = frozenCatalog.topics;
  if (topic === undefined) throw new Error("the frozen pack has no Topic");
  const topicPage = { to: "/topics/$id", params: { id: topic.id } } as const;
  const startFree = page.getByRole("button", { name: "Start free", exact: true });
  await expect.element(startFree).toBeVisible();
  await router.navigate(topicPage);
  router.history.back();
  await expect.element(startFree).toBeVisible();
  await router.navigate(topicPage);
  await page.getByRole("link", { name: "Learn", exact: true }).click();
  await expect.element(page.getByRole("heading", { name: "Not spicy, please" })).toBeVisible();
  await expect.element(startFree).not.toBeInTheDocument();
});

test("a phrase that was only opened stays the next one on Home, until it was heard", async () => {
  const local = new Map<string, string>();
  const { audio, router } = await mountApp("/", { local });
  const start = page.getByRole("link", { name: "Start: Not spicy, please" });
  await start.click();
  await expect.element(page.getByRole("heading", { name: "Not spicy, please" })).toBeVisible();
  await router.navigate({ to: "/" });
  await expect.element(start).toBeVisible();
  await start.click();
  await expect.poll(firstStrokeIsOn).toBe("false");
  await page.getByRole("button", { name: "Play your line" }).click();
  await soundBegins(audio);
  audio.finish();
  await expect.poll(firstStrokeIsOn).toBe("true");
  await router.navigate({ to: "/" });
  await expect
    .element(page.getByRole("link", { name: "Continue: No chili, please" }))
    .toBeVisible();
  expect(JSON.parse(local.get(placesKey) ?? "")).toEqual({
    opened: ["not-spicy"],
    recent: ["not-spicy"],
  });
});

test("Next phrase is done with the phrase it leaves, and the one it opens is still new", async () => {
  const { address, router } = await mountApp("/");
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  await expect.element(page.getByRole("heading", { name: "Not spicy, please" })).toBeVisible();
  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect.poll(address).toBe("/phrases/no-chili");
  await router.navigate({ to: "/" });
  await expect
    .element(page.getByRole("link", { name: "Continue: No chili, please" }))
    .toBeVisible();
});

test.each([
  { screen: "a phone", width: 390, height: 844 },
  { screen: "a desktop", width: 1280, height: 800 },
])(
  "on $screen Next phrase at the end of a Scene leaves the first phrase of the next Scene new",
  async ({ width, height }) => {
    await page.viewport(width, height);
    const opened = courseUpTo(frozenCatalog, "delicious");
    const local = new Map([
      [placesKey, JSON.stringify({ opened, recent: opened })],
      learnedToday(opened),
    ]);
    const { address, router } = await mountApp("/phrases/check-bill", { local });
    await expect
      .element(page.getByRole("heading", { name: /^Could I get the bill, please/ }))
      .toBeVisible();
    if (width < 1000) await page.getByRole("link", { name: "Next phrase" }).click();
    else {
      page
        .getByRole("main")
        .getByRole("link", { name: /^Could I get the bill, please/ })
        .element()
        .focus();
      await userEvent.keyboard("{Enter}");
    }
    await expect.poll(address).toBe("/phrases/how-much");
    await router.navigate({ to: "/" });
    const home = page.getByRole("main");
    await expect.element(home.getByText("Learn “Iced tea and a snack”")).toBeVisible();
    await expect.element(home.getByText(/How much is this/).first()).toBeVisible();
  },
);

test("a clip that never sounded does not count as heard", async () => {
  const { audio, router } = await mountApp("/phrases/not-spicy");
  await page.getByRole("button", { name: "Play your line" }).click();
  await expect.poll(() => audio.started).toHaveLength(1);
  await page.getByRole("button", { name: "Play your line" }).click();
  await page.getByRole("button", { name: "Play your line" }).click();
  await expect.poll(() => audio.started).toHaveLength(2);
  audio.fail(new ClipPlaybackError("offline"));
  await expect.element(page.getByRole("alert")).toBeVisible();
  await router.navigate({ to: "/" });
  await expect.element(page.getByRole("link", { name: "Start: Not spicy, please" })).toBeVisible();
});

test("on a desktop Enter goes on and is done with the phrase, and Down only looks", async () => {
  await page.viewport(1280, 800);
  const { address, router } = await mountApp("/phrases/not-spicy");
  const count = page.getByText(/^\d of 5 done$/);
  await expect.element(page.getByRole("link", { name: /^Not spicy, please/ })).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.poll(address).toBe("/phrases/no-chili");
  await router.navigate({ to: "/" });
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();
  expect(count.elements()).toEqual([]);
  await router.navigate({ to: "/phrases/$id", params: { id: "not-spicy" } });
  await expect.poll(address).toBe("/phrases/not-spicy");
  page
    .getByRole("link", { name: /^Not spicy, please/ })
    .element()
    .focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(address).toBe("/phrases/no-chili");
  await router.navigate({ to: "/" });
  await expect.element(count).toHaveTextContent("1 of 5 done");
});

const heading = (name: string) => page.getByRole("heading", { level: 2, name });

describe("the way from Home to the page of its phrase, on a desktop", () => {
  const toPage = page.getByRole("link", {
    name: "What they may say back, and a tip: Not spicy, please.",
  });

  async function hearAndOpen() {
    await page.viewport(1280, 800);
    const app = await mountApp("/");
    await page.getByRole("button", { name: "Play: Not spicy, please." }).click();
    await soundBegins(app.audio);
    app.audio.finish();
    await expect.element(page.getByText("1 of 5 done")).toBeVisible();
    await toPage.click();
    await expect.poll(app.address).toBe("/phrases/not-spicy");
    await expect.element(page.getByRole("button", { name: /^They may say/ }).first()).toBeVisible();
    expect(app.audio.started).toHaveLength(1);
    return app;
  }

  test("Back of the browser leads to the same phrase, also when it was heard, and to the link", async () => {
    const { router, address } = await hearAndOpen();
    router.history.back();
    await expect.poll(address).toBe("/");
    await expect.element(heading("Not spicy, please")).toBeVisible();
    await expect.element(toPage).toHaveFocus();
    await page.getByRole("button", { name: "Next phrase" }).click();
    await expect.element(heading("No chili, please")).toBeVisible();
  });

  test("the key Home leads to the same phrase, and the next visit goes on", async () => {
    const { router, address } = await hearAndOpen();
    await page.getByRole("link", { name: "Learn", exact: true }).click();
    await expect.poll(address).toBe("/");
    await expect.element(heading("Not spicy, please")).toBeVisible();
    await router.navigate({ to: "/settings" });
    await expect.poll(address).toBe("/settings");
    await router.navigate({ to: "/" });
    await expect.element(heading("No chili, please")).toBeVisible();
  });

  test("the arrow and Escape lead back to Learn, and the rail says so", async () => {
    const { address } = await hearAndOpen();
    const tab = page.getByRole("link", { name: "Learn", exact: true });
    await expect.element(tab).toHaveAttribute("aria-current", "page");
    expect(document.querySelectorAll('nav [aria-current="page"]')).toHaveLength(1);
    await expect.element(page.getByRole("link", { name: "Back to Learn" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await expect.poll(address).toBe("/");
    await expect.element(heading("Not spicy, please")).toBeVisible();
  });

  test("once the Learner has opened another phrase, Home goes on", async () => {
    const { router, address } = await hearAndOpen();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(address).toBe("/phrases/no-chili");
    await router.navigate({ to: "/" });
    await expect.element(heading("No chili, please")).toBeVisible();
  });
});

test.each([
  { screen: "a phone", width: 390, height: 844 },
  { screen: "a desktop", width: 1280, height: 800 },
])(
  "on $screen a look back at an old phrase leaves Home where it was",
  async ({ width, height }) => {
    await page.viewport(width, height);
    const opened = ["not-spicy", "no-chili", "bottle-of-water", "delicious", "check-bill"];
    const local = new Map([
      [placesKey, JSON.stringify({ opened, recent: opened })],
      learnedToday(opened),
    ]);
    const { router } = await mountApp("/", { local });
    await expect.element(page.getByText("Learn “Iced tea and a snack”")).toBeVisible();
    await router.navigate({ to: "/phrases/$id", params: { id: "not-spicy" } });
    await expect
      .poll(() => JSON.parse(local.get(placesKey) ?? ""))
      .toEqual({ opened, recent: [...opened.slice(1), "not-spicy"] });
    await router.navigate({ to: "/" });
    await expect.element(page.getByText("Learn “Iced tea and a snack”")).toBeVisible();
    await expect.element(page.getByText(/Breakfast at Lek's/)).not.toBeInTheDocument();
  },
);

test("a phrase opened from Saved, and a locked one, leave the place alone", async () => {
  const local = new Map<string, string>();
  const { address, router } = await mountApp("/phrases/how-much?list=saved", {
    local,
    saved: ["how-much"],
  });
  await expect.element(page.getByRole("heading", { name: "How much is this?" })).toBeVisible();
  await router.navigate({ to: "/phrases/$id", params: { id: "use-meter" } });
  await expect.poll(address).toContain("/plans");
  expect(local.has(placesKey)).toBe(false);
});

test("with the Pass, Home goes on in a paid Topic", async () => {
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inStreetFood)]]),
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(40)),
  });
  await expect.element(page.getByText("Learn “Order it your way”")).toBeVisible();
});

test("when the Pass has ended or access is not known, Home goes on in the last free Topic", async () => {
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inStreetFood)]]),
    signedInAs: learner,
    neverAnswers: true,
  });
  await expect.element(page.getByText("Learn “Iced tea and a snack”")).toBeVisible();
});

test("while Home waits for the access of a Learner who had the Pass, Play and Next phrase rest", async () => {
  await page.viewport(1280, 800);
  const kept = JSON.stringify(inStreetFood);
  const { audio } = await mountApp("/", {
    local: new Map([
      [placesKey, kept],
      [
        lastAccessKey,
        JSON.stringify({
          learnerId: learner.learnerId,
          paidUntil: daysAfter(20).toISOString(),
          endedAt: null,
        }),
      ],
    ]),
    signedInAs: learner,
    neverAnswers: true,
  });
  const title = page.getByRole("heading", { level: 2 }).first();
  const before = title.element().textContent;
  await page.getByRole("button", { name: /^Play: / }).click();
  await page.getByRole("button", { name: "Next phrase" }).click();
  await userEvent.keyboard(" ");
  await framesPassed();
  expect(audio.started).toEqual([]);
  expect(title.element().textContent).toBe(before);
  expect(title.element().closest("[data-settled]")?.getAttribute("data-settled")).toBe("false");
});

test("an answer about access that comes after a touch does not change Home", async () => {
  const held = Promise.withResolvers<void>();
  await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inStreetFood)]]),
    signedInAs: learner,
    serve: (server) => {
      server.passUntil(daysAfter(40));
      const pass = server.answer;
      server.answer = () => held.promise.then(pass);
    },
  });
  const free = page.getByText("Learn “Iced tea and a snack”");
  await expect.element(free).toBeVisible();
  await userEvent.keyboard("{Tab}");
  held.resolve();
  await page.getByRole("link", { name: "Repeat 4 phrases" }).hover();
  await expect.element(free).toBeVisible();
});

test("when the Pass ends while Home is open, a paid phrase leaves it, also after a touch", async () => {
  const { server } = await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inStreetFood)]]),
    signedInAs: learner,
    serve: (fake) => fake.passUntil(daysAfter(40)),
  });
  await expect.element(page.getByText("Learn “Order it your way”")).toBeVisible();
  await userEvent.keyboard("{Tab}");
  server.free(daysAfter(-1));
  document.dispatchEvent(new Event("visibilitychange"));
  await expect.element(page.getByText("Learn “Iced tea and a snack”")).toBeVisible();
});

test("when the Pass ends on a desktop, Previous leads back to no paid phrase", async () => {
  await page.viewport(1280, 800);
  const { server } = await mountApp("/", {
    local: new Map([[placesKey, JSON.stringify(inStreetFood)], learnedToday(inStreetFood.opened)]),
    signedInAs: learner,
    serve: (fake) => fake.passUntil(daysAfter(40)),
  });
  const title = page.getByRole("main").getByRole("heading", { level: 2 }).first();
  const previous = page.getByRole("button", { name: "Previous phrase" });
  await expect.element(page.getByText("Order it your way", { exact: true })).toBeVisible();
  const paid = title.element().textContent;
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.element(title).not.toHaveTextContent(paid);
  await expect.element(previous).toBeVisible();
  server.free(daysAfter(-1));
  document.dispatchEvent(new Event("visibilitychange"));
  await expect.element(page.getByText("Iced tea and a snack", { exact: true })).toBeVisible();
  await previous.click();
  await expect.element(title).toHaveTextContent("How much is this?");
});

test("when the Pass ends, no paid phrase from an earlier day stays on a desktop", async () => {
  await page.viewport(1280, 800);
  const paid = frozenCatalog.phrases.filter(({ access }) => access !== "free").map(({ id }) => id);
  const [last, met] = ["2026-01-24", paid.slice(0, 2)];
  expect(met).toHaveLength(2);
  const { server } = await mountApp("/", {
    local: new Map([
      [placesKey, JSON.stringify({ opened: met, recent: met })],
      [metDaysKey, JSON.stringify({ last, lines: met.map((id) => [id, { days: 1, last }]) })],
    ]),
    signedInAs: learner,
    serve: (fake) => fake.passUntil(daysAfter(40)),
  });
  const trail = page.getByRole("img", { name: /^Phrases from earlier days/ });
  await expect.element(trail).toBeInTheDocument();
  server.free(daysAfter(-1));
  document.dispatchEvent(new Event("visibilitychange"));
  await expect.element(trail).not.toBeInTheDocument();
});

describe("“Learn this next” on a later Topic", () => {
  test.each([
    { how: "a tap on a phone", width: 390, press: () => startOfCity().click() },
    { how: "a click on a desktop", width: 1280, press: () => startOfCity().click() },
    { how: "Enter on a desktop", width: 1280, press: () => userEvent.keyboard("{Enter}") },
  ])(
    "$how takes Learn there from the first phrase, and one phrase from further on does not",
    async ({ width, press }) => {
      await page.viewport(width, 844);
      const { address, router } = await mountApp("/topics/city", { content: twoTopics });
      const home = page.getByRole("main");
      await router.navigate({ to: "/phrases/$id", params: { id: "dont-understand" } });
      await expect.poll(address).toBe("/phrases/dont-understand");
      await router.navigate({ to: "/" });
      await expect.element(home.getByText("Learn “The Scene meet”")).toBeVisible();

      await router.navigate({ to: "/topics/$id", params: { id: "city" } });
      await expect.element(startOfCity()).toBeVisible();
      await press();
      await expect.poll(address).toBe("/");
      await expect.element(home.getByText("Learn “The Scene pay”")).toBeVisible();
      await expect.element(home.getByText(/I'll pay in cash/).first()).toBeVisible();
    },
  );
});

test.each([390, 1280])(
  "at %i px “Choose a Topic” asks one question, and one press changes the steps and says where the Topic before waits",
  async (width) => {
    await page.viewport(width, 844);
    const app = await mountApp("/", { content: twoTopics });
    const choose = page.getByRole("button", { name: "Choose a Topic" });
    await choose.click();
    const list = page.getByRole("dialog", { name: "What do you want to learn next?" });
    const current = list.getByRole("button", { name: /^The Topic greetings/ });
    await expect.element(current).toHaveAttribute("aria-current", "true");
    await list.getByRole("button", { name: /^The Topic city/ }).click();
    await expect.element(list).not.toBeInTheDocument();
    const main = page.getByRole("main");
    await expect.element(main.getByText("Learn “The Scene pay”")).toBeVisible();
    await expect
      .element(
        main.getByText("You learn “The Topic city” now. “The Topic greetings” comes after that."),
      )
      .toBeVisible();
    expect(app.address()).toBe("/");
  },
);

test("in “Choose a Topic” one with a lock leads to the Thailand Pass, and a finished one to its page", async () => {
  const finished =
    twoTopics.topics[0]?.scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)) ?? [];
  const paid = topicOf({ id: "shopping", access: "pass", scenes: { stall: ["pay-by-card"] } });
  const app = await mountApp("/", {
    content: createContentCatalog("internal", libraryFrom([...twoTopicPacks, paid])),
    local: new Map([[placesKey, JSON.stringify({ opened: finished, recent: finished })]]),
  });
  await page.getByRole("button", { name: "Choose a Topic" }).click();
  const list = page.getByRole("dialog");
  await expect
    .element(list.getByRole("link", { name: /^The Topic greetings.*Finished/ }))
    .toHaveAttribute("href", "/topics/greetings");
  await list.getByRole("link", { name: /^The Topic shopping.*locked/ }).click();
  await expect.poll(app.address).toBe("/plans?topic=shopping");
});

test("on a phone the arrow leads back to Learn from a phrase that Learn opened, also after Next phrase", async () => {
  const { address, router } = await mountApp("/");
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  const back = page.getByRole("link", { name: "Back to Learn" });
  await expect.element(back).toBeVisible();
  await page.getByRole("link", { name: "Next phrase" }).click();
  await expect.poll(address).toBe("/phrases/no-chili");
  await back.click();
  await expect.poll(address).toBe("/");
  await router.navigate({ to: "/phrases/$id", params: { id: "no-chili" } });
  await expect.element(page.getByRole("link", { name: "Back to First days" })).toBeVisible();
});

test("Back on Home from the phrase that Start opened, Start has the focus", async () => {
  const { router } = await mountApp("/");
  await page.getByRole("link", { name: "Start: Not spicy, please" }).click();
  await expect.element(page.getByRole("heading", { name: "Not spicy, please" })).toBeVisible();
  router.history.back();
  await expect.element(page.getByRole("link", { name: "Start: Not spicy, please" })).toHaveFocus();
});

/** Whether the first phrase has its colour in the line of its Scene, over the open phrase. */
function firstStrokeIsOn() {
  return document.querySelector('[data-slot="trail"] [data-on]')?.getAttribute("data-on");
}

function startOfCity() {
  return page.getByRole("link", { name: "Learn this next: The Topic city" });
}

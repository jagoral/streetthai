import type { ContentCatalog } from "@streetthai/content";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { slot } from "./ball-ride-harness.tsx";
import { buildUpCatalog, meantReplyCatalog } from "./build-up-library.ts";
import { frozenCatalog } from "./frozen-pack.ts";
import { courseUpTo, learnedToday } from "./home-source.ts";
import { boxOf, expectOnTop, textBoxOf } from "./screen-checks.ts";

const content = buildUpCatalog;

useAppPage("build-up-pages-test", [390, 844]);

const firstDays = content.topics.find(({ id }) => id === "first-days");
const ids = firstDays?.scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id)) ?? [];

function opened(...phrases: readonly string[]): Map<string, string> {
  return new Map([
    [placesKey, JSON.stringify({ opened: phrases, recent: phrases })],
    learnedToday(phrases),
  ]);
}

test("a Topic has a row for each Build-up under the heading of its Scene, over its phrases, and Back returns to the row", async () => {
  const app = await mountApp("/topics/first-days", { content });
  const row = page.getByRole("link", { name: /^Build a sentence with “can”/ });
  await expect.element(row).toBeVisible();
  expect(row.element().textContent).toContain("In 4 steps: “Can I pay by scanning a QR code?”");
  const rows = row.element().closest("ul");
  expect(rows?.previousElementSibling?.textContent).toBe("Iced tea and a snack");
  expect(rows?.nextElementSibling?.querySelector('[href="/phrases/pay-by-scan"]')).not.toBeNull();
  click(row.element());
  await expect.element(page.getByRole("heading", { level: 1, name: "Can" })).toBeVisible();
  expect(app.address()).toBe("/phrases/build/can");
  click(page.getByRole("link", { name: "Back to First days" }).element());
  await expect.element(row).toHaveFocus();
});

test("the way back over a Build-up to its Topic leads to the row of the Build-up, also after its Next phrase", async () => {
  const app = await mountApp("/topics/first-days", { content });
  const row = page.getByRole("link", { name: /^Build a sentence with “can”/ });
  await expect.element(row).toBeVisible();
  click(row.element());
  await expect.poll(app.address).toBe("/phrases/build/can");
  app.router.history.push("/phrases/build/can#4");
  const next = page.getByRole("button", { name: "Next phrase" });
  await expect.element(next).toBeVisible();
  click(next.element());
  await expect.poll(app.address).toMatch(/^\/phrases\/(?!build)/);
  await expect.element(page.getByRole("link", { name: "Back to First days" })).toBeVisible();
  app.router.history.back();
  await expect.element(next).toBeVisible();
  click(page.getByRole("link", { name: "Back to First days" }).element());
  await expect.poll(app.address).toBe("/topics/first-days");
  await expect.element(row).toHaveFocus();
});

test("a locked Build-up leads to the Thailand Pass, by its row and by its address", async () => {
  const app = await mountApp("/topics/street-food", { content });
  const row = page.getByRole("link", {
    name: /^Build a sentence with “want.*with the Thailand Pass$/,
  });
  await expect.element(row).toHaveAttribute("href", "/plans?topic=street-food");
  await app.router.navigate({ to: "/phrases/build/$id/replies", params: { id: "want" } });
  await expect.poll(app.address).toBe("/plans?topic=street-food");
  expect(app.audio.prepared).toEqual([]);
});

test("a Thailand Pass opens it, and when the Pass ends the clip stops and the Paywall opens", async () => {
  const app = await mountApp("/topics/street-food", {
    content,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(40)),
  });
  const row = page.getByRole("link", { name: /^Build a sentence with “want/ });
  await expect.element(row).toHaveAttribute("href", "/phrases/build/want");
  click(row.element());
  const play = page.getByRole("button", { name: "Play", exact: true });
  await expect.element(play).toBeVisible();
  click(play.element());
  expect(app.audio.started).toHaveLength(1);
  app.server.free(daysAfter(-1));
  await app.router.options.context.access.refresh();
  await expect.poll(app.address).toBe("/plans?topic=street-food");
  expect(app.audio.stops).toBeGreaterThan(0);
});

test("today's library shows no row, and the address of a Build-up is not found", async () => {
  const [topic] = frozenCatalog.topics;
  const app = await mountApp(`/topics/${topic?.id}`);
  await expect.element(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(document.querySelector('[data-slot="build-up-row"]')).toBeNull();
  await app.router.navigate({ to: "/phrases/build/$id", params: { id: "can" } });
  await expect.element(page.getByText("Not Found")).toBeVisible();
});

test("the address keeps the step, a wrong number leads to the nearest one, and it is ready again", async () => {
  const app = await mountApp("/phrases/build/can#3", { content });
  await expect.element(page.getByRole("heading", { level: 1, name: "Can I pay?" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Play", exact: true })).toBeVisible();
  click(page.getByRole("button", { name: "Next, without playing" }).element());
  await expect.poll(app.address).toBe("/phrases/build/can#4");
  expect(app.router.history.length).toBe(1);
});

test("a number that no step has opens the last one", async () => {
  await mountApp("/phrases/build/can#9", { content });
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Can I pay by scanning a QR code?" }))
    .toBeVisible();
});

test("a reply takes the place of the sentence, which waits at the top, and the way on stays the same", async () => {
  const app = await mountApp("/phrases/build/can#4", { content });
  const sentence = page.getByRole("heading", {
    level: 1,
    name: "Can I pay by scanning a QR code?",
  });
  await expect.element(sentence).toBeVisible();
  const [first, second] = [/^They may say: /, /^or: /].map((name) =>
    page.getByRole("button", { name }),
  );
  if (first === undefined || second === undefined) throw new Error("there are two rows");
  const tops = () => [first, second].map((row) => row.element().getBoundingClientRect().top);
  const before = tops();
  await first.click();
  await expect
    .element(page.getByRole("heading", { level: 1 }))
    .toHaveTextContent("You can scan right here");
  await expect.element(first).toHaveFocus();
  await expect.element(first).toHaveAttribute("aria-current", "true");
  expect(tops()).toEqual(before);
  expect(app.audio.started).toHaveLength(1);
  expect(slot("step-voice").textContent, "nothing speaks over the reply").toBe("");
  await expect.element(page.getByRole("button", { name: "Next phrase" })).toBeVisible();

  await page.getByRole("button", { name: /^Back to / }).click();
  await expect.element(sentence).toBeVisible();
  await expect.element(sentence).toHaveFocus();
  await expect.poll(() => app.audio.started).toHaveLength(2);
  expect(app.address()).toBe("/phrases/build/can#4");
  click(page.getByRole("button", { name: "Next phrase" }).element());
  await expect.poll(app.address).toMatch(/^\/phrases\/(?!build)/);
});

test("the address of the replies opens the last step with the first reply large, in silence", async () => {
  const app = await mountApp("/phrases/build/can/replies", { content });
  await expect
    .element(page.getByRole("button", { name: /^They may say: / }))
    .toHaveAttribute("aria-current", "true");
  expect(app.audio.started).toEqual([]);
  await expect.poll(app.address).toBe("/phrases/build/can#4");
  expect(app.router.history.length).toBe(1);
  const firstStep = document.querySelector<HTMLElement>('[data-slot="trail"] button');
  firstStep?.click();
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Can", exact: true }))
    .toBeVisible();
  await expect.poll(app.address).toBe("/phrases/build/can");
});

test.for([
  [390, 844, 0],
  [320, 480, 1],
] as const)(
  "on a phone of %i x %i the last step fades over the player only when it is cut",
  async ([width, height, fades]) => {
    await page.viewport(width, height);
    await mountApp("/phrases/build/can#4", { content });
    await expect.element(page.getByRole("button", { name: /^or: / })).toBeInTheDocument();
    await expect
      .poll(() => document.querySelectorAll('[data-slot="scroll-fade"]').length)
      .toBe(fades);
  },
);

test("on a small phone the keyboard scrolls a reply clear of the player", async () => {
  await page.viewport(320, 568);
  await mountApp("/phrases/build/can#4", { content });
  const last = page.getByRole("button", { name: /^or: / });
  await expect.element(last).toBeVisible();
  page
    .getByRole("button", { name: /^They may say: / })
    .element()
    .focus();
  await userEvent.keyboard("{Tab}");
  await expect.element(last).toHaveFocus();
  const { bottom } = last.element().getBoundingClientRect();
  expect(bottom).toBeLessThanOrEqual(slot("screen-footer").getBoundingClientRect().top);
});

test("More on the last step explains the large line word by word, theirs or yours", async () => {
  await mountApp("/phrases/build/can/replies", { content: meantReplyCatalog });
  const more = page.getByRole("button", { name: "More" });
  const opener = page.getByRole("button", { name: "Hear each word" });
  await expect.element(more).toBeVisible();
  click(more.element());
  await expect.element(opener).toBeVisible();
  click(opener.element());
  await expect.element(page.getByRole("list", { name: /^They may say: / })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(opener).not.toBeInTheDocument();
  click(page.getByRole("button", { name: /^Back to / }).element());
  click(more.element());
  await expect.element(page.getByRole("list", { name: /^You say: / })).toBeVisible();
});

test("Next on the last step opens a new phrase of the Scene, and does not move the Learner's place", async () => {
  const local = opened("how-much");
  const app = await mountApp("/phrases/build/can#4", { content, local });
  const skip = page.getByRole("button", { name: "Next phrase" });
  await expect.element(skip).toBeVisible();
  expect(JSON.parse(local.get(placesKey) ?? "")).toEqual({
    opened: ["how-much"],
    recent: ["how-much"],
    built: ["pay-by-scan"],
  });
  click(skip.element());
  await expect.poll(app.address).toBe("/phrases/takeaway");
});

test("a sentence that was built has its tick in the Topic, and Home counts it and stays at its phrase", async () => {
  const local = opened(...courseUpTo(content, "how-much"));
  const app = await mountApp("/phrases/build/can#3", { content, local });
  await expect.element(page.getByRole("heading", { level: 1, name: "Can I pay?" })).toBeVisible();
  const name = "Open: Can I pay by scanning a QR code?";
  const row = page.getByRole("link", { name, exact: true });
  const ticked = page.getByRole("link", { name: `${name} Done before.`, exact: true });
  const homeText = async () => {
    await app.router.navigate({ to: "/" });
    await expect.element(page.getByText(/^Next .*take it to go, please$/)).toBeVisible();
    return page.getByRole("main").element().textContent;
  };
  const home = await homeText();
  expect(home).toContain(" 2 of 5.");
  await app.router.navigate({ to: "/topics/$id", params: { id: "first-days" } });
  await expect.element(row).toBeVisible();
  await app.router.navigate({ to: "/phrases/build/$id", params: { id: "can" }, hash: "4" });
  await expect.element(page.getByText(/^After a verb, /)).toBeVisible();
  await app.router.navigate({ to: "/topics/$id", params: { id: "first-days" } });
  await expect.element(ticked).toBeVisible();
  expect(await homeText()).toBe(
    home
      .replace("1 of 5 phrases done", "2 of 5 phrases done")
      .replace(" 2 of 5.", " 2 of 5. 2 so far."),
  );
});

test("after the last step Next says which new phrase comes, and opens it", async () => {
  await page.viewport(390, 844);
  const local = opened(...ids.filter((id) => id !== "less-sweet"));
  const app = await mountApp("/phrases/build/can#4", { content, local });
  const end = page.getByText(/^After a verb, /);
  await expect
    .element(end)
    .toHaveTextContent(
      "After a verb, dâai is “can”, dâai mái is “can I?”, and mâi dâai is “cannot”. Next: “Less sweet, please”",
    );
  await page.getByRole("button", { name: "Next phrase" }).click();
  await expect.poll(app.address).toBe("/phrases/less-sweet");
});

test.each([390, 1280])("at %i px Next is Done when no phrase is new", async (width) => {
  await page.viewport(width, 844);
  const app = await mountApp("/phrases/build/can#4", { content, local: opened(...ids) });
  await expect.element(page.getByText(/^After a verb, .* This Topic is finished\.$/)).toBeVisible();
  await page.getByRole("button", { name: /^Done/ }).click();
  await expect.poll(app.address).toBe("/topics/first-days");
});

test("on a desktop the row stands over its Scene and in the list, where Up and Down reach it", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/topics/first-days", { content });
  const row = page.getByRole("link", { name: /^Build a sentence with “can”/ });
  await expect.element(row).toBeVisible();
  expect(row.element().closest("section")?.querySelector("h3")).not.toBeNull();
  click(row.element());
  await expect.element(page.getByRole("heading", { level: 2, name: "Can" })).toBeVisible();
  press("ArrowDown");
  await expect
    .element(page.getByRole("heading", { level: 2, name: "How much is this?" }))
    .toBeVisible();
  press("ArrowUp");
  await expect.poll(app.address).toBe("/phrases/build/can");
  await expect.element(page.getByRole("heading", { level: 2, name: "Can" })).toBeVisible();
  press("Escape");
  await expect.poll(app.address).toBe("/topics/first-days");
  await expect.element(row).toHaveFocus();
  click(row.element());
  await expect.element(page.getByRole("heading", { level: 2, name: "Can" })).toBeVisible();
  press("ArrowDown");
  await expect
    .element(page.getByRole("heading", { level: 2, name: "How much is this?" }))
    .toBeVisible();
  press("Escape");
  await expect
    .element(page.getByRole("link", { name: "How much is this?", exact: true }))
    .toHaveFocus();
});

test("on a desktop the address of the replies shows the last step with the first reply large", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/phrases/build/can/replies", { content });
  await expect
    .element(page.getByRole("heading", { level: 2, name: "You can scan right here." }))
    .toBeVisible();
  await expect.poll(app.address).toBe("/phrases/build/can#4");
  press("ArrowLeft");
  await expect.poll(app.address).toBe("/phrases/build/can#3");
  expect(app.router.history.length).toBe(1);
});

test("on a desktop the next Build-up of the Topic opens at its own first step", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/phrases/build/eat#3", { content });
  await expect
    .element(page.getByRole("heading", { level: 2, name: "I've eaten already" }))
    .toBeVisible();
  click(page.getByRole("link", { name: "Build a sentence with “go”" }).element());
  await expect.element(page.getByRole("heading", { level: 2, name: "Go" })).toBeVisible();
  expect(app.address()).toBe("/phrases/build/go");
});

test("steps in quick succession stay on the same screen", async () => {
  await page.viewport(1280, 800);
  const app = await mountApp("/phrases/build/can", { content });
  await expect.element(page.getByRole("heading", { level: 2, name: "Can" })).toBeVisible();
  const line = document.querySelector('[data-slot="step-line"]');
  for (const key of ["ArrowRight", "ArrowRight", "ArrowLeft", "ArrowRight", "ArrowRight"]) {
    press(key);
    await Promise.resolve();
  }
  await expect.poll(app.address).toBe("/phrases/build/can#4");
  await expect
    .element(page.getByRole("heading", { level: 2, name: "Can I pay by scanning a QR code?" }))
    .toBeVisible();
  expect(document.querySelector('[data-slot="step-line"]')).toBe(line);
});

test("a step that somebody writes into the address opens", async () => {
  const app = await mountApp("/phrases/build/can#2", { content });
  await expect.element(page.getByRole("heading", { level: 1, name: "Can I?" })).toBeVisible();
  app.router.history.push("/phrases/build/can#3");
  await expect.element(page.getByRole("heading", { level: 1, name: "Can I pay?" })).toBeVisible();
  app.router.history.back();
  await expect.element(page.getByRole("heading", { level: 1, name: "Can I?" })).toBeVisible();
});

test.for([
  { width: 390, level: 1 },
  { width: 1280, level: 2 },
])("at $width px the last step stays until the phrase is there", async ({ width, level }) => {
  await page.viewport(width, 844);
  const slow = slowContent();
  const app = await mountApp("/phrases/build/can#4", { content: slow.content });
  const name = "Can I pay by scanning a QR code?";
  await expect.element(page.getByRole("heading", { level, name })).toBeVisible();
  const next = page.getByRole("button", { name: "Next phrase" });
  const left = await leave(slow, () => click(next.element()));
  await expect.element(page.getByRole("heading", { level, name })).not.toBeInTheDocument();
  expect(app.address()).toMatch(/^\/phrases\/(?!build)/);
  expect(left).toEqual([name]);
});

test("on a desktop a step stays until the next Build-up is there", async () => {
  await page.viewport(1280, 800);
  const slow = slowContent();
  await mountApp("/phrases/build/eat#4", { content: slow.content });
  const name = "Have you eaten yet?";
  await expect.element(page.getByRole("heading", { level: 2, name })).toBeVisible();
  const left = await leave(slow, () => press("ArrowDown"));
  await expect.element(page.getByRole("heading", { level: 2, name: "Go" })).toBeVisible();
  expect(left).toEqual([name]);
});

interface SlowContent {
  readonly content: ContentCatalog;
  /** Keeps every page that is asked for from now on waiting, until the returned function is called. */
  hold: () => () => void;
}

function slowContent(): SlowContent {
  let wait = Promise.resolve();
  return {
    content: {
      ...content,
      getBuildUp: async (id) => {
        await wait;
        return content.getBuildUp(id);
      },
      getPhrase: async (id) => {
        await wait;
        return content.getPhrase(id);
      },
    },
    hold() {
      const { promise, resolve } = Promise.withResolvers<void>();
      wait = promise;
      return resolve;
    },
  };
}

/** Goes to another page that is slow to come, and returns every heading that stood there meanwhile. */
async function leave(slow: SlowContent, go: () => void): Promise<readonly string[]> {
  const release = slow.hold();
  const seen = new Set<string>();
  const look = () => {
    const heading = document.querySelector('[data-title][aria-hidden="false"] h1, h2[data-title]');
    seen.add(heading?.textContent ?? "none");
  };
  const observer = new MutationObserver(look);
  observer.observe(document.body, { subtree: true, childList: true, characterData: true });
  go();
  for (let frame = 0; frame < 6; frame += 1) await new Promise(requestAnimationFrame);
  look();
  observer.disconnect();
  release();
  return [...seen];
}

function press(key: string): void {
  const target = document.activeElement ?? document.body;
  target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
}

function click(element: Element): void {
  if (element instanceof HTMLElement) element.click();
}

test.each([
  { width: 390, next: " Next: “How much is this?”" },
  { width: 1024, next: "" },
  { width: 1200, next: "" },
  { width: 1280, next: "" },
  { width: 1440, next: " Next: “How much is this?”" },
])("at $width px the last step says how Thai asks, and:$next", async ({ width, next }) => {
  await page.viewport(width, 844);
  await mountApp("/phrases/build/can#4", { content });
  const ends = page.getByText(/^After a verb, /);
  await expect.element(ends).toBeVisible();
  const play = page.getByRole("button", { name: "Play", exact: true }).element();
  const { height } = ends.element().getBoundingClientRect();
  expect(height).toBeLessThan(play.getBoundingClientRect().height);
  const shown = ends.element();
  const innerText = shown instanceof HTMLElement ? shown.innerText : "";
  const title = page.getByRole("heading", { name: "Can I pay by scanning a QR code?" }).element();
  const word = page.getByText("jàai", { exact: true }).first().element();
  for (const near of [title, word]) {
    const [box, sentence] = [textBoxOf(near), textBoxOf(shown)];
    const isApart = box.right <= sentence.left || box.bottom <= sentence.top;
    expect(isApart || sentence.bottom <= box.top || sentence.right <= box.left).toBe(true);
  }
  expect(innerText.replaceAll(/\s+/gu, " ")).toBe(
    `After a verb, dâai is “can”, dâai mái is “can I?”, and mâi dâai is “cannot”.${next}`,
  );
});

test("a Build-up that shows no way of asking says that its sentence is complete", async () => {
  await mountApp("/phrases/build/go#3", { content });
  await expect.element(page.getByText(/^The sentence is complete\./)).toBeVisible();
});

test("on a small phone the way of asking leaves out what is next, and no sound breaks in two", async () => {
  await page.viewport(320, 568);
  await mountApp("/phrases/build/can#4", { content });
  await expect.element(page.getByText(/^After a verb, /)).toBeVisible();
  await expect.element(page.getByText(/^Next: /)).not.toBeVisible();
  const sounds = document.querySelectorAll('[data-slot="end-line"] .font-sound');
  expect([...sounds].map((sound) => sound.getClientRects().length)).toEqual([1, 1, 1]);
});

test("before the last step nobody sees or hears that the sentence is complete", async () => {
  await mountApp("/phrases/build/can#3", { content });
  await expect.element(page.getByRole("button", { name: /^Next/ }).first()).toBeVisible();
  await expect.element(page.getByText(/^After a verb, /)).not.toBeVisible();
});

describe.each([
  [160, 284],
  [180, 320],
  [195, 422],
])("at 200% zoom, %i x %i", (width, height) => {
  test.each([
    ["the first step", "/phrases/build/can", "Can"],
    ["the last step", "/phrases/build/can#4", "Can I pay by scanning a QR code?"],
  ])("the words of %s can be read over the buttons", async (_, address, title) => {
    await page.viewport(width, height);
    await mountApp(address, { content });
    const heading = page.getByRole("heading", { level: 1, name: title, exact: true });
    await expect.element(heading).toBeVisible();
    const player = page.getByRole("region", { name: "Player" });
    const [slower, play, next] = [...player.element().querySelectorAll("button")].map(boxOf);
    expect([slower?.right, play?.right]).toEqual([
      expect.toSatisfy((right) => right <= (play?.left ?? 0)),
      expect.toSatisfy((right) => right <= (next?.left ?? 0)),
    ]);
    const said = [...document.querySelectorAll('main [data-slot="tone-syllable-text"]')].filter(
      (word) => word.checkVisibility({ visibilityProperty: true }),
    );
    expect(said.length).toBeGreaterThan(0);
    for (const word of said) {
      word.scrollIntoView({ block: "center", behavior: "instant" });
      await expectOnTop(page.elementLocator(word));
    }
    const back = page.getByRole("link", { name: "Back to First days" });
    back.element().scrollIntoView({ block: "center", behavior: "instant" });
    await expectOnTop(back);
  });
});

test.each([
  [320, 568],
  [375, 553],
  [360, 592],
  [360, 640],
  [375, 667],
])(
  "at %i x %i the way of asking stands clear of the player and its soft edge",
  async (width, height) => {
    await page.viewport(width, height);
    await mountApp("/phrases/build/can#4", { content });
    const ends = page.getByText(/^After a verb, /);
    await expect.element(ends).toBeVisible();
    const player = document.querySelector('[data-slot="screen-footer"]');
    const edge = document.querySelector('[data-slot="scroll-fade"]') ?? player;
    const replies = page.getByRole("group", { name: "What they may say back" }).element();
    const [first, last] = ["dâai", "mâi dâai"].map((sound) =>
      ends.getByText(sound, { exact: true }).element().getBoundingClientRect(),
    );
    expect(first?.bottom).toBeLessThanOrEqual(edge?.getBoundingClientRect().top ?? 0);
    expect(last?.top).toBeLessThanOrEqual(edge?.getBoundingClientRect().top ?? 0);
    expect(last?.bottom).toBeLessThanOrEqual(replies.getBoundingClientRect().top);
  },
);

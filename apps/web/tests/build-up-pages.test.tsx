import type { ContentCatalog } from "@streetthai/content";
import { beforeEach, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { placesKey } from "../src/features/topics/places.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { buildUpCatalog, meantReplyCatalog } from "./build-up-library.ts";
import { frozenCatalog } from "./frozen-pack.ts";

const content = buildUpCatalog;
const back = page.getByRole("link", { name: "Back to the sentence" });

useAppPage("build-up-pages-test");

beforeEach(async () => {
  await page.viewport(390, 844);
});

test("a Topic has a row for each Build-up above its Scene, and Back returns to the row", async () => {
  const app = await mountApp("/topics/first-days", { content });
  const row = page.getByRole("link", { name: /^Build a sentence with “can”/ });
  await expect.element(row).toBeVisible();
  expect(row.element().textContent).toContain("In 4 steps: “Can I pay by scanning a QR code?”");
  const scene = row.element().closest("ul")?.nextElementSibling;
  expect(scene?.querySelector('[href="/phrases/pay-by-scan"]')).not.toBeNull();
  click(row.element());
  await expect.element(page.getByRole("heading", { level: 1, name: "Can" })).toBeVisible();
  expect(app.address()).toBe("/phrases/build/can");
  click(page.getByRole("link", { name: "Back to First days" }).element());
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

test("Back from the replies returns to the last step, which counts as heard, and Back again leaves", async () => {
  const app = await mountApp("/phrases/build/can#4", {
    content,
    before: ["/topics/first-days"],
  });
  const replies = page.getByRole("link", { name: /^They may say/ });
  await expect.element(replies).toBeVisible();
  click(replies.element());
  await expect.poll(app.address).toBe("/phrases/build/can/replies");
  await expect.element(back).toBeVisible();
  click(back.element());
  await expect.poll(app.address).toBe("/phrases/build/can#4");
  await expect.element(page.getByRole("button", { name: "Next, to the Scene" })).toBeVisible();
  app.router.history.back();
  await expect.poll(app.address).toBe("/topics/first-days");
});

test("More on the page of the replies explains the large line word by word, theirs or yours", async () => {
  await mountApp("/phrases/build/can/replies", { content: meantReplyCatalog });
  await expect.element(back).toBeVisible();
  const more = page.getByRole("button", { name: "More" });
  const opener = page.getByRole("button", { name: "Word by word" });
  click(more.element());
  await expect.element(opener).toBeVisible();
  click(opener.element());
  await expect.element(page.getByRole("list", { name: /^They may say: / })).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(opener).not.toBeInTheDocument();
  click(page.getByRole("button", { name: /^Play: Can I pay by scanning/ }).element());
  click(more.element());
  await expect.element(page.getByRole("list", { name: /^You say: / })).toBeVisible();
});

test("replies that were opened directly lead back to the last step without a second entry", async () => {
  const app = await mountApp("/phrases/build/can/replies", { content });
  await expect.element(back).toBeVisible();
  click(back.element());
  await expect.poll(app.address).toBe("/phrases/build/can#4");
  await expect.element(page.getByRole("button", { name: "Next, to the Scene" })).toBeVisible();
  expect(app.router.history.length).toBe(1);
});

test("Next on the last step opens the Scene, and does not move the Learner's place", async () => {
  const kept = JSON.stringify({ opened: { "first-days": "how-much" }, topicId: "first-days" });
  const local = new Map([[placesKey, kept]]);
  const app = await mountApp("/phrases/build/can#4", { content, local });
  const skip = page.getByRole("button", { name: "Next, to the Scene" });
  await expect.element(skip).toBeVisible();
  expect(local.get(placesKey)).toBe(kept);
  click(skip.element());
  await expect.poll(app.address).toBe("/phrases/takeaway");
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
  press("Escape");
  await expect.poll(app.address).toBe("/topics/first-days");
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

test("on the way to the replies the last step stays until they are there, and nothing takes the address back", async () => {
  const slow = slowContent();
  const app = await mountApp("/phrases/build/can#4", { content: slow.content });
  const replies = page.getByRole("link", { name: /^They may say/ });
  await expect.element(replies).toBeVisible();
  const left = await leave(slow, () => click(replies.element()));
  await expect.element(back).toBeVisible();
  expect(app.address()).toBe("/phrases/build/can/replies");
  expect(left).toEqual(["Can I pay by scanning a QR code?"]);
});

test.for([
  { width: 390, level: 1 },
  { width: 1280, level: 2 },
])("at $width px the last step stays until the Scene is there", async ({ width, level }) => {
  await page.viewport(width, 844);
  const slow = slowContent();
  const app = await mountApp("/phrases/build/can#4", { content: slow.content });
  const name = "Can I pay by scanning a QR code?";
  await expect.element(page.getByRole("heading", { level, name })).toBeVisible();
  const next = page.getByRole("button", { name: "Next, to the Scene" });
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

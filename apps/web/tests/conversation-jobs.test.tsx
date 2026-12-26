import type { ConversationCard } from "@streetthai/content";
import { afterEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { Choices, Place } from "../src/features/conversation/conversation-places.ts";
import { useRidePage } from "./ball-ride-harness.tsx";
import { act, glide } from "./build-up-harness.tsx";
import { openConversation, title, type Opened } from "./conversation-harness.tsx";
import { conversation, manyJobs } from "./conversation-library.ts";
import { expectNoOverlap, expectTargets } from "./screen-checks.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

useRidePage();

afterEach(resetZoom);

const five = [
  "I’m here on holiday.",
  "I’m retired.",
  "I’m studying.",
  "I work at a company.",
  "I work online.",
];
const none = "None of these. Go on without an answer.";

test("without recordings of further jobs the question is as it always was", async () => {
  await opened({}, { conversation });
  expect(buttons()).toEqual([...conversation.occupations.map(sentence), none]);
  expect(document.body.textContent).not.toContain("Another job");
});

describe("“Another job”", () => {
  test("stands under the five answers, opens the jobs, and Back leads to the five", async () => {
    const { motion, log } = await opened();
    expect(buttons().slice(0, 5).toSorted()).toEqual(five.toSorted());
    expect(buttons().slice(5)).toEqual(["Another job", none]);
    await press("Another job", motion);
    expect(buttons()).toEqual([...manyJobs.moreOccupations.map(sentence), none]);
    expect(document.activeElement?.textContent).toBe("More jobs");
    await back();
    expect(buttons().slice(5)).toEqual(["Another job", none]);
    expect(document.activeElement?.textContent).toBe("Another job");
    expect(log).toEqual([]);
  });

  test("a job from it is the Learner's line and is kept, and Back leads to the question", async () => {
    const { motion, kept } = await opened();
    await press("Another job", motion);
    await press("I’m a nurse.", motion);
    expect([title(), kept.at(-1)?.occupation]).toEqual(["I’m a nurse.", "im-a-nurse"]);
    await back();
    await glide(motion, 900);
    expect([title(), buttons().length]).toEqual(["What do you do?", 7]);
  });

  test("“None of these” goes on from the second list too", async () => {
    const { motion, kept } = await opened();
    await press("Another job", motion);
    await press(none, motion);
    expect([title(), kept.at(-1)?.occupation]).toEqual(["Nice to meet you.", "none"]);
  });

  test("the second half of a double tap chooses no job", async () => {
    const { kept } = await opened();
    await act(() => find("Another job").click());
    await act(() => find("I’m a nurse.").click());
    expect([buttons().length, kept.length]).toEqual([8, 0]);
  });

  test("the number keys choose from the list that is open", async () => {
    const { motion, kept } = await opened({}, { isWide: true });
    find("Another job").focus();
    await userEvent.keyboard("{Enter}");
    await glide(motion, 900);
    await userEvent.keyboard("2");
    expect(kept.at(-1)?.occupation).toBe("im-a-doctor");
  });

  test("the page of the lines and the talk from memory say the job", async () => {
    const choices = { country: "from-uk", occupation: "my-own-business" };
    await opened(choices, { place: { part: "lines" } });
    expect(document.body.textContent).toContain("I run my own business.");
  });

  test("Bee asks for the job in the talk from memory, and the Learner says it", async () => {
    const choices = { country: "from-uk", occupation: "my-own-business" };
    await opened(choices, { place: { part: "talk", key: "own-work" } });
    expect(title()).toBe("I run my own business.");
  });
});

test.for([
  { width: 320, height: 568, zoom: 1 },
  { width: 320, height: 640, zoom: 2 },
  { width: 360, height: 640, zoom: 1 },
  { width: 390, height: 844, zoom: 1 },
  { width: 768, height: 1024, zoom: 1 },
  { width: 1024, height: 640, zoom: 1 },
  { width: 1280, height: 720, zoom: 1 },
  { width: 1280, height: 720, zoom: 2 },
])("both lists fit at $width x $height with text at $zoom", async (room) => {
  await page.viewport(room.width, room.height);
  if (room.zoom > 1) await zoomText(room.zoom);
  const { motion } = await opened({}, { isWide: room.width >= 1024 });
  for (const isFirst of [true, false]) {
    const main = document.querySelector("main");
    if (main === null) throw new Error("the page has no main part");
    expectTargets(main);
    expectNoOverlap([...main.querySelectorAll<HTMLElement>('[role="group"] button')]);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(room.width);
    find(none).scrollIntoView();
    expect(find(none).getBoundingClientRect().bottom).toBeLessThanOrEqual(room.height);
    if (isFirst) await press("Another job", motion);
  }
});

interface Setup {
  readonly place?: Place;
  readonly isWide?: boolean;
  readonly conversation?: typeof manyJobs;
}

async function opened(
  choices: Partial<Choices> = {},
  { place = { part: "learn", key: "ask-work" }, ...setup }: Setup = {},
): Promise<Opened> {
  const talk = await openConversation(place, { choices, conversation: manyJobs, ...setup });
  await glide(talk.motion, 900);
  return talk;
}

async function press(name: string, motion: Opened["motion"]): Promise<void> {
  await act(() => find(name).click());
  await glide(motion, 900);
}

async function back(): Promise<void> {
  await act(() => document.querySelector<HTMLElement>('[aria-label="Back"]')?.click());
}

function find(name: string): HTMLElement {
  const found = [...document.querySelectorAll<HTMLElement>('[role="group"] button')].find(
    (button) => label(button) === name,
  );
  if (found === undefined) throw new Error(`no button "${name}"`);
  return found;
}

function buttons(): readonly string[] {
  return [...document.querySelectorAll('[role="group"] button')].map(label);
}

/** The words of a button, without the number of its key. */
function label({ textContent }: Element): string {
  return textContent.replace(/\d$/u, "");
}

function sentence({ meaning }: ConversationCard): string {
  return meaning.replaceAll("'", "’");
}

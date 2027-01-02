import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import type { SayEvent } from "../src/features/daily-talk/said-after.ts";
import { iSaidIt, SaidButton } from "../src/features/daily-talk/said-button.tsx";
import { mountTalk, talkLine, talkWorld, useTalkPage } from "./talk-harness.tsx";

useTalkPage();

const said = page.getByRole("button", { name: iSaidIt });

async function openTurn() {
  const world = talkWorld();
  const events: SayEvent[] = [];
  const { spoken } = talkLine("like-it-a-lot");
  mountTalk(world, () => (
    <SaidButton line={spoken} clock={world.clock} onEvent={(event) => events.push(event)} />
  ));
  await expect.element(said).toBeVisible();
  return { events, wait: (ms: number) => world.clock.advance(ms) };
}

test("one tap after the line says that it was said, and nothing counts before it", async () => {
  const { events, wait } = await openTurn();
  wait(2000);
  expect(events).toEqual([]);
  await said.click();
  expect(events).toEqual([{ type: "said", ms: 2000 }]);
});

test("a tap at once counts as not said", async () => {
  const { events } = await openTurn();
  await said.click();
  expect(events).toEqual([{ type: "unsaid" }]);
});

test.each(["{Enter}", "{ }"])(
  "the key %s taps it once, with the focus and without it",
  async (key) => {
    const { events, wait } = await openTurn();
    wait(2000);
    await userEvent.keyboard(key);
    await userEvent.tab();
    await expect.element(said).toHaveFocus();
    await userEvent.keyboard(key);
    expect(events.map(({ type }) => type)).toEqual(["said", "said"]);
  },
);

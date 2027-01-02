import type { SpokenLine } from "@streetthai/content";
import { useState } from "react";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { HoldToSay, type SayEvent } from "../src/features/daily-talk/hold-to-say.tsx";
import type { TalkClock } from "../src/features/daily-talk/talk-clock.ts";
import {
  expectStill,
  fingerOn,
  mountTalk,
  pass,
  talkLine,
  talkWorld,
  useTalkPage,
} from "./talk-harness.tsx";
import { mouse } from "./touch.ts";

useTalkPage();

const speak = page.getByRole("button", { name: "Speak" });
const done = page.getByRole("button", { name: "Done" });
const like = talkLine("like-it-a-lot").spoken;

interface TurnProps {
  line: SpokenLine;
  clock: TalkClock;
  onEvent: (event: SayEvent) => void;
}

function Turn({ line, clock, onEvent }: TurnProps) {
  const [wasTooShort, setWasTooShort] = useState(false);
  return (
    <HoldToSay
      line={line}
      wasTooShort={wasTooShort}
      clock={clock}
      onEvent={(event) => {
        if (event.type === "tooShort") setWasTooShort(true);
        onEvent(event);
      }}
    />
  );
}

function openTurn(line: SpokenLine = like) {
  const world = talkWorld();
  const events: SayEvent[] = [];
  mountTalk(world, () => (
    <Turn line={line} clock={world.clock} onEvent={(event) => events.push(event)} />
  ));
  const finger = fingerOn(speak);
  const wait = (ms: number) => pass(world, ms);
  const hold = async (ms: number) => {
    await finger.down();
    wait(ms);
    await finger.up();
  };
  /** The tap that ends a turn. However long the finger then stays, nothing counts. */
  const end = async () => {
    await finger.down();
    expectStill(world);
    await finger.up();
  };
  return { events, finger, hold, end, wait, world };
}

test("rule 1: half of a recording of 1.70 s is too short after 0.84 s, and said after 0.86 s", async () => {
  expect(like.clip?.timing?.length).toBe(1.7);
  const { events, hold, end, wait } = openTurn();

  await hold(100);
  wait(740);
  await end();
  expect(events).toEqual([{ type: "began" }, { type: "tooShort", ms: 840 }]);
  await expect.element(speak).toBeVisible();

  await hold(100);
  wait(760);
  await end();
  expect(events.slice(2)).toEqual([{ type: "began" }, { type: "said", ms: 860 }]);
});

test("rule 2: too short is said once, and after the second time the talk goes on", async () => {
  const { events, hold, end, wait } = openTurn();

  for (const _ of ["the first time", "the second time"]) {
    await hold(100);
    wait(500);
    await end();
  }

  expect(events).toEqual([
    { type: "began" },
    { type: "tooShort", ms: 600 },
    { type: "began" },
    { type: "unsaid", ms: 600 },
  ]);
});

test("rule 3: 1.2 s held, and 1.2 s between two taps, are the same", async () => {
  const held = openTurn();
  await held.hold(1200);
  expect(held.events).toEqual([{ type: "began" }, { type: "said", ms: 1200 }]);

  held.events.length = 0;
  await held.hold(100);
  held.wait(1100);
  await held.end();
  expect(held.events).toEqual([{ type: "began" }, { type: "said", ms: 1200 }]);
});

test("rule 4: a press of 0.4 s is a tap, so the button says Done and waits", async () => {
  const { events, hold, wait } = openTurn();

  await hold(400);
  await expect.element(done).toBeVisible();
  wait(3000);

  expect(events).toEqual([{ type: "began" }]);
  await expect.element(done).toBeVisible();
});

test("rule 5: two taps of a trembling hand, 300 ms apart, only begin the turn", async () => {
  const { events, hold, wait } = openTurn();

  await hold(50);
  wait(250);
  await hold(50);
  wait(200);

  expect(events).toEqual([{ type: "began" }]);
  await expect.element(done).toBeVisible();
});

test("rule 6: one syllable is never too short, also when it is held for 0.2 s", async () => {
  const banana = talkLine("word-banana").spoken;
  expect(banana.syllables).toHaveLength(1);
  const { events, hold } = openTurn(banana);

  await hold(200);

  expect(events).toEqual([{ type: "began" }, { type: "said", ms: 200 }]);
});

test("a finger that slips off the button while it holds still ends the turn", async () => {
  const { events, finger, wait } = openTurn();

  await finger.down();
  wait(700);
  await finger.slip(160);
  wait(700);
  await finger.up();

  expect(events).toEqual([{ type: "began" }, { type: "said", ms: 1400 }]);
});

test("a mouse holds it as a finger does", async () => {
  const { events, wait } = openTurn();
  const box = speak.element().getBoundingClientRect();

  await mouse("mousePressed", box);
  wait(1000);
  await mouse("mouseReleased", box);

  expect(events).toEqual([{ type: "began" }, { type: "said", ms: 1000 }]);
});

test("with the keyboard alone Enter taps it, and Space holds it", async () => {
  const { events, wait } = openTurn();
  await userEvent.tab();
  await expect.element(speak).toHaveFocus();

  await userEvent.keyboard("{Enter}");
  wait(1000);
  await userEvent.keyboard("{Enter}");
  expect(events).toEqual([{ type: "began" }, { type: "said", ms: 1000 }]);

  events.length = 0;
  await userEvent.keyboard("{ >}");
  wait(1000);
  await userEvent.keyboard("{/ }");
  expect(events).toEqual([{ type: "began" }, { type: "said", ms: 1000 }]);
  await expect.element(speak).toHaveFocus();
});

test("a screen reader taps it without a finger, and hears how", async () => {
  const { events, wait } = openTurn();
  await expect
    .element(speak)
    .toHaveAccessibleDescription("Double tap, say it, and double tap again.");

  const button = speak.element();
  if (!(button instanceof HTMLElement)) throw new Error("the button is no button");
  button.click();
  wait(1000);
  button.click();

  expect(events).toEqual([{ type: "began" }, { type: "said", ms: 1000 }]);
});

test("a long press opens no menu of the phone", async () => {
  openTurn();
  const menu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
  speak.element().dispatchEvent(menu);
  expect(menu.defaultPrevented).toBe(true);
});

test("a call, another app and 20 seconds end the turn, and nothing counts", async () => {
  const { events, hold, wait, world } = openTurn();

  await hold(100);
  window.dispatchEvent(new Event("blur"));
  await hold(100);
  wait(19_880);
  expect(events.map(({ type }) => type)).toEqual(["began", "readyAgain", "began"]);
  wait(40);

  expect(events.map(({ type }) => type)).toEqual(["began", "readyAgain", "began", "readyAgain"]);
  await expect.element(speak).toBeVisible();
  expectStill(world);
});

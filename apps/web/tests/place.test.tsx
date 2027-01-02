import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { Place, type PlaceProps } from "../src/features/daily-talk/place.tsx";
import { TalkBar, type TalkBarEvent } from "../src/features/daily-talk/talk-bar.tsx";
import {
  TalkFoot,
  type TalkFootProps,
  type TurnFootEvent,
} from "../src/features/daily-talk/talk-foot.tsx";
import { TalkGround, TalkScreen } from "../src/features/daily-talk/talk-screen.tsx";
import { channelsOf, paintedAt } from "./painted-picture.ts";
import { boxOf } from "./screen-checks.ts";
import { holdAnimations } from "./stepped-motion.ts";
import {
  allowMotion,
  mountTalk,
  talkLine,
  talkWorld,
  useTalkPage,
  views,
} from "./talk-harness.tsx";
import { ignore } from "./talk-pages.tsx";

useTalkPage();

const desk = { street: "ploy/desk" } as const;
const stall = { street: "stall/stall" } as const;
const cup = { zoom: 2, x: 0.86, y: 0.5, height: 300 };

async function openPlace(first: PlaceProps) {
  await page.viewport(390, 844);
  const show = mountTalk(talkWorld(), () => <PlaceAlone {...first} />);
  return (next: PlaceProps) => show(() => <PlaceAlone {...next} />);
}

function PlaceAlone(props: PlaceProps) {
  return (
    <TalkScreen>
      <Place {...props} />
    </TalkScreen>
  );
}

test("a place stands from edge to edge, and no view shows what is outside the picture", async () => {
  await openPlace({ picture: desk, view: cup });
  const [frame, picture] = [boxOf(part("place")), boxOf(part("place-camera"))];
  expect([frame.left, frame.right, Math.round(frame.height)]).toEqual([0, 390, 300]);
  expect(picture.width).toBeCloseTo(780);
  for (const [inside, outside] of [
    [picture.left, frame.left],
    [picture.top, frame.top],
    [-picture.right, -frame.right],
    [-picture.bottom, -frame.bottom],
  ] as const) {
    expect(inside).toBeLessThanOrEqual(outside + 0.01);
  }
});

test("in a low frame the camera steps back, and the drawing still reaches all four sides", async () => {
  await page.viewport(390, 844);
  const show = mountTalk(talkWorld(), () => <LowPlace x={0.5} />);
  for (const x of [0, 0.5, 1]) {
    show(() => <LowPlace x={x} />);
    const [frame, picture] = [boxOf(part("place")), boxOf(part("place-camera"))];
    expect(frame.height).toBe(96);
    expect(picture.width).toBeLessThan(390);
    const unit = picture.width / 164;
    expect(picture.left - 60 * unit).toBeLessThanOrEqual(0.01);
    expect(picture.left + 232 * unit).toBeGreaterThanOrEqual(389.99);
    expect(picture.top).toBeLessThanOrEqual(0.01);
    expect(picture.bottom).toBeGreaterThanOrEqual(95.99);
  }
});

interface LowPlaceProps {
  x: number;
}

function LowPlace({ x }: LowPlaceProps) {
  return (
    <div className="flex h-24 flex-col">
      <Place picture={desk} view={{ zoom: 1.7, x, y: 0.5, height: 340 }} />
    </div>
  );
}

test("another view of the same picture moves the camera there, and the picture stays the same one", async () => {
  await allowMotion();
  const show = await openPlace({ picture: desk, view: views.deskWide });
  const camera = part("place-camera");
  expect(boxOf(camera).width).toBeLessThan(700);
  await holdAnimations();

  show({ picture: desk, view: cup });
  expect(part("place-camera")).toBe(camera);
  const moves = camera.getAnimations();
  expect(moves.map(({ effect }) => effect?.getTiming().duration)).toContain(420);
  expect(boxOf(camera).width).toBeLessThan(700);
  for (const move of document.getAnimations()) move.finish();
  expect(boxOf(camera).width).toBeCloseTo(780);
});

test("another picture comes from the right, and the one before leaves to the left and is gone", async () => {
  await allowMotion();
  const show = await openPlace({ picture: desk, view: views.desk });
  expect(boxOf(part("place-shot")).left).toBe(0);
  await holdAnimations();

  show({ picture: stall, view: views.stall });
  const [before, after] = shots();
  expect(shots()).toHaveLength(2);
  if (before === undefined || after === undefined) throw new Error("no walk");
  expect([boxOf(before).left, boxOf(after).left]).toEqual([0, 390]);
  for (const walk of [before, after]) {
    for (const animation of walk.getAnimations()) animation.finish();
  }

  await expect.poll(shots, { interval: 4 }).toEqual([after]);
  expect(boxOf(after).left).toBe(0);
});

test("with less motion another view and another picture are there at once", async () => {
  const show = await openPlace({ picture: desk, view: views.deskWide });
  show({ picture: desk, view: cup });
  expect(boxOf(part("place-camera")).width).toBeCloseTo(780);
  show({ picture: stall, view: views.stall });
  expect(shots()).toHaveLength(1);
  expect(boxOf(part("place-camera")).left).toBeLessThanOrEqual(0);
});

test("the gecko on the wall keeps its place when its mood changes", async () => {
  const show = await openPlace({ picture: { gecko: "asks" }, view: views.wall });
  const wall = part("place-camera");
  show({ picture: { gecko: "sure" }, view: views.wall });
  expect(part("place-camera")).toBe(wall);
  expect(shots()).toHaveLength(1);
});

test("what the story puts on the wall is there without a walk, and stays on the wall that leaves", async () => {
  await allowMotion();
  const bare = { picture: { gecko: "asks" }, view: views.wall } as const;
  const show = await openPlace(bare);
  const wall = part("place-shot");
  expect(wall.querySelectorAll("use")).toHaveLength(1);
  await holdAnimations();
  show({ ...bare, picture: { gecko: "asks", things: ["suitcase"] } });
  expect(shots()).toEqual([wall]);
  expect(wall.querySelectorAll("use")).toHaveLength(2);

  show({ picture: stall, view: views.stall });
  const [before] = shots();
  expect(shots()).toHaveLength(2);
  expect(before?.querySelectorAll("use")).toHaveLength(2);
});

test("the bus leaves and the evening comes without a walk, and each place keeps its own", async () => {
  await allowMotion();
  const view = { zoom: 1.1, x: 0.45, y: 0.55, height: 340 };
  const show = await openPlace({
    picture: { street: "trips/bus-station", things: ["bus", "helmet", "box"] },
    view,
  });
  const station = part("place-shot");
  const busOrWall = [0.7, 0.42] as const;
  expect(station.querySelectorAll("use")).toHaveLength(4);
  expect(await paintedAt(part("place"), ...busOrWall)).toEqual(channelsOf("#fdf0d8"));
  await holdAnimations();

  show({
    picture: { street: "trips/bus-station", things: ["helmet", "box"], isEvening: true },
    view,
  });
  expect(shots()).toEqual([station]);
  expect(station.querySelectorAll("use")).toHaveLength(3);
  expect(await paintedAt(part("place"), ...busOrWall)).toEqual(channelsOf("#173e55"));

  show({ picture: stall, view: views.stall });
  expect(shots().map((shot) => shot.querySelectorAll("use").length)).toEqual([3, 1]);
});

test("a picture tells a screen reader something only where the story needs it", async () => {
  const show = await openPlace({ picture: stall, view: views.stall });
  await expect.element(page.getByRole("img")).not.toBeInTheDocument();
  show({ picture: stall, view: views.stall, tells: "A wok on the fire" });
  await expect.element(page.getByRole("img", { name: "A wok on the fire" })).toBeVisible();
});

test("the bar leaves the talk, opens the sheet and tells how far it is", async () => {
  await page.viewport(390, 844);
  const events: TalkBarEvent[] = [];
  const bar = (isSoundOff: boolean) => (
    <TalkBar
      progress={{ step: 3, of: 12 }}
      isSoundOff={isSoundOff}
      onEvent={(event) => events.push(event)}
    />
  );
  const show = mountTalk(talkWorld(), () => bar(false));

  await page.getByRole("button", { name: "Leave the talk" }).click();
  await page.getByRole("button", { name: "Sound", exact: true }).click();
  expect(events).toEqual([{ type: "leave" }, { type: "sound" }]);
  await expect
    .element(page.getByRole("progressbar", { name: "How far the talk is" }))
    .toHaveAttribute("aria-valuetext", "Step 3 of 12");

  show(() => bar(true));
  await expect.element(page.getByRole("button", { name: "Sound off" })).toBeVisible();
});

const turn = {
  form: "turn",
  line: talkLine("like-it-a-lot").spoken,
  speaking: "aloud",
  wasTooShort: false,
  onEvent: ignore,
} as const;

test("two screens of the same form have every button in the same place", async () => {
  await page.viewport(390, 844);
  const show = mountTalk(talkWorld(), () => (
    <FootBelow words={1} foot={{ ...turn, help: "help" }} />
  ));

  const first = middlesOfButtons();
  expect(first).toHaveLength(3);
  show(() => <FootBelow words={30} foot={{ ...turn, help: "slower" }} />);
  expect(middlesOfButtons()).toEqual(first);
  show(() => <FootBelow words={3} foot={{ ...turn, help: "help", speaking: "quietly" }} />);
  expect(middlesOfButtons().slice(0, 2)).toEqual(first.slice(0, 2));
  show(() => <FootBelow words={3} foot={{ ...turn, speaking: "never" }} />);
  expect(middlesOfButtons()).toEqual(first.slice(1, 2));
});

interface FootBelowProps {
  words: number;
  foot: TalkFootProps;
}

function FootBelow({ words, foot }: FootBelowProps) {
  return (
    <TalkScreen>
      <Place picture={desk} view={views.desk} />
      <TalkGround>
        {Array.from({ length: words }, (_, at) => (
          <p key={at}>What she says.</p>
        ))}
      </TalkGround>
      <TalkFoot {...foot} />
    </TalkScreen>
  );
}

test("who can't or never wants to speak gets Done instead, and the way back only for now", async () => {
  await page.viewport(390, 844);
  const events: unknown[] = [];
  const onEvent = (event: TurnFootEvent) => events.push(event);
  const foot = (speaking: "aloud" | "quietly" | "never") => (
    <TalkFoot {...turn} speaking={speaking} onEvent={onEvent} />
  );
  const show = mountTalk(talkWorld(), () => foot("aloud"));
  await page.getByRole("button", { name: "I can't talk here" }).click();
  show(() => foot("quietly"));
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "I can talk now" }).click();
  show(() => foot("never"));
  await page.getByRole("button", { name: "Done" }).click();

  expect(page.getByRole("button").elements()).toHaveLength(1);
  expect(events).toEqual([
    { type: "canTalk", canTalk: false },
    { type: "done" },
    { type: "canTalk", canTalk: true },
    { type: "done" },
  ]);
});

test("who switches off speaking in the middle of a turn gets Help and the way back, and the turn has ended", async () => {
  await page.viewport(390, 844);
  const events: TurnFootEvent[] = [];
  const onEvent = (event: TurnFootEvent) => events.push(event);
  const foot = (speaking: "aloud" | "quietly") => (
    <TalkFoot {...turn} help="help" speaking={speaking} onEvent={onEvent} />
  );
  const show = mountTalk(talkWorld(), () => foot("aloud"));
  await page.getByRole("button", { name: "Speak" }).click();
  await expect.element(page.getByRole("button", { name: "Done" })).toBeVisible();

  show(() => foot("quietly"));
  await expect.element(page.getByRole("button", { name: "I can talk now" })).toBeVisible();
  await expect.element(page.getByRole("button", { name: "Help" })).toBeVisible();
  expect(events).toEqual([{ type: "began" }, { type: "readyAgain" }]);
});

test("when a turn is over its buttons stay where they are, and none of them answers", async () => {
  await page.viewport(390, 844);
  const events: TurnFootEvent[] = [];
  const onEvent = (event: TurnFootEvent) => events.push(event);
  const foot = (isOver: boolean) => (
    <TalkFoot {...turn} help="help" isOver={isOver} onEvent={onEvent} />
  );
  const show = mountTalk(talkWorld(), () => foot(false));
  const before = allButtons().map(boxOf);

  show(() => foot(true));
  expect(allButtons().map(boxOf)).toEqual(before);
  await userEvent.tab();
  expect(allButtons()).not.toContain(document.activeElement);
  for (const { left, top } of before) {
    expect(document.elementFromPoint(left + 20, top + 50)?.closest("button") ?? null).toBeNull();
  }

  show(() => foot(false));
  await page.getByRole("button", { name: "Help" }).click();
  expect(events).toEqual([{ type: "help" }]);
});

test("one wide button goes on, and two answers stand side by side and are equal", async () => {
  await page.viewport(390, 844);
  const events: unknown[] = [];
  const onEvent = (event: unknown) => events.push(event);
  const show = mountTalk(talkWorld(), () => (
    <TalkFoot form="step" go="Tell her after all" other="Shrimp is fine" onEvent={onEvent} />
  ));
  await page.getByRole("button", { name: "Tell her after all" }).click();
  await page.getByRole("button", { name: "Shrimp is fine" }).click();

  show(() => (
    <TalkFoot form="choice" answers={["Look outside", "Go on working"]} onEvent={onEvent} />
  ));
  const [left, right] = page.getByRole("button").elements();
  if (left === undefined || right === undefined) throw new Error("no two answers");
  expect(boxOf(left).top).toBe(boxOf(right).top);
  expect(boxOf(left).width).toBeCloseTo(boxOf(right).width);
  expect(getComputedStyle(left).backgroundColor).toBe(getComputedStyle(right).backgroundColor);
  await page.getByRole("button", { name: "Go on working" }).click();

  expect(events).toEqual([{ type: "go" }, { type: "other" }, { type: "chose", which: 1 }]);
});

function part(slot: string): Element {
  const element = document.querySelector(`[data-slot="${slot}"]`);
  if (element === null) throw new Error(`no ${slot}`);
  return element;
}

function shots(): readonly Element[] {
  return [...document.querySelectorAll('[data-slot="place-shot"]')];
}

function allButtons(): readonly Element[] {
  return [...document.querySelectorAll("button")];
}

function middlesOfButtons(): readonly string[] {
  return page
    .getByRole("button")
    .elements()
    .map((button) => {
      const { left, top, width } = boxOf(button);
      return [left + width / 2, top].map(Math.round).join(" ");
    });
}

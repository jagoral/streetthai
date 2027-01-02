import { afterMove, momentNow, startEvening, type Moment } from "@streetthai/talk";
import { street } from "@streetthai/talk/street";
import { expect, test } from "vitest";
import { geckoTurn, shotOf, type Shot } from "../src/features/talk-page/camera.ts";
import {
  pictureOf,
  sceneAt,
  shownSpeaker,
  wall,
  type StoryNow,
} from "../src/features/talk-page/scenes.ts";
import { talkWorld } from "../src/features/talk-page/talk-world.ts";
import { movesIn, TalkPhone } from "./talk-phone.ts";

interface Walked {
  readonly moment: Moment;
  readonly shot: Shot;
}

async function walk(evening: number): Promise<readonly Walked[]> {
  const phone = new TalkPhone();
  const talk = phone.open();
  for (let done = 1; done < evening; done += 1) talk.talksDone.finishEvening(done);
  for (const line of ["hello", "hows-it-going", "not-yet-hungry", "and-you"]) {
    talk.lineMemory.record(line, "passed", "2026-12-20");
  }
  const learner = phone.learner(talk);
  const world = talkWorld(await phone.textsOf(talk), learner, undefined);
  let record = startEvening({
    record: talk.store.read(),
    world,
    minutes: 3,
    random: () => 0.5,
  });
  const walked: Walked[] = [];
  for (;;) {
    const moment = momentNow(record);
    if (moment === undefined) return walked;
    const last = walked.at(-1)?.shot;
    const story = { evening, isRunning: true };
    walked.push({ moment, shot: shotOf(moment, story, last, moment.kind === "line") });
    const [move] = movesIn(moment);
    if (move === undefined) return walked;
    record = afterMove(record, move, phone.day);
  }
}

test("the picture is of the place where the talk is, and the camera moves with each new screen", async () => {
  for (const { evening } of street.evenings.slice(1)) {
    const walked = await walk(evening);
    expect(walked.at(-1)?.moment.kind).toBe("done");
    for (const [index, { moment, shot }] of walked.entries()) {
      const before = walked[index - 1];
      if (moment.kind === "line" || before === undefined) continue;
      if (before.shot.place !== shot.place || Object.keys(shot.direction).length > 0) continue;
      const { zoom, x } = before.shot.view;
      expect([shot.view.zoom, shot.view.x]).not.toEqual([zoom, x]);
    }
  }
});

test("a line that brings a thing is seen from where the thing has room", async () => {
  const story = { evening: 16, isRunning: true };
  const cookSays = (await walk(13)).find(({ moment }) =>
    moment.told.some((one) => one.is === "voice" && one.who.id === "cook"),
  )?.moment;
  const told = cookSays?.told.map((one) =>
    one.is === "voice" ? { ...one, clip: { ...one.clip, line: "too-spicy#2" } } : one,
  );
  const brings = cookSays && told && { ...cookSays, place: "dinner" as const, told };
  const shot = brings && shotOf(brings, story, undefined, false);
  expect(shot?.view).toBe(sceneAt("dinner", "cook", story).withThing);
});

test("a line that sounds after a turn leaves the camera where it was", async () => {
  for (const [index, { moment, shot }] of (await walk(4)).entries()) {
    if (moment.kind !== "line") continue;
    const before = (await walk(4))[index - 1];
    expect(shot.view).toEqual(before?.shot.view);
    expect(shot.at).toBe(moment.at);
  }
});

const doorOfGolf = (story: StoryNow) => pictureOf(sceneAt("door", "golf", story), {}, story);

test("nothing tells Golf's secret before Evening 5", () => {
  const before = { evening: 4, isRunning: true };
  const golf = { id: "golf", name: "Golf", pronoun: "him" } as const;
  expect(doorOfGolf(before)).not.toHaveProperty("street");
  expect(shownSpeaker(golf, before).picture).toBe("profiles/golf-door");
  expect(doorOfGolf({ evening: 5, isRunning: false })).not.toHaveProperty("street");
  const now = { evening: 5, isRunning: true };
  expect(doorOfGolf(now)).toMatchObject({ street: "home/door" });
  expect(shownSpeaker(golf, now).picture).toBe("profiles/golf");
});

test("rule 28: the envelope hangs on the wall from the end of Evening 14 until Evening 17 is over", async () => {
  const hangs = (evening: number, isRunning: boolean) =>
    hasThing(pictureOf(wall, {}, { evening, isRunning }), "envelope");
  expect([14, 15, 17, 18].map((evening) => hangs(evening, true))).toEqual([
    false,
    true,
    true,
    false,
  ]);
  expect([14, 15, 17, 18].map((evening) => hangs(evening, false))).toEqual([
    false,
    true,
    true,
    false,
  ]);
  const walked = await walk(14);
  const first = walked.findIndex(({ shot }) => hasThing(shot.picture, "envelope"));
  expect(walked[first]?.moment.kind).toBe("choice");
  expect(hasThing(walked.at(-1)?.shot.picture, "envelope")).toBe(true);
});

test("the gecko moves beside nothing that the story has put there, and never beside illness or danger", async () => {
  const serious =
    /\b(hurts?|ill|sick|pain|doctor|hospital|medicine|allerg\w*|police|emergency|died|dead|pray\w*|king)\b/i;
  const moving: string[] = [];
  const knocks: string[] = [];
  for (const { evening } of street.evenings) {
    for (const { moment, shot } of await walk(evening)) {
      const turn = geckoTurn(moment, shot);
      if (shot.picture.gecko === undefined || turn === "waits") continue;
      const words = JSON.stringify(moment.told);
      expect(words).not.toMatch(serious);
      if (turn === "knocked") {
        knocks.push(`${evening} ${shot.picture.things?.join(" ")}`);
        continue;
      }
      expect(shot.picture.things?.filter((thing) => thing !== "envelope")).toEqual([]);
      moving.push(moment.kind);
    }
  }
  expect(knocks).toEqual(["4 three-bags"]);
  expect(moving.length).toBeGreaterThan(10);
  expect(moving).not.toContain("line");
});

test("the picture has what the story put there, and only where it is", async () => {
  const last = (await walk(11)).at(-2)?.shot;
  expect(hasThing(last?.picture, "suitcase")).toBe(true);
  const late = (await walk(9)).find(({ moment }) => moment.place === "traffic")?.shot;
  expect(late?.picture).toMatchObject({ things: ["food-box"], isEvening: true });
  const story = { evening: 9, isRunning: true };
  const atStall = pictureOf(sceneAt("stall", "cook", story), { things: ["food-box"] }, story);
  expect(atStall).toMatchObject({ things: [] });
});

function hasThing(picture: Shot["picture"] | undefined, thing: string): boolean {
  return (picture?.things ?? []).some((one) => one === thing);
}

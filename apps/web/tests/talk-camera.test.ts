import { afterMove, momentNow, startEvening, type Moment } from "@streetthai/talk";
import { expect, test } from "vitest";
import { shotOf, type Shot } from "../src/features/talk-page/camera.ts";
import { sceneAt, shownSpeaker, wallScene } from "../src/features/talk-page/scenes.ts";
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
  for (const evening of [2, 4, 5, 8]) {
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

test("a line that sounds after a turn leaves the camera where it was", async () => {
  for (const [index, { moment, shot }] of (await walk(4)).entries()) {
    if (moment.kind !== "line") continue;
    const before = (await walk(4))[index - 1];
    expect(shot.view).toEqual(before?.shot.view);
    expect(shot.at).toBe(moment.at);
  }
});

test("nothing tells Golf's secret before Evening 5", () => {
  const before = { evening: 4, isRunning: true };
  const golf = { id: "golf", name: "Golf", pronoun: "him" } as const;
  expect(sceneAt("door", "golf", before).picture).not.toHaveProperty("street");
  expect(shownSpeaker(golf, before).picture).toBe("profiles/golf-door");
  expect(sceneAt("door", "golf", { evening: 5, isRunning: false }).picture).not.toHaveProperty(
    "street",
  );
  const now = { evening: 5, isRunning: true };
  expect(sceneAt("door", "golf", now).picture).toEqual({ street: "home/door" });
  expect(shownSpeaker(golf, now).picture).toBe("profiles/golf");
});

test("rule 28: the envelope hangs on the wall from the end of Evening 14 until Evening 17 is over", () => {
  const hangs = (evening: number, isRunning: boolean) =>
    JSON.stringify(wallScene({ evening, isRunning }).picture).includes("envelope");
  expect([13, 14, 17, 18].map((evening) => hangs(evening, true))).toEqual([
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
});

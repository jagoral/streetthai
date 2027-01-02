import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { SpeakerCard } from "../src/features/daily-talk/speaker-card.tsx";
import type { LineEnd } from "../src/features/daily-talk/use-line-voice.ts";
import { OpenTalk } from "./talk-page-harness.tsx";
import {
  momentOf,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
} from "./talk-harness.tsx";

useTalkPage();

const { spoken, meaning } = talkLine("im-good#2");
const play = page.getByRole("button", { name: "Play", pressed: true });

test("time that passes in the moment in which the page first shows a voice counts as its silence", async () => {
  const world = talkWorld();
  const ends: LineEnd[] = [];
  const isShown = momentOf(() => play.query() !== null);
  mountTalk(world, (voice) => (
    <SpeakerCard
      speaker={{ picture: "profiles/landlady", name: "Your landlady" }}
      line={spoken}
      meaning={meaning}
      voice={voice}
      isInEnglish={false}
      isFirstOfVisit={false}
      isHushed={false}
      pointsTo={0.5}
      onHeard={(end) => ends.push(end)}
    />
  ));
  await isShown;
  expect(world.clock.running).toBe(false);

  pass(world, 2900);
  expect(ends).toEqual([]);
  pass(world, 200);
  expect(ends).toEqual([{ hasFailed: true }]);
});

test("time cannot pass while nothing counts it", () => {
  const world = talkWorld();
  mountTalk(world, () => <p>Nobody speaks</p>);
  expect(() => pass(world, 1000)).toThrow("nothing counts");
  expect(() => soundTo(world, spoken, 0.3)).toThrow("nothing counts");
  expect(world.clock.now()).toBe(talkWorld().clock.now());
});

test("on the whole page, too, time cannot pass while nothing counts it", async () => {
  const talk = new OpenTalk({ evening: 4 });
  await talk.until(() => talk.button(/minute$/) !== undefined);
  expect(() => talk.pass(1000)).toThrow("nothing counts");
});

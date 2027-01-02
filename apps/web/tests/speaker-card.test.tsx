import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { slowerRate } from "../src/components/slower-toggle.tsx";
import {
  SpeakerCard,
  type Speaker,
  type SpeakerCardProps,
} from "../src/features/daily-talk/speaker-card.tsx";
import type { LineEnd } from "../src/features/daily-talk/use-line-voice.ts";
import {
  expectStarted,
  finishClip,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";

useTalkPage();

const landlady: Speaker = { picture: "profiles/landlady", name: "Your landlady" };
const question = talkLine("im-good#2");
const again = talkLine("say-that-again");
const play = page.getByRole("button", { name: "Play" });
const slower = page.getByRole("button", { name: "Slower, please" });
const inEnglish = page.getByRole("button", { name: "In English" });
const english = page.getByText(question.meaning);
const noSound = page.getByText("No sound right now. Read it.");

function openCard(changes: Partial<SpeakerCardProps> = {}, world: TalkWorld = talkWorld()) {
  const ends: LineEnd[] = [];
  const card = (voice: SpeakerCardProps["voice"], more: Partial<SpeakerCardProps> = {}) => (
    <SpeakerCard
      speaker={landlady}
      line={question.spoken}
      meaning={question.meaning}
      voice={voice}
      isInEnglish={false}
      isFirstOfVisit={false}
      isHushed={false}
      pointsTo={0.5}
      onHeard={(end) => ends.push(end)}
      {...changes}
      {...more}
    />
  );
  const show = mountTalk(world, (voice) => card(voice));
  const change = (more: Partial<SpeakerCardProps>) => show((voice) => card(voice, more));
  return { world, ends, change };
}

test("rule 27: AI voice stands on the first card of a visit, and on no other", async () => {
  const world = talkWorld();
  const common = { speaker: landlady, isInEnglish: true, isHushed: false, pointsTo: 0.5 };
  mountTalk(world, (voice) => (
    <>
      <SpeakerCard
        {...common}
        line={question.spoken}
        meaning={question.meaning}
        voice={voice}
        isFirstOfVisit
      />
      <SpeakerCard
        {...common}
        line={again.spoken}
        meaning={again.meaning}
        voice={voice}
        isFirstOfVisit={false}
        isSilentAtFirst
      />
    </>
  ));

  await expect.element(page.getByText("AI voice")).toBeVisible();
  const cards = page.getByRole("region", { name: "Your landlady" }).elements();
  expect(cards.map(({ textContent }) => textContent.includes("AI voice"))).toEqual([true, false]);
});

test("a person is heard once by itself, and again with Play, which also stops them", async () => {
  const { world, ends } = openCard();
  await expectStarted(world, 1);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  expect(ends).toEqual([]);
  await finishClip(world);
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await expectEnds(ends, [{ hasFailed: false }]);

  await play.click();
  await expectStarted(world, 2);
  soundTo(world, question.spoken, 0.4);
  await play.click();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(world.audio.clipTime()).toBeUndefined();
  await expectEnds(ends, [{ hasFailed: false }, { hasFailed: false }]);
});

test("the English of a line that is not new waits behind its button, and takes the focus", async () => {
  openCard();
  await expect.element(english).not.toBeInTheDocument();
  await inEnglish.click();
  await expect.element(english).toHaveFocus();
  await expect.element(inEnglish).not.toBeInTheDocument();
});

test("Slower, please is said by the Learner where a line is given, and the answer comes slower", async () => {
  const { world, change } = openCard({ slowerPlease: again.spoken });
  await expectStarted(world, 1);
  await finishClip(world);

  await slower.click();
  await expectStarted(world, 2);
  expect([world.audio.started.at(-1), world.audio.speed]).toEqual([again.spoken.clip?.url, 1]);
  await finishClip(world);
  await expectStarted(world, 3);
  expect([world.audio.started.at(-1), world.audio.speed]).toEqual([
    question.spoken.clip?.url,
    slowerRate,
  ]);

  change({ slowerPlease: undefined });
  await slower.click();
  await expectStarted(world, 4);
  expect(world.audio.started.at(-1)).toBe(question.spoken.clip?.url);
});

test("the voice stops as soon as the Learner speaks, and does not come back by itself", async () => {
  const { world, ends, change } = openCard();
  await expectStarted(world, 1);
  soundTo(world, question.spoken, 0.3);

  change({ isHushed: true });
  expect(world.audio.clipTime()).toBeUndefined();
  change({ isHushed: false });
  await expectEnds(ends, [{ hasFailed: false }]);
  expect(world.audio.started).toHaveLength(1);
});

test("a clip that does not load opens the English, and Play tries again", async () => {
  const { world, ends } = openCard();
  await expectStarted(world, 1);
  world.audio.fail(new ClipPlaybackError("no signal"));

  await expect.element(noSound).toBeVisible();
  await expect.element(english).toBeVisible();
  await expect.element(slower).not.toBeInTheDocument();
  await expectEnds(ends, [{ hasFailed: true }]);

  await play.click();
  await expectStarted(world, 2);
  await finishClip(world);
  await expect.element(noSound).not.toBeInTheDocument();
  await expectEnds(ends, [{ hasFailed: true }, { hasFailed: false }]);
});

test("a clip that stops in the middle counts as missing after three seconds", async () => {
  const { world, ends } = openCard();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  soundTo(world, question.spoken, 0.4);
  pass(world, 2900);
  expect(ends).toEqual([]);
  pass(world, 200);

  await expectEnds(ends, [{ hasFailed: true }]);
  await expect.element(noSound).toBeVisible();
  expect(world.audio.clipTime()).toBeUndefined();
});

test("a voice that somebody stops has not failed, also after one that did", async () => {
  const { world, ends } = openCard();
  await expectStarted(world, 1);
  world.audio.fail(new ClipPlaybackError("no signal"));
  await expect.element(noSound).toBeVisible();

  await play.click();
  await expectStarted(world, 2);
  await play.click();
  await expectEnds(ends, [{ hasFailed: true }, { hasFailed: false }]);
  await expect.element(noSound).toBeVisible();
});

test("a recording of a person is not called an AI voice", async () => {
  const { clip } = question.spoken;
  if (clip === undefined) throw new Error("nobody recorded it");
  openCard({
    isFirstOfVisit: true,
    line: { ...question.spoken, clip: { ...clip, source: "studio" } },
  });
  await expect.element(page.getByText("Your landlady")).toBeVisible();
  await expect.element(page.getByText("AI voice")).not.toBeInTheDocument();
});

test("a clip that never begins counts as missing after three seconds", async () => {
  const { world, ends } = openCard();
  await expectStarted(world, 1);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");

  pass(world, 2900);
  expect(ends).toEqual([]);
  pass(world, 200);

  await expect.element(noSound).toBeVisible();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  await expectEnds(ends, [{ hasFailed: true }]);
});

test("a tap on Slower, please that stays without a sound keeps the button and the focus", async () => {
  const { world } = openCard();
  await expectStarted(world, 1);
  await finishClip(world);
  await slower.click();
  await expectStarted(world, 2);
  world.audio.fail(new ClipPlaybackError("no signal"));

  await expect.element(noSound).toBeVisible();
  await expect.element(slower).toHaveFocus();
});

test("with the sound off nobody is heard, and what they say stands in writing at once", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  const { ends } = openCard({}, world);

  await expect.element(page.getByText("Your landlady")).toBeVisible();
  expect(soundsWritten()).toBe(question.spoken.syllables.length);
  await expect.element(play).not.toBeInTheDocument();
  await expect.element(slower).not.toBeInTheDocument();
  await expect.element(inEnglish).toBeVisible();
  expect(world.audio.started).toEqual([]);
  await expectEnds(ends, [{ hasFailed: false }]);
});

test("the switches reach a card that is open: written words, and every voice slower", async () => {
  const { world } = openCard();
  await expectStarted(world, 1);
  expect(soundsWritten()).toBe(0);
  expect(world.audio.speed).toBe(1);

  world.switches.writeVoices.set(true);
  world.switches.slowVoices.set(true);
  await expect.poll(soundsWritten, { interval: 4 }).toBe(question.spoken.syllables.length);
  await expect.poll(() => world.audio.speed, { interval: 4 }).toBe(slowerRate);
  expect(world.audio.started).toHaveLength(1);
});

test("when something else sounds the card is over, and it does not go on with its next line", async () => {
  const { world, ends } = openCard({ slowerPlease: again.spoken });
  await expectStarted(world, 1);
  await finishClip(world);
  await expectEnds(ends, [{ hasFailed: false }]);
  await slower.click();
  await expectStarted(world, 2);

  world.audio.playPart("a-word.mp3", { from: 0, to: 1 });

  await expectEnds(ends, [{ hasFailed: false }, { hasFailed: false }]);
  await expect.element(play).toBeVisible();
  expect(world.audio.started).toHaveLength(2);
});

test("with the keyboard alone one reaches Play, the English and Slower, in this order", async () => {
  openCard();
  const names: (string | null | undefined)[] = [];
  for (const _ of ["Play", "In English", "Slower, please"]) {
    await userEvent.tab();
    const { activeElement } = document;
    names.push(activeElement?.getAttribute("aria-label") ?? activeElement?.textContent);
  }
  expect(names).toEqual(["Play", "In English", "Slower, please"]);
});

test("the wave fills while the voice speaks, and is never empty or full for good", async () => {
  const { world } = openCard();
  await expectStarted(world, 1);
  await expect.poll(waveFilled, { interval: 4 }).toBe("inset(-1px 100% -1px 0px)");

  const half = (question.spoken.clip?.timing?.length ?? 0) / 2;
  soundTo(world, question.spoken, half);
  expect(Number.parseFloat(waveFilled()?.split(" ")[1] ?? "")).toBeCloseTo(50, -1);
  await finishClip(world);
  await expect.poll(waveFilled, { interval: 4 }).toBe("");
});

async function expectEnds(ends: readonly LineEnd[], all: readonly LineEnd[]): Promise<void> {
  await expect.poll(() => ends, { interval: 4 }).toEqual(all);
}

function waveFilled(): string | undefined {
  return document.querySelector<SVGPathElement>('[data-slot="wave-filled"]')?.style.clipPath;
}

function soundsWritten(): number {
  return document.querySelectorAll('[data-slot="speaker-card"] [data-slot="talk-syllable"]').length;
}

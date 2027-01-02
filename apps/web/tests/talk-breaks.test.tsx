import type { ReactNode } from "react";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { NewLine } from "../src/features/daily-talk/new-line.tsx";
import { Place } from "../src/features/daily-talk/place.tsx";
import { SpeakerCard, type Speaker } from "../src/features/daily-talk/speaker-card.tsx";
import { TalkBar } from "../src/features/daily-talk/talk-bar.tsx";
import { TalkFoot } from "../src/features/daily-talk/talk-foot.tsx";
import { TalkGround, TalkScreen } from "../src/features/daily-talk/talk-screen.tsx";
import type { TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectReadable,
  expectTargets,
  expectTextInside,
  expectWordsWhole,
  ringContrast,
} from "./screen-checks.ts";
import { mountTalk, talkLine, talkWorld, useTalkPage, views } from "./talk-harness.tsx";
import { AnswerPage, HelloPage, ignore, LikePage, NewLinePage, PlatePage } from "./talk-pages.tsx";
import { forceText } from "./zoom-text.ts";

useTalkPage();

const longName: Speaker = {
  picture: "profiles/driver",
  name: "Somsak Rattanakosin-Wongsawat",
  role: "your driver on the way home",
};
const longLines = [talkLine("came-for-the-food#2"), talkLine("aircon-technician#2")];

function LongPage({ voice, line: { spoken, meaning } }: LongPageProps) {
  return (
    <TalkScreen ground="ride">
      <Place picture={{ street: "stall/stall" }} view={views.stall}>
        <TalkBar progress={{ step: 11, of: 12 }} isSoundOff onEvent={ignore} />
      </Place>
      <TalkGround
        card={
          <SpeakerCard
            speaker={longName}
            line={spoken}
            meaning={meaning}
            voice={{ ...voice, isWritten: true }}
            isInEnglish
            isFirstOfVisit={false}
            isHushed={false}
            pointsTo={1}
          />
        }
      >
        <NewLine
          line={spoken}
          meaning={meaning}
          over="He asks what you do all day. Listen first, then tell him:"
          voice={voice}
          comes="stands"
          isHushed
          canChange
        />
      </TalkGround>
      <TalkFoot
        form="turn"
        line={spoken}
        speaking="quietly"
        help="slower"
        wasTooShort={false}
        onEvent={ignore}
      />
    </TalkScreen>
  );
}

interface LongPageProps {
  voice: TalkVoice;
  line: (typeof longLines)[number];
}

const screens: Readonly<Record<string, (voice: TalkVoice) => ReactNode>> = {
  "a wrong belief": (voice) => <AnswerPage voice={voice} />,
  "a turn that was too short": (voice) => <AnswerPage voice={voice} phase="tooShort" />,
  "the page with tones": (voice) => <LikePage voice={voice} />,
  "a word that was missed": (voice) => <AnswerPage voice={voice} missed={1} />,
  "a new line": (voice) => <NewLinePage voice={voice} canChange />,
  "a plate that is nearly right": (voice) => <PlatePage voice={voice} state="asks" />,
  "two words that differ": (voice) => <PlatePage voice={voice} state="nodded" />,
  "the first word": (voice) => <HelloPage voice={voice} />,
  ...Object.fromEntries(
    longLines.map((line) => [
      `a long name with: ${line.meaning}`,
      (voice: TalkVoice) => <LongPage voice={voice} line={line} />,
    ]),
  ),
};

const grounds = ["desk", "stairs", "stall", "ride", "door"] as const;

const sizes = [
  [320, 568, 1],
  [360, 640, 1],
  [360, 640, 2],
  [390, 844, 2],
] as const;

test.each(
  sizes.flatMap((size) => Object.keys(screens).map((screen) => [screen, ...size] as const)),
)("%s on %i x %i with text %i times as large", async (screen, width, height, text) => {
  await page.viewport(width, height);
  forceText(text);
  const world = talkWorld();
  const part = screens[screen];
  if (part === undefined) throw new Error("no such screen");
  mountTalk(world, part);
  const isSounding = world.audio.started.length > 0;
  if (isSounding) world.audio.fail(new ClipPlaybackError("no signal"));
  const noSound = page.getByText("No sound right now. Read it.");
  await expect.poll(() => noSound.elements().length > 0, { interval: 4 }).toBe(isSounding);
  await expect.poll(laidOut, { interval: 4 }).toBe(true);

  const [middle, foot, bar] = ["talk-middle", "talk-foot", "talk-bar"].map(slot);
  if (middle === undefined || foot === undefined || bar === undefined) throw new Error("no page");
  for (const area of [middle, foot, bar]) {
    expectTextInside(area);
    expectTargets(area);
  }
  expectNoHorizontalOverflow(foot);
  expectWordsWhole(middle);
  expect(middle.scrollWidth).toBe(middle.clientWidth);
  const [sentence] = middle.querySelectorAll("h1");
  expect(boxOf(sentence ?? middle).width).toBeGreaterThan(width / 2);
  expect(Math.round(boxOf(foot).bottom)).toBe(height);
  expect(boxOf(middle).height).toBeGreaterThan(height * 0.3);
});

test.each(["light", "dark"].flatMap((theme) => grounds.map((ground) => [theme, ground] as const)))(
  "in the %s theme every word is readable on the ground of the %s, and every answer has an edge",
  async (theme, ground) => {
    await page.viewport(390, 844);
    document.documentElement.classList.toggle("dark", theme === "dark");
    const world = talkWorld();
    mountTalk(world, (voice) => (
      <TalkScreen ground={ground}>
        <TalkGround
          card={
            <SpeakerCard
              speaker={longName}
              line={talkLine("im-good#2").spoken}
              meaning="Have you eaten yet?"
              voice={{ ...voice, isWritten: true }}
              isInEnglish={false}
              isFirstOfVisit={false}
              isHushed
              pointsTo={0}
            />
          }
        >
          <NewLine
            line={talkLine("brought-you-something").spoken}
            meaning="I've brought you something."
            over="Tell her:"
            voice={voice}
            comes="stands"
            isHushed
            canChange
          />
        </TalkGround>
      </TalkScreen>
    ));
    const answer = page.getByRole("button", { name: "Change" }).element();
    expect(ringContrast(answer)).toBeGreaterThanOrEqual(3);
    expectReadable(slot("talk-middle"), '[data-slot="tone-syllable-text"]');
  },
);

function laidOut(): boolean {
  return [...document.querySelectorAll('[data-slot="talk-words"]')].every(
    (words) => words.scrollWidth <= words.clientWidth,
  );
}

function slot(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-slot="${name}"]`);
  if (element === null) throw new Error(`no ${name}`);
  return element;
}

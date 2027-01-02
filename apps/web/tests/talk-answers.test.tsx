import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { MangoTable } from "../src/features/acts/mango-table.tsx";
import { useActAfterVoice } from "../src/features/acts/use-act-after-voice.ts";
import { useTable } from "../src/features/acts/use-acting.ts";
import { Place } from "../src/features/daily-talk/place.tsx";
import { SpeakerCard } from "../src/features/daily-talk/speaker-card.tsx";
import { TalkScreen } from "../src/features/daily-talk/talk-screen.tsx";
import type { TalkVoice } from "../src/features/daily-talk/talk-voice.ts";
import { boxOf } from "./screen-checks.ts";
import { OpenTalk, type TalkPageSetup } from "./talk-page-harness.tsx";
import { catalog, TalkPhone } from "./talk-phone.ts";
import { wordsOfScreen } from "./talk-walker.ts";
import { holdAnimations } from "./stepped-motion.ts";
import {
  allowMotion,
  expectStarted,
  finishClip,
  momentOf,
  mountTalk,
  pass,
  soundTo,
  talkLine,
  talkWorld,
  useTalkPage,
  type TalkWorld,
} from "./talk-harness.tsx";

useTalkPage();

const asked = talkLine("im-good#2");
const play = page.getByRole("button", { name: "Play" });
const slower = page.getByRole("button", { name: "Slower, please" });

interface AskingProps {
  voice: TalkVoice;
  isHushed?: boolean;
}

function Asking({ voice, isHushed = false }: AskingProps) {
  const { pose, tell } = useTable();
  const answering = {
    act: () => tell({ type: "answer", act: "not" }),
    rest: () => tell({ type: "rest" }),
  };
  const after = useActAfterVoice({ answering, voice, isHushed });
  return (
    <TalkScreen ground="stairs">
      <Place
        picture={{ gecko: "asks" }}
        view={{ zoom: 1, x: 0.44, y: 0.64, height: 340 }}
        inside={<MangoTable pose={pose} motion={voice.clock} />}
      />
      <SpeakerCard
        speaker={{ name: "Your landlady" }}
        line={asked.spoken}
        meaning={asked.meaning}
        voice={after.voice}
        isInEnglish={false}
        isFirstOfVisit={false}
        isHushed={isHushed}
        pointsTo={0.8}
        onHeard={after.onOver}
      />
    </TalkScreen>
  );
}

async function openAsking(world: TalkWorld = talkWorld()) {
  await page.viewport(390, 844);
  const show = mountTalk(world, (voice) => <Asking voice={voice} />);
  return { world, speak: () => show((voice) => <Asking voice={voice} isHushed />) };
}

async function openMoving() {
  await allowMotion();
  await holdAnimations();
  return openAsking();
}

test("nobody moves while somebody speaks, and a moment later the cat sends the mango back, once", async () => {
  const { world } = await openMoving();
  await expectStarted(world, 1);
  soundTo(world, asked.spoken, 1);
  expect(table()).toEqual(stillThere);
  await finishClip(world);
  pass(world, 200);
  expect(table()).toEqual(stillThere);
  pass(world, 60);
  expect(table()).toEqual(sendsItBack);

  await play.click();
  await expectStarted(world, 2);
  await expect.poll(table, { interval: 4 }).toEqual(sentBack);
  await finishClip(world);
  pass(world, 1000);
  expect(table()).toEqual(sentBack);
});

test("whoever asks for it slower before the cat moves hears all of it first", async () => {
  const { world } = await openMoving();
  await expectStarted(world, 1);
  await finishClip(world);
  pass(world, 100);
  await slower.click();
  await expectStarted(world, 2);
  soundTo(world, asked.spoken, 1);
  expect(table()).toEqual(stillThere);
  await finishClip(world);
  pass(world, 260);
  expect(table()).toEqual(sendsItBack);
});

test("when the Learner speaks in the middle, the mango lies there at once and nothing moves", async () => {
  const { world, speak } = await openMoving();
  await expectStarted(world, 1);
  soundTo(world, asked.spoken, 0.5);
  speak();
  await expect.poll(table, { interval: 4 }).toEqual(sentBack);
  pass(world, 1000);
  expect(table()).toEqual(sentBack);
});

test("when the Learner speaks while the cat moves, it has done it", async () => {
  const { world, speak } = await openMoving();
  await expectStarted(world, 1);
  await finishClip(world);
  pass(world, 260);
  expect(table()).toEqual(sendsItBack);
  speak();
  await expect.poll(table, { interval: 4 }).toEqual(sentBack);
});

test("with less motion it stands there from the start, so nothing changes under the voice", async () => {
  const { world } = await openAsking(talkWorld(true));
  expect(table()).toEqual({ ...sentBack, moves: "not" });
  const first = picture().innerHTML;
  await expectStarted(world, 1);
  await finishClip(world);
  expect(picture().innerHTML).toBe(first);
});

test("without the sound the cat answers what stands there in writing", async () => {
  const world = talkWorld();
  world.switches.soundOff.set(true);
  await openAsking(world);
  pass(world, 260);
  await expect.poll(() => table().refuses, { interval: 4 }).toBe("true");
});

/** As if somebody had recorded her question already. */
const withHerQuestion: TalkPageSetup["content"] = {
  ...catalog,
  async loadTalkLines(ids) {
    const lines = await catalog.loadTalkLines(ids);
    return {
      ...lines,
      find(id, voice) {
        const all: readonly string[] = [id].flat();
        if (!all.includes("dont-you-like-mango")) return lines.find(id, voice);
        const recorded = lines.find("yes-i-have#1", voice);
        return recorded && { ...recorded, id: "dont-you-like-mango", meaning: herQuestion };
      },
    };
  },
};

const herQuestion = "I hear you don't like mango?";

test.each([
  ["a small phone", 360, 640],
  ["a laptop", 1440, 900],
])(
  "on %s the cat answers the landlady on Evening 4, and the cat and its mango stand in sight",
  async (_name, width, height) => {
    await page.viewport(width, height);
    const talk = new OpenTalk({ evening: 4, content: withHerQuestion });
    await talk.start(3);
    await talk.settle();
    await expect.poll(() => wordsOfScreen(talk)).toContain(herQuestion);
    await expect.poll(() => table().refuses, { interval: 4 }).toBe("true");

    const frame = boxOf(talk.container.querySelector("[data-slot=place]") ?? document.body);
    const card = boxOf(talk.container.querySelector("[data-slot=speaker-card]") ?? document.body);
    const lowest = width < 1024 ? card.top : frame.bottom;
    for (const one of ['[data-part="head"]', '[data-stands="mango"]']) {
      const box = boxOf(picture().querySelector(one) ?? document.body);
      expect(box.top).toBeGreaterThanOrEqual(frame.top);
      expect(box.bottom).toBeLessThanOrEqual(lowest);
      expect(box.right).toBeLessThanOrEqual(frame.right);
      const sound = boxOf(talk.button("Sound") ?? document.body);
      expect(box.right < sound.left || box.top > sound.bottom).toBe(true);
    }

    await talk.press("Help");
    await talk.speak();
    await expect.poll(() => picture().dataset["holds"]).toBe("true");
    expect(table().refuses).toBe("false");
  },
);

test("beside two lines to choose from the cat waits until the line that somebody plays is over, too", async () => {
  await page.viewport(390, 844);
  await allowMotion();
  await holdAnimations();
  const phone = new TalkPhone();
  phone.open().switches.neverSpeak.set(true);
  const talk = new OpenTalk({ phone, evening: 4, content: withHerQuestion, hasMotion: true });
  talk.audio.clips = "by hand";
  await talk.start(3);
  await expect
    .poll(() => document.querySelectorAll('[data-slot="lines-to-choose"] li').length)
    .toBe(2);
  await expect.poll(() => document.querySelector('[data-slot="mango-table"]')).not.toBeNull();
  const [first] = document.querySelectorAll<HTMLElement>(
    '[data-slot="lines-to-choose"] [aria-label="Play"]',
  );
  talk.audio.finish();
  await expect.poll(voiceOfPage).toBe("rests");
  first?.click();
  await expect.poll(voiceOfPage).toBe("speaks");
  talk.pass(1000);
  expect(table()).toEqual(stillThere);
  const isOver = momentOf(() => first?.getAttribute("aria-pressed") === "false");
  talk.audio.finish();
  await isOver;
  talk.pass(200);
  expect(table()).toEqual(stillThere);
  talk.pass(50);
  expect(table().refuses).toBe("true");
});

test("on a laptop the gecko's whole wall stands there, with more wall over it", async () => {
  await page.viewport(1440, 900);
  const talk = new OpenTalk({ evening: 4 });
  await talk.start(3);
  await talk.settle();
  await expect.poll(() => document.querySelector("[data-slot=mango-table]")).not.toBeNull();
  const frame = boxOf(talk.container.querySelector("[data-slot=place]") ?? document.body);
  const wall = boxOf(talk.container.querySelector("[data-slot=place-camera]") ?? document.body);
  expect(wall.left).toBeCloseTo(frame.left, 0);
  expect(wall.right).toBeCloseTo(frame.right, 0);
  expect(wall.bottom).toBeCloseTo(frame.bottom, 0);
  const above = talk.container.querySelector("[data-slot=wall-above]") ?? document.body;
  expect(boxOf(above).top).toBeLessThanOrEqual(frame.top);
});

const stillThere = { there: "false", refuses: "false", moves: undefined };

const sendsItBack = { there: "true", refuses: "true", moves: "not" };

const sentBack = { there: "true", refuses: "true", moves: undefined };

function picture(): HTMLElement {
  const found = document.querySelector<HTMLElement>('[data-slot="mango-table"]');
  if (found === null) throw new Error("there is no table");
  return found;
}

function voiceOfPage(): string | undefined {
  return document.querySelector<HTMLElement>("[data-slot=running-talk]")?.dataset["voice"];
}

function table() {
  const { there, refuses, moves } = picture().dataset;
  return { there, refuses, moves };
}

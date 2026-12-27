import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { SoundsStage } from "../src/features/sounds/sounds-stage.tsx";
import { vowelHelp } from "../src/features/sounds/vowel-help.ts";
import { useRidePage } from "./ball-ride-harness.tsx";
import { act, finger, glide, key, press, sound, spoken } from "./build-up-harness.tsx";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import {
  ball,
  ballLeft,
  ghost,
  hearAll,
  letters,
  names,
  open,
  pressDone,
  rings,
  swipe,
  title,
  toRepeat,
  tops,
  wordOf,
  wordsArea,
} from "./sounds-harness.tsx";

useRidePage([390, 844]);

test("Play says both words with a pause of 400 ms, and the line bends over in it", async () => {
  const { audio, motion } = await open();
  expect(names()).toEqual(["Play", "Next, without playing"]);
  expect(rings()).toBe(1);
  expect(audio.loaded, "every word is loaded before the first tap").toHaveLength(14);
  await press("Play");
  expect(audio.started).toHaveLength(1);
  expect(rings(), "no ring while a word sounds").toBe(0);
  await glide(motion, 150);
  expect(letters("intro-white")).toBeCloseTo(0.12);
  await act(() => audio.finish());
  await glide(motion, 200);
  expect(toRepeat(), "nobody is asked to repeat here").toEqual([]);
  expect(ghost()).not.toBeNull();
  expect(ball("intro-white"), "its ball is not there yet").toBe(false);
  await glide(motion, 120);
  expect(ball("intro-white"), "it comes in the last 120 ms").toBe(true);
  expect(audio.started).toHaveLength(1);
  await glide(motion, 150);
  expect(audio.started).toHaveLength(2);
  expect([letters("intro-white"), ghost()]).toEqual([1, null]);
  await act(() => audio.finish());
  await glide(motion, 200);
  expect(names()).toEqual(["Play", "Next"]);
  expect(rings()).toBe(1);
});

test.each([160, 180, 195])(
  "at 200% zoom, %i px wide, nothing is wider than the page",
  async (width) => {
    await page.viewport(width, 320);
    await open();
    expect(document.documentElement.scrollWidth).toBe(width);
    const [slower, play, next] = [
      ...page.getByRole("region", { name: "Player" }).element().querySelectorAll("button"),
    ].map((button) => button.getBoundingClientRect());
    expect(slower?.right).toBeLessThanOrEqual(play?.left ?? 0);
    expect(play?.right).toBeLessThanOrEqual(next?.left ?? 0);
    expect(play?.height).toBe(60);
  },
);

test("the ball fades out on its word and does not come back for a frame", async () => {
  const { audio, motion } = await open();
  await press("Play");
  await glide(motion, 200);
  const found = wordOf("intro-rice")?.querySelector('[data-slot="ball"]') ?? document.body;
  await act(() => audio.finish());
  const seen: number[] = [];
  for (let time = 0; time < 160; time += 10) {
    motion.advance(10);
    seen.push(Number(getComputedStyle(found).opacity));
  }
  expect(seen).toEqual(seen.toSorted((one, other) => other - one));
  expect(seen.at(-1)).toBe(0);
  await act(() => audio.finish());
});

test("a stop ends the sound, and the line finishes its way", async () => {
  const { audio, motion } = await open();
  await press("Play");
  await glide(motion, 150);
  await act(() => audio.finish());
  await glide(motion, 100);
  await glide(motion, 250);
  await press("Stop");
  expect(ghost()).not.toBeNull();
  await glide(motion, 400);
  expect([letters("intro-white"), ghost()]).toEqual([1, null]);
  expect(audio.started).toHaveLength(1);
  expect(names()).toEqual(["Play", "Next"]);
});

test("a tap on a word says only that word, and does not count as hearing the screen", async () => {
  const { audio, motion } = await open(1);
  await press("Play");
  await press("bàt, short vowel, low tone, card");
  expect([audio.started.length, audio.stops > 0], "the word that sounds starts again").toEqual([
    2,
    true,
  ]);
  await press("bàat, long vowel, low tone, baht");
  expect(audio.started).toHaveLength(3);
  await act(() => audio.finish());
  await glide(motion, 1000);
  expect(audio.started).toHaveLength(3);
  expect(names()).toEqual(["Play", "Next, without playing"]);
});

test("Next prepares the next clip in the tap, which sounds 270 ms later when the words stand", async () => {
  const { audio, motion } = await open();
  await hearAll(audio, motion, 2);
  await glide(motion, 310);
  await press("Next");
  expect([audio.prepared.length, audio.started.length]).toEqual([1, 2]);
  await glide(motion, 250);
  expect(audio.started).toHaveLength(2);
  await glide(motion, 40);
  expect(audio.started).toHaveLength(3);
  expect(title()).toBe("Short and long vowels");
});

test("when sound has to start in the tap, the first word sounds while the words still move", async () => {
  const { audio, motion } = await open(0, { soundStarts: "in-the-tap" });
  await hearAll(audio, motion, 2);
  await glide(motion, 310);
  await press("Next");
  expect(audio.started).toHaveLength(3);
});

test("the arrow and a swipe go on in silence, a short pull and both ends give the words back", async () => {
  const { audio, motion } = await open();
  await press("Next, without playing");
  await glide(motion, 400);
  expect([title(), spoken()]).toEqual([
    "Short and long vowels",
    "Short and long vowels. Screen 2 of 4. A vowel written twice is long. Play.",
  ]);
  await swipe(motion, -30);
  expect(title()).toBe("Short and long vowels");
  await swipe(motion, -90);
  expect(title()).toBe("Similar consonants");
  await swipe(motion, 90);
  await swipe(motion, 90);
  await swipe(motion, 90);
  expect(title()).toBe("Tone changes meaning");
  expect(audio.started).toEqual([]);
});

test("Done takes only a press that begins 300 ms after the last words stand still", async () => {
  const { motion, log } = await open(2);
  await press("Next, without playing");
  await pressDone();
  await glide(motion, 280);
  await pressDone();
  expect(log).toEqual([]);
  await glide(motion, 350);
  await pressDone();
  expect(log).toEqual(["done"]);
});

test("a word that cannot play goes on, the line stays to the end, and no word moves", async () => {
  const { audio, motion } = await open(2);
  await press("Play");
  const before = tops();
  await act(() => audio.fail(new ClipPlaybackError("clip.mp3")));
  await glide(motion, 450);
  expect(audio.started).toHaveLength(2);
  expect(document.querySelector('[role="alert"]')).not.toBeNull();
  expect(tops()).toEqual(before);
  await press("Stop");
  expect(names()).toEqual(["Play", "Next"]);
});

test("a pause from outside the app stops the list", async () => {
  const { audio, motion } = await open();
  await press("Play");
  await act(() => audio.fail(new DOMException("paused", "NotAllowedError")));
  await glide(motion, 1000);
  expect(audio.started).toHaveLength(1);
  expect(document.querySelector('[role="alert"]')).toBeNull();
  expect(names()).toEqual(["Play", "Next"]);
});

test("with less motion both words stand there all the time, and screens change at once", async () => {
  const { audio, motion } = await open(0, { motion: new FakeRideMotion(true) });
  await press("Play");
  expect(letters("intro-white")).toBe(1);
  await glide(motion, 410);
  await press("Stop");
  await glide(motion, 310);
  await press("Next");
  expect(title()).toBe("Short and long vowels");
  expect(audio.started).toHaveLength(2);
});

test("a tap on the word that sounds says it again, and its ball goes back to the start", async () => {
  const { audio, motion } = await open(1);
  await press("Play");
  await sound(audio, motion, 900);
  const far = ballLeft("intro-card");
  await press("bàt, short vowel, low tone, card");
  expect(audio.started).toHaveLength(2);
  await act(() => motion.advance(20));
  expect(ballLeft("intro-card"), "it fades where it is").toBeCloseTo(far, 0);
  await sound(audio, motion, 200);
  expect(ballLeft("intro-card")).toBeLessThan(far - 20);
});

test("the ball of the second word holds on to the line that is still on its way", async () => {
  const { audio, motion } = await open();
  await press("Play");
  await glide(motion, 150);
  await act(() => audio.finish());
  await glide(motion, 340);
  const stroke = wordOf("intro-white")?.querySelector('[data-slot="tone-stroke"]');
  const box = stroke?.getBoundingClientRect() ?? new DOMRect();
  const found = wordOf("intro-white")?.querySelector('[data-slot="ball"]');
  const round = found?.getBoundingClientRect() ?? new DOMRect();
  expect(Math.abs(round.left + round.width / 2 - box.left)).toBeLessThan(round.width);
});

test("two quick presses of the arrow leave one screen to be seen", async () => {
  const { motion } = await open();
  await press("Next, without playing");
  await glide(motion, 610);
  await press("Next, without playing");
  await glide(motion, 500);
  const seen = [...document.querySelectorAll("[data-heading]")].filter(
    (one) => getComputedStyle(one).visibility === "visible",
  );
  expect(seen.map((one) => one.querySelector("h1, p")?.textContent)).toEqual([
    "Similar consonants",
  ]);
});

test("a double tap on Next skips no screen, and one on Play does not stop the sound", async () => {
  const { audio, motion } = await open();
  await press("Next, without playing");
  await glide(motion, 200);
  await press("Next, without playing");
  expect(title()).toBe("Short and long vowels");
  await glide(motion, 500);
  await press("Play");
  await glide(motion, 200);
  await press("Stop");
  expect(document.querySelector('[aria-label="Stop"]')).not.toBeNull();
  expect(audio.started).toHaveLength(1);
});

test("Slower slows the clip that sounds and the ones after it", async () => {
  const { audio, motion } = await open();
  await press("Play");
  await press("Slower");
  expect(audio.speed).toBeLessThan(1);
  await act(() => audio.finish());
  await glide(motion, 450);
  expect([audio.started.length, audio.speed < 1]).toEqual([2, true]);
});

test.for([
  [2, "intro-shoulder", "intro-forest"],
  [3, "intro-return", "intro-already"],
] as const)(
  "screen %i leaves time to repeat a word, and its ball rests there meanwhile",
  async ([screen, first, second]) => {
    const { audio, motion } = await open(screen);
    await press("Play");
    await sound(audio, motion, 1100);
    const end = ballLeft(first);
    await act(() => audio.finish());
    await glide(motion, 1850);
    expect([ball(first), ball(second), names()[0]]).toEqual([true, false, "Stop"]);
    expect(toRepeat(), "its ball rings once").toEqual([first]);
    expect(ballLeft(first), "it does not go back").toBeGreaterThanOrEqual(end);
    expect(rings()).toBe(0);
    await glide(motion, 100);
    expect([ball(second), audio.started.length], "the next one comes near").toEqual([true, 1]);
    expect(toRepeat()).toEqual([]);
    await glide(motion, 100);
    expect([ball(first), audio.started.length]).toEqual([false, 2]);
  },
);

test("the last word is repeated too, while Next is there at once", async () => {
  const { audio, motion } = await open(2);
  await press("Play");
  for (let word = 1; word < 5; word += 1) {
    await act(() => audio.finish());
    await glide(motion, 2050);
  }
  await act(() => audio.finish());
  await glide(motion, 1500);
  expect([names()[1], ball("intro-egg"), rings()]).toEqual(["Next", true, 0]);
  await glide(motion, 700);
  expect([ball("intro-egg"), rings()]).toEqual([false, 1]);
  await press("Next");
  expect(title()).toBe("Four new vowel letters");
});

test("with less motion the ball stands at the end of a full line while the word is repeated", async () => {
  const { audio, motion } = await open(3, { motion: new FakeRideMotion(true) });
  await press("Play");
  await sound(audio, motion, 900);
  const middle = ballLeft("intro-return");
  await act(() => audio.finish());
  await glide(motion, 100);
  const line = wordOf("intro-return")?.querySelector('[data-slot="tone-stroke"]');
  const { right } = line?.getBoundingClientRect() ?? new DOMRect();
  expect(middle).toBeLessThan(right - 30);
  expect(Math.abs(ballLeft("intro-return") - right)).toBeLessThan(15);
  const [whole, filled] = ["path", '[data-slot="tone-fill"]'].map((part) =>
    line?.querySelector(part)?.getAttribute("d"),
  );
  expect(filled).toBe(whole);
});

test("a word said with Slower leaves more time to repeat it", async () => {
  const { audio, motion } = await open(3);
  await press("Slower");
  expect(audio.started).toHaveLength(1);
  await act(() => audio.finish());
  await glide(motion, 2350);
  expect(audio.started).toHaveLength(1);
  await glide(motion, 100);
  expect(audio.started).toHaveLength(2);
});

test("Stop, or a tap on the word, ends the time to repeat it at once", async () => {
  const { audio, motion } = await open(3);
  await press("Play");
  await act(() => audio.finish());
  await glide(motion, 500);
  await press(spokenAlready);
  expect(audio.started).toHaveLength(2);
  await act(() => audio.finish());
  await press("Play");
  await act(() => audio.finish());
  await glide(motion, 500);
  await press("Stop");
  await glide(motion, 3000);
  expect([audio.started.length, ball("intro-return"), ...names()]).toEqual([
    3,
    false,
    "Play",
    "Done",
  ]);
});

test("the female voice says and shows her own lines", async () => {
  const lines: string[] = [];
  const { audio } = await open(0, {
    voice: "female",
    change: (intro) =>
      intro.map((words) =>
        words.map((word) => {
          const { female } = word.lines;
          if (female.clip === undefined) return word;
          const clip = { ...female.clip, url: `/her-${word.id}.mp3` };
          lines.push(clip.url);
          return { ...word, lines: { ...word.lines, female: { ...female, clip } } };
        }),
      ),
  });
  expect(new Set(audio.loaded)).toEqual(new Set(lines));
  await press("Play");
  expect(audio.started).toEqual(["/her-intro-rice.mp3"]);
});

test("Preview Audio stands there when any word of the screen has such a clip", async () => {
  await open(0, {
    change: (intro) =>
      intro.map((words, screen) =>
        words.map((word, at) => {
          const { male } = word.lines;
          if (male.clip === undefined || (screen === 0 && at === 1)) return word;
          const clip = { ...male.clip, source: "studio" as const };
          return { ...word, lines: { ...word.lines, male: { ...male, clip } } };
        }),
      ),
  });
  expect(document.body.textContent).toContain("AI voice");
  await press("Next, without playing");
  expect(document.body.textContent).not.toContain("AI voice");
});

test("the words after a tap on a single word are not announced again", async () => {
  const { audio, motion } = await open(1);
  await press("Next, without playing");
  await glide(motion, 400);
  const status = document.querySelector('[data-slot="step-voice"]');
  const seen: string[] = [];
  const watching = new MutationObserver(() => seen.push(status?.textContent ?? ""));
  watching.observe(status ?? document.body, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  await press("bàa, b as in bed, low tone, shoulder");
  await act(() => audio.finish());
  await glide(motion, 100);
  watching.disconnect();
  expect(seen).toEqual([]);
});

test("a coloured stroke goes back to its screen in silence", async () => {
  const { audio, motion } = await open(2);
  await press("Screen 1, Tone changes meaning");
  await glide(motion, 400);
  expect([title(), audio.started]).toEqual(["Tone changes meaning", []]);
});

test("a screen reader hears each word with what it teaches and its tone", async () => {
  await open();
  const spokenNames = [...document.querySelectorAll("[data-word] button")].map(
    (button) => button.ariaLabel,
  );
  expect(spokenNames).toMatchInlineSnapshot(`
    [
      "kâao, falling tone, rice",
      "kǎao, rising tone, white",
      "bàt, short vowel, low tone, card",
      "bàat, long vowel, low tone, baht",
      "bàa, b as in bed, low tone, shoulder",
      "bpàa, bp as in spot, low tone, forest",
      "pàa, p as in pet, low tone, cut, as in surgery",
      "gài, g as in sky, low tone, chicken",
      "kài, k as in kiss, low tone, egg",
      "kʉʉn, mid tone, give back, ʉ: The line is part of the letter. Say “oo” as in “food”, with your lips spread, not round.",
      "lɛ́ɛo, high tone, already, ɛ: Say “e” as in “bed”, with your mouth a little more open.",
      "bɔ̀ɔk, low tone, tell, ɔ: Hold one sound between “ah” and “oh”, with your lips a little round.",
      "təə, mid tone, you (to a close friend), ə: Hold one steady “oh”, with your lips flat, not round.",
    ]
  `);
});

test("Done works for a click without a press before it, once the words were still for 300 ms", async () => {
  const { motion, log } = await open(3);
  await press("Done");
  expect(log).toEqual([]);
  expect(document.querySelector('[data-may-end="true"]')).toBeNull();
  await glide(motion, 350);
  expect(document.querySelector('[data-may-end="true"]')).not.toBeNull();
  await press("Done");
  expect(log).toEqual(["done"]);
});

test("on a desktop a mouse click leaves the focus, and a word that goes away gives it to the title", async () => {
  await page.viewport(1280, 800);
  await open(1, { Screen: SoundsStage });
  for (const button of document.querySelectorAll(
    '[data-slot="trail"] button, [data-word] button',
  )) {
    const down = new MouseEvent("mousedown", { bubbles: true, cancelable: true });
    expect(button.dispatchEvent(down), `${button.ariaLabel}`).toBe(false);
  }
  document.querySelector<HTMLElement>('[data-word="intro-card"] button')?.focus();
  await key("ArrowRight");
  expect(document.activeElement?.textContent).toBe("Similar consonants");
});

test("on a desktop Enter gives the focus to the new title while it still fades in", async () => {
  await page.viewport(1280, 800);
  const { motion } = await open(0, { Screen: SoundsStage });
  await key("Enter");
  await painted();
  expect(document.activeElement?.textContent).toBe("Short and long vowels");
  await glide(motion, 400);
  await painted();
  expect(document.activeElement?.textContent).toBe("Short and long vowels");
});

test("on a desktop the keys go on working after a step back by keyboard", async () => {
  await page.viewport(1280, 800);
  const { audio, motion, log } = await open(2, { Screen: SoundsStage });
  await press("Screen 2, Short and long vowels");
  await glide(motion, 400);
  expect(document.activeElement?.ariaLabel).toBe("Screen 2, Short and long vowels");
  await key(" ");
  expect(audio.started).toHaveLength(1);
  await key("2");
  expect(audio.started).toHaveLength(2);
  const { stops } = audio;
  document.querySelector<HTMLElement>('[data-slot="trail"] button')?.focus();
  await key(" ");
  expect(audio.stops, "Space on another stroke belongs to that stroke").toBe(stops);
  await key("Escape");
  expect(log).toEqual(["closed"]);
});

test("on a desktop Enter goes on and on after a step back by keyboard", async () => {
  await page.viewport(1280, 800);
  const { audio, motion } = await open(2, { Screen: SoundsStage });
  await press("Screen 1, Tone changes meaning");
  for (const next of ["Short and long vowels", "Similar consonants"]) {
    await glide(motion, 400);
    await key("Enter");
    expect(title()).toBe(next);
  }
  await glide(motion, 400);
  await key(" ");
  expect([title(), audio.started.length]).toEqual(["Similar consonants", 1]);
});

test("a finger that rested gives the words no speed", async () => {
  const { motion } = await open();
  await act(() => {
    finger("pointerdown", 0, 1, 1, wordsArea);
    finger("pointermove", -20, 20, 1, wordsArea);
    finger("pointermove", -50, 40, 1, wordsArea);
    finger("pointerup", -50, 700, 0, wordsArea);
    motion.advance(16);
    motion.advance(16);
  });
  const moved = document.querySelector<HTMLElement>('[data-screen="0"]')?.style.transform ?? "";
  expect(Math.abs(Number.parseFloat(moved.slice(11)))).toBeLessThan(42);
});

test("on a desktop Space, Enter, the numbers, Left, Right and Esc do what the sheet says", async () => {
  await page.viewport(1280, 800);
  const { audio, motion, log } = await open(0, { Screen: SoundsStage });
  await key(" ");
  expect(audio.started).toHaveLength(1);
  await key(" ");
  expect(names()).toEqual(["Play", "Next"]);
  await glide(motion, 310);
  await key("Enter");
  await glide(motion, 300);
  expect([title(), audio.started.length]).toEqual(["Short and long vowels", 2]);
  await key("2");
  await key("ArrowRight");
  expect(title()).toBe("Similar consonants");
  await key("5");
  expect(audio.started).toHaveLength(4);
  await key("ArrowRight");
  await key("ArrowRight");
  expect(title(), "nothing after the last").toBe("Four new vowel letters");
  await key("Enter");
  expect(log).toEqual([]);
  await glide(motion, 350);
  await key("Enter");
  await key("Escape");
  expect(log).toEqual(["done", "closed"]);
});

/** The browser takes the focus from a hidden element only when it paints. */
async function painted(): Promise<void> {
  for (let frame = 0; frame < 2; frame += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

test.for([
  [320, 568],
  [360, 640],
  [390, 844],
  [844, 390],
] as const)(
  "at %i x %i the first screen names all five tones and the key covers no word",
  async ([width, height]) => {
    await page.viewport(width, height);
    await open();
    const legend = page.getByRole("list", { name: "The five tones" }).element();
    expect([...legend.querySelectorAll("li")].map(({ textContent }) => textContent)).toEqual([
      "mid",
      "low",
      "falling",
      "high",
      "rising",
    ]);
    const area = legend.getBoundingClientRect();
    const covered = [...document.querySelectorAll('[data-screen="0"] [data-word]')].flatMap(
      (word) =>
        [...word.querySelectorAll('[data-slot="tone-syllable-text"], path, p span')].filter(
          (part) => {
            const { left, right, top, bottom, width: wide } = part.getBoundingClientRect();
            return (
              wide > 0 &&
              left < area.right &&
              right > area.left &&
              top < area.bottom &&
              bottom > area.top
            );
          },
        ),
    );
    expect(covered.map(({ outerHTML }) => outerHTML.slice(0, 160))).toEqual([]);
  },
);

const spokenAlready = `lɛ́ɛo, high tone, already, ɛ: ${vowelHelp["ɛ"]}`;

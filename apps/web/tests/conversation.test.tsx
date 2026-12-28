import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import type { LandingMotion } from "../src/features/landing/landing-motion.ts";
import { strokeOpacities, useRidePage } from "./ball-ride-harness.tsx";
import { act, glide, key, press } from "./build-up-harness.tsx";
import { ball, largeWords, openConversation, title, voice } from "./conversation-harness.tsx";
import { oneCountry } from "./conversation-library.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { hyphensIn } from "./hyphens.ts";

useRidePage([390, 844]);

const landing = 600;

test("the whole way through: ten lines, the Learner's own lines, and Talk with Bee", async () => {
  const opened = await openConversation({ part: "learn", key: "hello" });
  const titles = [title()];
  const goOn = async (name = "Next line, without playing") => {
    await pressText(name);
    await glide(opened.motion, 800);
    titles.push(title());
  };
  await goOn();
  await goOn();
  await goOn("Next line");
  await goOn();
  await goOn();
  await goOn("Poland");
  await goOn();
  await goOn("I’m studying.");
  await goOn();
  await goOn();
  expect(place()).toBe("Introduction, 10 of 10");
  await goOn("Next, without playing");
  expect(titles).toEqual([
    "Hello!",
    "My name’s Sam.",
    "My name’s …",
    "What’s your name?",
    "My name’s Bee.",
    "Where are you from?",
    "I’m from Poland.",
    "What do you do?",
    "I’m studying.",
    "Nice to meet you.",
    "Nice to meet you too.",
    "These are your lines.",
  ]);
  expect(rows()).toEqual([
    "Hello!",
    "My name’s …",
    "What’s your name?",
    "I’m from Poland.",
    "I’m studying.",
    "Nice to meet you.",
  ]);
  await pressText("Talk with Bee");
  await glide(opened.motion, 800);
  for (let line = 0; line < 11; line += 1) {
    const isBee = document.querySelector('[aria-label="Stop"]') !== null;
    expect(place()).toBe(`Talk with Bee, ${line + 1} of 11`);
    const next = line === 10 ? "Next" : "Next line";
    await pressText(isBee ? `${next}, without playing` : next);
    await glide(opened.motion, 800);
  }
  expect(title()).toBe("You can introduce yourself in Thai.");
  const text = document.querySelector("main")?.textContent;
  expect(text).toContain(
    "Say hello to someone today. You will find the introduction again under Phrases, in the Topic “Getting to know people”.",
  );
  expect(
    text?.match(/Topic/g),
    "the lines stand in two Topics, so none is named for them",
  ).toHaveLength(1);
  await pressText("Go to Learn");
  expect(opened.log).toEqual(["home"]);
  expect(opened.kept.at(-1)).toEqual({
    name: "",
    country: "from-poland",
    ownCountry: "",
    occupation: "studying",
  });
});

test.each([360, 390, 1280])(
  "at %i px the hyphens of the large line stand between their syllables",
  async (width) => {
    await page.viewport(width, 800);
    await openConversation({ part: "learn", key: "hello" }, { isWide: width > 1000 });
    const word = document.querySelector('main section [data-glide$="-letters"]');
    expect(hyphensIn(word)).toEqual(["in the middle", "in the middle"]);
  },
);

test.each([360, 390])(
  "at %i px the help for a new letter ends at the right edge, as the Learner's line does",
  async (width) => {
    await page.viewport(width, 844);
    await openConversation({ part: "learn", key: "own-name" });
    const help = document.querySelector('[data-slot="letter-help"]');
    const note = document.querySelector("#conversation-note");
    if (help === null || note === null) throw new Error("the page has no help or no note");
    expect(getComputedStyle(help).textAlign).toBe("right");
    const letter = help.firstElementChild?.getBoundingClientRect().right;
    expect(letter, "the letter itself").toBeCloseTo(note.getBoundingClientRect().right, 0);
  },
);

describe("the ball and the voice", () => {
  test("Bee speaks once the ball has landed, and the clip was started in the tap", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" });
    await press("Next line, without playing");
    expect([audio.prepared.length, audio.started.length]).toEqual([1, 0]);
    await glide(motion, 400);
    expect(audio.started, "the ball is in the air").toEqual([]);
    await glide(motion, 250);
    expect(audio.started).toHaveLength(1);
    const asOnAPhrase = strokeOpacities().map(() => "0.75");
    expect(asOnAPhrase).not.toEqual([]);
    await expect.poll(strokeOpacities).toEqual(asOnAPhrase);
    await act(() => audio.finish());
    expect(ball().look, "Bee's ball never opens").toBe("ball");
  });

  test("where sound may start only in a tap, the clip sounds at once", async () => {
    const { audio } = await openConversation(
      { part: "learn", key: "ask-name" },
      { soundStarts: "in-the-tap" },
    );
    await press("Next line, without playing");
    expect(audio.started).toHaveLength(1);
  });

  test("on the Learner's turn the ball lands as a ring at the start of the line", async () => {
    const { motion } = await openConversation({ part: "learn", key: "hello" });
    await press("Next line, without playing");
    await glide(motion, landing);
    const { look, x, y } = ball();
    const stroke = document.querySelector('[data-stroke="0"]')?.getBoundingClientRect();
    expect(look).toBe("ring");
    expect(x).toBeCloseTo(stroke?.left ?? 0, 0);
    expect(y).toBeGreaterThan(stroke?.top ?? 0);
  });

  test("the ball never jumps, also when taps follow each other in the air and during a clip", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" });
    const steps: number[] = [];
    let last = ball();
    const watch = async (ms: number) => {
      await act(() => {
        for (let time = 0; time < ms; time += 10) {
          motion.advance(10);
          const now = ball();
          steps.push(Math.hypot(now.x - last.x, now.y - last.y));
          last = now;
        }
      });
    };
    await press("Play");
    await watch(50);
    await act(() => audio.setClipTime({ position: 0.02, length: 1.2 }));
    await watch(20);
    for (let time = 1; time < 12; time += 1) {
      await act(() => audio.setClipTime({ position: 0.02 + time / 25, length: 1.2 }));
      await watch(40);
    }
    await press("Next line, without playing");
    await watch(120);
    await press("Back");
    await watch(100);
    await press("Next line");
    await watch(700);
    expect(Math.max(...steps)).toBeLessThan(26);
    expect(Math.max(...steps), "it did move").toBeGreaterThan(5);
  });

  test("Stop rolls the ball to the end, and the line counts as heard", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" });
    await press("Play");
    await glide(motion, 200);
    expect(audio.started).toHaveLength(1);
    await press("Stop");
    expect(document.querySelector('[aria-label="Stop"]'), "a double tap").not.toBeNull();
    await glide(motion, 210);
    await press("Stop");
    await glide(motion, 400);
    const last = [...document.querySelectorAll("section [data-stroke]")].at(-1);
    expect(ball().x).toBeCloseTo(last?.getBoundingClientRect().right ?? 0, 0);
    expect(document.querySelector("[data-ready]")?.getAttribute("data-ready")).toBe("true");
    expect(document.activeElement?.ariaLabel, "the same key says it again").toBe("Play");
  });

  test("the first time, the longest line waits after its first word and then goes on", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "nice" });
    const sayFirstWord = async () => {
      await press("Play");
      await glide(motion, 260);
      await act(() => audio.setClipTime({ position: 0.4, length: 1.2 }));
      await glide(motion, 50);
    };
    await sayFirstWord();
    expect(audio.isHeld).toBe(true);
    await glide(motion, 1300);
    expect(audio.isHeld).toBe(true);
    await glide(motion, 150);
    expect(audio.isHeld).toBe(false);
    await act(() => audio.finish());
    await sayFirstWord();
    expect(audio.isHeld, "after that it plays in one go").toBe(false);
  });

  test("every tap on Slower says the line slowly, and Play keeps the real speed", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "nice" });
    const slower = page.getByRole("button", { name: "Slower" });
    const hear = async (name: string) => {
      await press(name);
      await glide(motion, 260);
      const { speed } = audio;
      await act(() => audio.finish());
      return speed;
    };
    expect(await hear("Play")).toBe(1);
    expect(document.querySelector("#conversation-note")?.textContent).toBe(
      "Now say all of it. Press Play to hear it again, or Slower to hear it slowly.",
    );
    expect(await hear("Slower")).toBe(0.75);
    await expect.element(slower).toHaveAttribute("aria-pressed", "false");
    expect(await hear("Slower"), "the second tap is slow too").toBe(0.75);
    expect(await hear("Play")).toBe(1);
    expect(audio.started).toHaveLength(4);
  });

  test("with less motion the ball is there at once, and Bee speaks a moment later", async () => {
    const motion = new FakeRideMotion(true);
    const { audio } = await openConversation({ part: "learn", key: "ask-name" }, { motion });
    await press("Next line, without playing");
    await act(() => motion.advance(10));
    const stroke = document.querySelector('[data-stroke="0"]')?.getBoundingClientRect();
    expect(ball().x).toBeCloseTo(stroke?.left ?? 0, 0);
    await glide(motion, 250);
    expect(audio.started).toEqual([]);
    await glide(motion, 150);
    expect(audio.started).toHaveLength(1);
  });

  test("on a slow phone, with a frame only every 100 ms, Bee does not speak later", async () => {
    const motion = new FakeRideMotion(true);
    const { audio } = await openConversation({ part: "learn", key: "ask-name" }, { motion });
    await press("Next line, without playing");
    const heard: number[] = [];
    for (let frame = 0; frame < 5; frame += 1) {
      await act(() => motion.advance(100));
      heard.push(audio.started.length);
    }
    expect(heard).toEqual([0, 0, 0, 0, 1]);
  });

  test("a line of the Learner plays on the page of lines, and the ball comes back to the first one", async () => {
    const { audio, motion } = await openConversation({ part: "lines" });
    const home = ball();
    expect(home.look).toBe("ring");
    await act(() => document.querySelectorAll<HTMLElement>("ol button")[2]?.click());
    await glide(motion, 350);
    expect(audio.started).toHaveLength(1);
    expect(ball().y).toBeGreaterThan(home.y + 60);
    await act(() => audio.finish());
    await glide(motion, 400);
    expect(ball()).toMatchObject({ look: "ring" });
    expect(ball().y).toBeCloseTo(home.y, 0);
  });
});

test("after Start the neighbour says hello by themselves, once the page is there", async () => {
  const { audio, motion } = await openConversation(
    { part: "learn", key: "hello" },
    { isGreeted: true },
  );
  expect([audio.started.length, voice()]).toEqual([0, ""]);
  await glide(motion, 200);
  expect(audio.started).toHaveLength(1);
  await act(() => audio.finish());
  expect(document.activeElement?.ariaLabel).toBe("Next line");
});

test("the ball does not jump at the end of a row, nor when a scrolled page goes to the next line", async () => {
  await page.viewport(390, 400);
  const { audio, motion } = await openConversation({ part: "lines" });
  await act(() => document.querySelector<HTMLElement>("ol button")?.click());
  await glide(motion, 50);
  await act(() => audio.setClipTime({ position: 0.02, length: 1.2 }));
  await glide(motion, 60);
  await act(() => audio.setClipTime({ position: 1.19, length: 1.2 }));
  await glide(motion, 300);
  const end = ball();
  await act(() => audio.finish());
  await glide(motion, 10);
  expect(Math.abs(ball().x - end.x)).toBeLessThan(12);
  await glide(motion, 400);
  window.scrollTo({ top: 80, behavior: "instant" });
  expect(window.scrollY).toBe(80);
  const before = ball();
  const talk = document.querySelector<HTMLElement>('[data-slot="screen-footer"] button');
  await act(() => talk?.click());
  expect(title()).toBe("Hello!");
  expect(window.scrollY).toBe(0);
  expect(Math.abs(ball().y - before.y)).toBeLessThan(2);
});

test("on a usual desktop no line has to be scrolled", async () => {
  await page.viewport(1440, 900);
  const { motion } = await openConversation({ part: "learn", key: "hello" }, { isWide: true });
  const { scrollHeight } = document.documentElement;
  expect(scrollHeight).toBeLessThanOrEqual(900);
  await press("Next line, without playing");
  await glide(motion, 350);
  expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(900);
});

describe("the name", () => {
  test("is written, stands in the line, and can be changed and removed", async () => {
    const { kept, motion } = await openConversation({ part: "learn", key: "own-name" });
    await press("Next line, without playing");
    await press("Next line");
    expect(title(), "a second tap at once does nothing").toBe("My name’s …");
    expect(guard()).toBe("true");
    await glide(motion, 350);
    expect(guard()).toBe("false");
    expect(document.activeElement?.ariaLabel, "the main button goes on").toBe("Next line");
    expect(largeWords()).toEqual(["chʉ̂ʉ", "", "kráp"]);
    await pressText("Write your name");
    expect(document.activeElement).toBe(field());
    await write("Jo");
    expect([title(), largeWords()]).toEqual(["My name’s Jo.", ["chʉ̂ʉ", "Jo", "kráp"]]);
    expect(document.activeElement?.textContent).toBe("Change your name");
    expect(kept.at(-1)?.name).toBe("Jo");
    await press("Next line");
    expect(document.querySelector("[data-small]")?.textContent).toContain("You: My name’s Jo.");
    await press("Back");
    await pressText("Change your name");
    await pressText("Remove");
    expect([title(), kept.at(-1)?.name]).toEqual(["My name’s …", ""]);
  });

  test("Esc and Cancel leave the field as it was", async () => {
    await openConversation({ part: "learn", key: "own-name" });
    await press("Next line, without playing");
    await pressText("Write your name");
    await key("Escape");
    expect([field(), document.activeElement?.textContent]).toEqual([null, "Write your name"]);
    await pressText("Write your name");
    await pressText("Cancel");
    expect(field()).toBeNull();
  });

  test("the white arrow during the clip gives the focus to Next", async () => {
    const { motion } = await openConversation({ part: "learn", key: "own-name" });
    await press("Play");
    await glide(motion, 50);
    await press("Next line, without playing");
    expect([title(), document.activeElement?.ariaLabel]).toEqual(["My name’s …", "Next line"]);
  });

  test("the written name stays while the recording says Sam, and the note says so", async () => {
    const { audio, motion } = await openConversation(
      { part: "learn", key: "own-name" },
      { choices: { name: "Jo" } },
    );
    await press("Next line, without playing");
    await glide(motion, 350);
    await press("Play");
    await glide(motion, 300);
    expect(audio.started).toHaveLength(1);
    expect([title(), largeWords()[1]]).toEqual(["My name’s Jo.", "Jo"]);
    expect(document.querySelector("main")?.textContent).toContain(
      "The recording says “Sam”. Say your own name.",
    );
    await act(() => audio.finish());
    expect([title(), largeWords()[1]]).toEqual(["My name’s Jo.", "Jo"]);
    expect(document.querySelector("main")?.textContent).not.toContain("“Sam”");
  });

  test("the small line keeps the name too, and says what sounds", async () => {
    const { audio } = await openConversation(
      { part: "learn", key: "ask-name" },
      { choices: { name: "Jo" } },
    );
    expect(small()?.textContent).toContain("Jo");
    await act(() => small()?.click());
    expect(audio.started).toHaveLength(1);
    expect(small()?.textContent).toBe("You: The recording says “Sam”.chʉ̂ʉJokráp");
    await act(() => audio.finish());
    expect(small()?.textContent).toBe("You: My name’s Jo.chʉ̂ʉJokráp");
  });

  test("the page of lines keeps it as well", async () => {
    const { audio, motion } = await openConversation(
      { part: "lines" },
      { choices: { name: "Jo", country: "another" } },
    );
    expect([rowText(1), rowText(3)]).toEqual(["My name’s Jo.chʉ̂ʉJokráp", "I’m from …maajàakkráp"]);
    await act(() => document.querySelectorAll<HTMLElement>("ol button")[1]?.click());
    await glide(motion, 350);
    expect(audio.started).toHaveLength(1);
    expect(rowText(1)).toBe("The recording says “Sam”.chʉ̂ʉJokráp");
    await act(() => document.querySelectorAll<HTMLElement>("ol button")[3]?.click());
    expect([rowText(1), rowText(3)]).toEqual(["My name’s Jo.chʉ̂ʉJokráp", "I’m from …maajàakkráp"]);
    await glide(motion, 350);
    await act(() => audio.fail(new ClipPlaybackError("")));
    expect(voice()).toBe("This recording did not load. You can read the line and go on.");
    expect(document.querySelector("main p")?.textContent).toBe(voice());
  });

  test("the small line replaces the large one while that sounds, and its words light up in turn", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" });
    await press("Play");
    await glide(motion, 50);
    await act(() => small()?.click());
    expect(audio.started).toHaveLength(2);
    expect(small()?.ariaLabel).toContain("Stop");
    const lit = () =>
      [...(small()?.querySelectorAll(".text-foreground") ?? [])].map((one) => one.textContent);
    await act(() => audio.setClipTime({ position: 0.1, length: 1.2 }));
    await glide(motion, 20);
    expect(lit()).toEqual(["chʉ̂ʉ"]);
    await act(() => audio.setClipTime({ position: 1.1, length: 1.2 }));
    await glide(motion, 20);
    expect(lit()).toEqual(["kráp"]);
    await act(() => audio.finish());
    expect(lit()).toEqual([]);
  });
});

test("while Bee speaks from memory only “Listen to Bee.” is there, and then who speaks", async () => {
  const { audio, motion } = await openConversation({ part: "talk", key: "own-hello" });
  await press("Next line");
  expect(title()).toBe("Listen to Bee.");
  expect(speakerLabel()?.checkVisibility({ visibilityProperty: true })).toBe(false);
  await glide(motion, landing);
  await act(() => audio.finish());
  expect(title()).toBe("Hello!");
  expect(speakerLabel()?.textContent).toBe("Bee says");
  expect(speakerLabel()?.checkVisibility({ visibilityProperty: true })).toBe(true);
});

describe("the questions", () => {
  test("a double tap on the arrow skips no line", async () => {
    const { motion } = await openConversation({ part: "learn", key: "hello" });
    await press("Next line, without playing");
    const line = title();
    await glide(motion, 280);
    await press("Next line, without playing");
    expect(title()).toBe(line);
    await glide(motion, 200);
    await press("Next line, without playing");
    expect(title()).not.toBe(line);
  });

  test("a double tap on Next does not answer for the Learner", async () => {
    const { motion } = await openConversation({ part: "learn", key: "name" });
    await press("Next line, without playing");
    await glide(motion, 700);
    await pressText("India");
    expect(title()).toBe("Where are you from?");
    await glide(motion, 60);
    await pressText("India");
    expect(title()).toBe("I’m from India.");
  });

  test("every word that the first line shares with the small one over the second keeps its name", async () => {
    await openConversation({ part: "learn", key: "hello" });
    const large = glides("section");
    await press("Next line, without playing");
    expect(glides("[data-small]")).toEqual(large);
  });

  test("the answers stay in sight when Bee stops speaking", async () => {
    const faded: Element[] = [];
    const wordMotion: LandingMotion = {
      reduced: () => false,
      animate(element, keyframes, options) {
        if (keyframes[0]?.["opacity"] === 0) faded.push(element);
        return element.animate(keyframes, { ...options, duration: 0, delay: 0 });
      },
    };
    const { audio, motion } = await openConversation(
      { part: "learn", key: "name" },
      { wordMotion },
    );
    await press("Next line, without playing");
    const group = document.querySelector('[role="group"][data-question]');
    expect(faded, "they come in once").toContain(group);
    await glide(motion, landing);
    faded.length = 0;
    await act(() => audio.finish());
    expect(faded).not.toContain(group);
  });

  test("wait for an answer, and the focus goes from Play to the title", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "name" });
    await press("Next line, without playing");
    expect(document.activeElement?.ariaLabel).toBe("Stop");
    await glide(motion, landing);
    await act(() => audio.finish());
    expect(document.activeElement).toBe(document.querySelector("h1"));
    expect(document.querySelector('section[aria-label="Player"]')).toBeNull();
    await glide(motion, 800);
    await pressText("Another country");
    expect(document.activeElement?.tagName).toBe("INPUT");
    await pressText("Cancel");
    expect(document.activeElement?.textContent).toBe("Write your country");
    await glide(motion, 450);
    expect([title(), largeWords()]).toEqual(["I’m from …", ["maa", "jàak", "", "kráp"]]);
  });

  test("the answers can be chosen while Bee still speaks", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "own-country" });
    await press("Next line, without playing");
    await glide(motion, landing);
    expect(audio.started).toHaveLength(1);
    await glide(motion, 800);
    await pressText("I’m retired.");
    expect([title(), audio.stops > 0]).toEqual(["I’m retired.", true]);
  });

  test("whoever finds no answer about work reads what happens before the tap, and goes on", async () => {
    const { motion } = await openConversation({ part: "learn", key: "ask-work" });
    await glide(motion, 800);
    await pressText("None of these. Go on without an answer.");
    expect(title()).toBe("Nice to meet you.");
  });

  test("while one country has a recording, that one and “Another country” are there", async () => {
    await openConversation({ part: "learn", key: "ask-country" }, { conversation: oneCountry });
    expect(answers()).toEqual(["The UK", "Another country"]);
  });
});

describe("what a screen reader hears", () => {
  test("nothing while a clip plays, and one sentence after it", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" });
    await press("Next line, without playing");
    expect(voice()).toBe("");
    await glide(motion, landing);
    expect(voice()).toBe("");
    await act(() => audio.finish());
    expect(voice()).toBe(
      "Bee says: My name’s Bee. chʉ̂ʉ bii kâ. Thai often leaves out “I” and “my”. This line says: name, Bee, polite word.",
    );
  });

  test("a recording that does not load is said, and Next still works", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" });
    await press("Play");
    await glide(motion, 50);
    const url = audio.started[0] ?? "";
    await act(() => audio.fail(new ClipPlaybackError(url)));
    expect(voice()).toContain("This recording did not load.");
    await press("Next line, without playing");
    expect(title()).toBe("My name’s Bee.");
  });

  test("the words that the Learner has to remember stay hidden until they ask", async () => {
    await openConversation(
      { part: "talk", key: "own-work" },
      { choices: { occupation: "work-online" } },
    );
    expect(largeWords(), "the start of a long line stays").toEqual(["tamngaan"]);
    expect(section()?.textContent).toContain("It starts with tam-ngaan.");
    expect(voice()).toBe("Your turn: I work online. Say what you do.");
    await pressText("Show the words");
    expect(largeWords()).toHaveLength(3);
    expect(document.activeElement?.textContent).toBe(
      "tam mid tone, ngaan mid tone, ɔɔn mid tone, laai mid tone, kráp high tone",
    );
  });

  test("the line names the tone of each syllable", async () => {
    await openConversation({ part: "learn", key: "hello" });
    expect(section()?.textContent).toContain(
      "sà low tone, wàt low tone, dii mid tone, kâ falling tone",
    );
    expect(voice(), "the status line stays short").not.toContain("tone,");
  });

  test("hidden words name no tone", async () => {
    await openConversation(
      { part: "talk", key: "own-work" },
      { choices: { occupation: "work-online" } },
    );
    expect(section()?.textContent).not.toMatch(/ (?:mid|low|falling|high|rising) tone/);
  });

  test("the Learner's own name in the gap has no tone", async () => {
    await openConversation({ part: "talk", key: "own-name" }, { choices: { name: "Kasia" } });
    await pressText("Show the words");
    expect(section()?.textContent).toMatch(/tone, Kasia, /);
  });

  test.each([
    ["own-name", { name: "Kasia" }, "Kasia"],
    ["own-country", { country: "another", ownCountry: "Atlantis" }, "Atlantis"],
  ] as const)(
    "the word that the Learner wrote for %s looks as on their card",
    async (step, choices, own) => {
      await openConversation({ part: "talk", key: step }, { choices });
      await pressText("Show the words");
      const word = section()?.querySelector('[data-word]:has([dir="auto"])');
      const letters = word?.querySelector('[dir="auto"]');
      expect(letters?.textContent).toBe(own);
      expect(letters && getComputedStyle(letters).fontWeight).toBe("500");
      const line = word?.querySelector('[data-slot="tone-stroke"]');
      expect(line && getComputedStyle(line).visibility, "a line would claim a tone").toBe("hidden");
    },
  );

  test("a gap without a word keeps its line, as a blank", async () => {
    await openConversation({ part: "talk", key: "own-name" });
    await pressText("Show the words");
    const line = section()?.querySelector('[data-word="1"] [data-slot="tone-stroke"]');
    expect(line && getComputedStyle(line).visibility).toBe("visible");
  });
});

describe("on a desktop", () => {
  const wide = { isWide: true };

  beforeEach(async () => {
    await page.viewport(1280, 800);
  });

  test("the keys go through the lines, and a question waits for its answer", async () => {
    const opened = await openConversation({ part: "learn", key: "own-country" }, wide);
    blur();
    await key(" ");
    await glide(opened.motion, 50);
    expect(opened.audio.started).toHaveLength(1);
    await key("ArrowRight");
    expect(title()).toBe("What do you do?");
    blur();
    await key("Enter");
    await key("ArrowRight");
    await key("3");
    expect(title(), "the focus is not in the question").toBe("What do you do?");
    document.querySelector<HTMLElement>("h1")?.focus();
    await key("3");
    expect(title()).toBe("I’m studying.");
    blur();
    await key("ArrowLeft");
    expect(title()).toBe("What do you do?");
    await key("Escape");
    expect(opened.log).toEqual(["skipped"]);
  });

  test("Left on the first line leaves the conversation", async () => {
    const { log } = await openConversation({ part: "learn", key: "hello" }, wide);
    blur();
    await key("ArrowLeft");
    expect(log).toEqual(["left"]);
  });

  test("while Play has the focus, Space says the line again and Enter goes on", async () => {
    const { audio, motion } = await openConversation({ part: "learn", key: "ask-name" }, wide);
    expect(document.activeElement?.ariaLabel).toBe("Play");
    for (const times of [1, 2]) {
      await userEvent.keyboard(" ");
      await glide(motion, 700);
      expect(audio.started).toHaveLength(times);
      await act(() => audio.finish());
      expect(document.activeElement?.ariaLabel).toBe("Play");
      expect(title()).toBe("What’s your name?");
      await glide(motion, 350);
    }
    await userEvent.keyboard("{Enter}");
    expect(title()).not.toBe("What’s your name?");
  });

  test("while Next has the focus, Space still says the line of the Learner and skips nothing", async () => {
    const { audio, motion } = await openConversation({ part: "talk", key: "own-hello" }, wide);
    expect(document.activeElement?.ariaLabel).toBe("Next line");
    await userEvent.keyboard(" ");
    await glide(motion, 700);
    expect(title()).toBe("Hello!");
    expect(audio.started).toHaveLength(1);
  });

  test("a key that is pressed twice in a hurry does not skip a line", async () => {
    const { motion } = await openConversation({ part: "talk", key: "own-hello" }, wide);
    blur();
    await userEvent.keyboard("{Enter}{Enter}");
    expect(title()).toBe("Listen to Bee.");
    expect(document.activeElement?.ariaLabel).toBe("Next line, without playing");
    await key("ArrowRight");
    expect(title()).toBe("Listen to Bee.");
    await glide(motion, 450);
    await key("ArrowRight");
    expect(title()).toBe("My name’s …");
  });
});

/** Presses a button by its name, also one that shows its name as text. */
async function pressText(name: string): Promise<void> {
  const button = [...document.querySelectorAll<HTMLElement>("button")].find(
    (one) => (one.ariaLabel ?? one.textContent) === name && !one.closest("[inert]"),
  );
  if (button === undefined) throw new Error(`no button is called ${name}`);
  button.focus();
  await act(() => button.click());
}

function rowText(at: number): string | null | undefined {
  return document.querySelector(`ol [data-row="${at}"]`)?.textContent;
}

function rows(): readonly (string | null | undefined)[] {
  return [...document.querySelectorAll("ol [data-row]")].map(
    (row) => row.querySelector("button > span")?.textContent,
  );
}

function answers(): readonly string[] {
  return [...document.querySelectorAll('[role="group"] button')].map(
    ({ textContent }) => textContent,
  );
}

function field(): HTMLInputElement | null {
  return document.querySelector("form input");
}

async function write(name: string): Promise<void> {
  const input = field();
  if (input !== null) input.value = name;
  await act(() => input?.form?.requestSubmit());
}

/** Whether Next has just appeared and takes no tap yet. */
function guard(): string | null | undefined {
  return document.querySelector("[data-guarded]")?.getAttribute("data-guarded");
}

function small(): HTMLElement | null {
  return document.querySelector("[data-small]");
}

function section(): HTMLElement | null {
  return document.querySelector("main section");
}

function blur(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

/** The names under which the words of a line glide. */
function glides(line: string): readonly (string | undefined)[] {
  return [...document.querySelectorAll<HTMLElement>(`main ${line} [data-glide$="-letters"]`)].map(
    ({ dataset }) => dataset["glide"],
  );
}

/** The words over the title that say who speaks. */
function speakerLabel(): HTMLElement | null {
  return document.querySelector<HTMLElement>("main section p");
}

/** What the header says about the open line. */
function place(): string | null | undefined {
  return document.querySelector('[data-slot="conversation-place"]')?.textContent;
}

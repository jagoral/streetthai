import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { createStreetGlow } from "../src/features/street/street-glow.ts";
import { streetLights } from "../src/features/street/street-lights.ts";
import { streetPlaces } from "../src/features/street/street-places.ts";
import {
  createStreetStory,
  type StreetAct,
  type StreetScene,
  type StreetStory,
} from "../src/features/street/street-story.ts";
import {
  loadStreetTalks,
  streetOrder,
  streetRows,
  streetWords,
  type StreetLineId,
} from "../src/features/street/street-talk.ts";

const talks = await loadStreetTalks(createContentCatalog("user-testing", committedLibrary));
if (talks === undefined) throw new RangeError("the talk needs every line with its clip and times");
const { male, female } = talks;

test("every line has a clip, and a time and a light for each syllable, in both voices", () => {
  for (const line of [...Object.values(male), ...Object.values(female)]) {
    expect(line.url).toMatch(/\.mp3$/);
    for (const { from, to } of line.syllables) expect(to).toBeGreaterThan(from);
  }
});

test("Lek has the voice that the Learner does not have", () => {
  expect(male.eaten.syllables.at(-1)?.spelling).not.toBe(female.eaten.syllables.at(-1)?.spelling);
  expect(male.eaten.url).not.toBe(female.eaten.url);
  expect(male.here.url).not.toBe(female.here.url);
});

test("the order is practised in two rows, every other line in one", () => {
  for (const line of Object.values(male)) {
    const rows = streetRows(line);
    expect(rows.flat()).toEqual(streetWords(line));
    expect(rows).toHaveLength(line.id === "order" ? 2 : 1);
  }
});

test("the words of a line are all of its syllables, in order", () => {
  for (const line of Object.values(male)) expect(streetWords(line).flat()).toEqual(line.syllables);
});

test("both pictures know where each light falls", () => {
  for (const place of Object.values(streetPlaces)) {
    expect(place.at).toHaveLength(streetLights.length);
    for (const { lights } of Object.values(place.parts))
      for (const index of lights) expect(streetLights[index]).toBeDefined();
  }
});

test("a syllable lights its thing within two frames, and nothing else", () => {
  const glow = createStreetGlow({ moves: true });
  const line = male.eaten;
  const plate = line.syllables.find(({ light }) => light === "plate");
  if (plate === undefined) throw new RangeError("the plate is in the line");
  const step = () => glow.step(1 / 60, { line, at: plate.from + 0.02, loudness: 1 });
  step();
  step();
  expect(glow.glows.get("plate")?.level).toBeGreaterThan(0.6);
  expect(glow.glows.get("tube")?.level).toBe(0);
});

test("a rising tone ends higher than it dips, a falling tone ends lower than it begins", () => {
  const glow = createStreetGlow({ moves: true });
  const liftAt = (line: StreetLineId, light: (typeof streetLights)[number], share: number) => {
    const syllable = male[line].syllables.find((candidate) => candidate.light === light);
    if (syllable === undefined) throw new RangeError(`${light} is not in ${line}`);
    const at = syllable.from + (syllable.to - syllable.from) * share;
    glow.step(1 / 60, { line: male[line], at, loudness: 1 });
    return glow.glows.get(light)?.lift ?? 0;
  };
  expect(liftAt("hungry", "cat", 0.98)).toBeLessThan(liftAt("hungry", "cat", 0.5));
  expect(liftAt("eaten", "plate", 0.98)).toBeGreaterThan(liftAt("eaten", "plate", 0.2));
});

test("without movement, light only comes and goes", () => {
  const glow = createStreetGlow({ moves: false });
  const [first] = male.eaten.syllables;
  glow.step(1 / 60, { line: male.eaten, at: (first?.from ?? 0) + 0.05, loudness: 1 });
  expect([...glow.glows.values()].every(({ lift }) => lift === 0)).toBe(true);
});

test("the talk goes from the dark to the lit lane, and the Learner says three lines in the dark", async () => {
  const { said, story, stop } = open();
  const own: StreetLineId[] = [];
  await play(story, (view) => {
    if (view.stage === "your-turn" && view.line !== undefined) own.push(view.line);
    if (view.stage === "choose") return { type: "answer", id: fitting(view.answers) };
    return { type: "ball" };
  });
  stop();
  expect(own).toEqual(["hungry", "order", "thanks"]);
  expect(said.slice(-streetOrder.length)).toEqual([...streetOrder]);
});

test("no line shows its words before it was heard", async () => {
  const { said, story, stop } = open();
  const early: StreetLineId[] = [];
  await play(story, (view) => {
    if (view.line !== undefined && view.isRead && !said.includes(view.line)) early.push(view.line);
    if (view.stage === "choose") return { type: "answer", id: fitting(view.answers) };
    return { type: "ball" };
  });
  stop();
  expect(early).toEqual([]);
});

test("an answer shows its meaning only after it was heard, and keeps it", async () => {
  const { said, story, stop } = open();
  const early: StreetLineId[] = [];
  let most = 0;
  await play(story, (view) => {
    if (view.stage !== "choose") return { type: "ball" };
    const heard = view.heard ?? [];
    early.push(...heard.filter((id) => !said.includes(id)));
    most = Math.max(most, heard.length);
    if (heard.length < view.answers.length) return { type: "hear", id: fitting(view.answers) };
    return { type: "answer", id: fitting(view.answers) };
  });
  stop();
  expect(early).toEqual([]);
  expect(most).toBe(2);
});

test("an answer that does not fit is heard, explained, and then leaves the choice", async () => {
  const { said, story, stop } = open();
  let missed: StreetLineId | undefined;
  await play(story, (view) => {
    missed ??= view.missed;
    if (view.stage !== "choose") return { type: "ball" };
    const wrong = view.answers.find((id) => id !== fitting(view.answers));
    return { type: "answer", id: wrong ?? fitting(view.answers) };
  });
  stop();
  expect(missed).toBe("bill");
  expect(said).toContain("bill");
  expect(said).toContain("delicious");
});

/** A story in a lane where every sound and every silence is over at once. */
function open() {
  const said: StreetLineId[] = [];
  const closing = new AbortController();
  const scene: StreetScene = {
    async say(line) {
      said.push(line);
    },
    async sayWords() {},
    stopVoice() {},
    async sleep() {},
    dimTo() {},
    forget() {},
    darken() {},
    cook() {},
    setTable() {},
    blackOut() {},
    lookAt() {},
  };
  const story = createStreetStory(scene, male);
  void story.run(closing.signal);
  return { said, story, stop: () => closing.abort() };
}

/** Plays until the end is shown. `answer` says what the Learner does whenever the story waits. */
async function play(
  story: StreetStory,
  answer: (view: ReturnType<StreetStory["view"]>) => StreetAct,
) {
  for (let step = 0; step < 400; step++) {
    const view = story.view();
    if (view.stage === "end") return;
    const act = answer(view);
    if (view.ball !== undefined) story.act(act);
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  }
  throw new RangeError("the story did not end");
}

function fitting(answers: readonly StreetLineId[]): StreetLineId {
  return answers.includes("hungry") ? "hungry" : "order";
}

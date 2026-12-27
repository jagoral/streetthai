import type { TopicPhrase } from "@streetthai/content";
import { expect } from "vitest";
import { page } from "vitest/browser";
import { AnswerDrill } from "../src/features/answer-drill/answer-drill.tsx";
import type { AnswerSource } from "../src/features/answer-drill/answer-questions.ts";
import { howItWorks } from "../src/features/answer-drill/answers-words.ts";
import { createMissedStore, type MissedStore } from "../src/features/answer-drill/missed-store.ts";
import { createStageMemory, type StageMemory } from "../src/stage/stage-memory.ts";
import { mountPaths } from "./ball-ride-harness.tsx";
import { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { frozenPack } from "./frozen-pack.ts";
import { toPhrases } from "./prices-exit.ts";
import type { MountedRoutes } from "./router-harness.tsx";
import { pressButton } from "./screen-checks.ts";

/** Six phrases of the frozen library, each with two short answers that sound different. */
export const askedIds = [
  "where-toilet",
  "takeaway",
  "check-bill",
  "pay-cash",
  "learning-thai",
  "split-bill",
];

export interface MountedAnswers {
  audio: FakeAudioPlayer;
  motion: FakeRideMotion;
  missed: MissedStore;
  routes: MountedRoutes;
}

export interface MountAnswersOptions {
  onStage?: boolean;
  source?: Pick<AnswerSource, "met" | "starters">;
  memory?: StageMemory;
  missed?: MissedStore;
  /** Without it the questions come in the order of their phrases. */
  random?: () => number;
  motion?: FakeRideMotion;
}

/** Opens Listen to answers over a page that stands for Phrases. */
export function mountAnswers({
  onStage = false,
  source = { met: cardsOf(askedIds), starters: [] },
  memory = createStageMemory(),
  missed = createMissedStore(emptyDevice),
  random = () => 0.5,
  motion = new FakeRideMotion(),
}: MountAnswersOptions = {}): MountedAnswers {
  const audio = new FakeAudioPlayer();
  const routes = mountPaths({
    initialPath: "/answers",
    routes: [
      { path: "/phrases", component: () => <p>Phrases</p> },
      {
        path: "/answers",
        component: () => (
          <AnswerDrill
            source={source}
            ownVoice="male"
            random={random}
            audio={audio}
            exit={toPhrases}
            memory={memory}
            missed={missed}
            onStage={onStage}
            motion={motion}
          />
        ),
      },
    ],
  });
  return { audio, motion, missed, routes };
}

export function cardsOf(ids: readonly string[]): readonly TopicPhrase[] {
  return ids.map((id) => {
    const card = frozenPack.phrases.find((phrase) => phrase.id === id);
    if (card === undefined) throw new Error(`the frozen library has no ${id}`);
    return card;
  });
}

export function play() {
  return page.getByRole("button", { name: /^Play the answer, (fe)?male voice$/ });
}

export function next() {
  return page.getByRole("button", { name: "Next" });
}

export function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

export function choice(name: string) {
  return page.getByRole("button", { name, exact: true });
}

export function choices(): Element[] {
  return [...document.querySelectorAll("[data-result]")];
}

export function choiceStates(): (string | null)[] {
  return choices().map((one) => one.getAttribute("data-result"));
}

export function choiceNames(): string[] {
  return choices().map((one) => one.getAttribute("aria-label") ?? "");
}

/** What the clip that played last means. */
export function heardMeaning({ started }: FakeAudioPlayer): string {
  const url = started.at(-1);
  const reply = frozenPack.phrases
    .flatMap(({ replyVariants }) => replyVariants)
    .find(({ lines }) => lines.female.clip?.url === url || lines.male.clip?.url === url);
  if (reply === undefined) throw new Error(`no answer has the clip ${url}`);
  return reply.meaning;
}

/** Hears the open answer to its end, after a tap on Play where it waits for one, and returns what it means. */
export async function hear({ audio, motion }: MountedAnswers): Promise<string> {
  await expect.element(play()).toBeVisible();
  motion.advance();
  motion.advance(700);
  if (page.getByText(howItWorks).elements().length > 0) await pressButton(play());
  await expect.element(play()).toHaveAttribute("aria-pressed", "true");
  audio.finish();
  await expect.poll(choiceStates).toEqual(["live", "live", "live"]);
  return heardMeaning(audio);
}

/** Hears the open answer and picks its meaning, or another one, and returns the meaning. */
export async function answer(mounted: MountedAnswers, isWrong = false): Promise<string> {
  const meaning = await hear(mounted);
  const other = choiceNames().find((name) => name !== meaning) ?? "";
  await pressButton(choice(isWrong ? other : meaning));
  await expect.element(next()).toBeVisible();
  return meaning;
}

/** Answers a round of `count`, with a wrong pick at each place in `wrong`, up to its end. */
export async function finishRound(
  mounted: MountedAnswers,
  count: number,
  wrong: ReadonlySet<number> = new Set(),
): Promise<string[]> {
  const meanings: string[] = [];
  for (let index = 0; index < count; index += 1) {
    await expect.element(page.getByText(`${index + 1} of ${count}`)).toBeVisible();
    meanings.push(await answer(mounted, wrong.has(index)));
    await pressButton(next());
  }
  return meanings;
}

function emptyDevice() {
  const kept = new Map<string, string>();
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
  };
}

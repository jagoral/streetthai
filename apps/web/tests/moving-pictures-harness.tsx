import {
  hasBothVoices,
  parseStudioPack,
  type ContentCatalog,
  type StudioPack,
  type VerbUse,
} from "@streetthai/content";
import { afterEach, beforeEach, expect } from "vitest";
import { cdp, page } from "vitest/browser";
import frozenActions from "../../../src/content/fixtures/everyday-actions.json";
import frozenHobbies from "../../../src/content/fixtures/hobby-words.json";
import frozenPairs from "../../../src/content/fixtures/opposites.json";
import frozenSet from "../../../src/content/fixtures/size-weight-age-speed.json";
import frozenPlaces from "../../../src/content/fixtures/where-things-are.json";
import { everydayActions } from "../src/features/words/moving/everyday-actions.tsx";
import { hobbies } from "../src/features/words/moving/hobbies.tsx";
import { type MovingPictures } from "../src/features/words/moving/moving-pictures.ts";
import { nearCheapQuietStrong } from "../src/features/words/moving/near-cheap-quiet-strong.tsx";
import { sizeWeightAgeSpeed } from "../src/features/words/moving/size-weight-age-speed.tsx";
import { whereThingsAre } from "../src/features/words/moving/where-things-are.tsx";
import { browserMotion, type RideMotion } from "../src/ride/ride-motion.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { framesPassed } from "./screen-checks.ts";
import { catalogOf, wordSetPacks } from "./word-set-library.ts";
import { resetZoom } from "./zoom-text.ts";

export const setId = "size-weight-age-speed";
export const actionsId = "everyday-actions";
export const placesId = "where-things-are";
export const pairsId = "opposites";
export const hobbiesId = "free-time-activities";
/** The sets as the checked library had them between 26 and 29 December 2026. */
export const content: ContentCatalog = {
  ...catalogOf([
    ...wordSetPacks,
    endingOn(parseStudioPack(frozenSet), "see-you-at-seven"),
    endingOn(parseStudioPack(frozenActions), "see-you-at-seven"),
    endingOn(parseStudioPack(frozenPlaces), "see-you-at-seven"),
    endingOn(parseStudioPack(frozenPairs), "see-you-at-seven"),
    endingOn(parseStudioPack(frozenHobbies), "see-you-at-seven"),
  ]),
  getVerbUses: () => Promise.resolve([]),
};
export const { wordSets: wholeSets } = await content.loadLists();
export const drawnSets = new Map([
  [setId, sizeWeightAgeSpeed],
  [actionsId, everydayActions],
  [placesId, whereThingsAre],
  [pairsId, nearCheapQuietStrong],
  [hobbiesId, hobbies],
]);
/** Three lines for "go", "work" and "wait", with the sound of other words. */
export const uses: readonly VerbUse[] = parseStudioPack(frozenActions)
  .words.filter(hasBothVoices)
  .slice(2, 5)
  .map(({ lines: said }, index) => ({
    id: `use-${index}`,
    meaning: ["What do you do?", "I work online", "What did you do before?"][index] ?? "",
    isAnswer: false,
    verbAt: 0,
    verbLength: 1,
    lines: said,
  }));
export const withUses: ContentCatalog = {
  ...content,
  getVerbUses: (id) =>
    Promise.resolve(["word-do-go", "word-do-work", "word-do-wait"].includes(id) ? uses : []),
};
/** Counts the wait for the voice: 100 ms with each frame, and never past `until`. */
export const clock = { now: 0, until: Infinity };
export const steppedMotion: RideMotion = {
  reduced: browserMotion.reduced,
  nextFrame: (draw) =>
    browserMotion.nextFrame(() => {
      clock.now = Math.min(clock.now + 100, clock.until);
      draw(clock.now);
    }),
};
export const pictures: MovingPictures = {
  has: (id) => drawnSets.has(id),
  load: (id) => {
    const set = drawnSets.get(id);
    return Promise.resolve(set && { ...set, motion: steppedMotion });
  },
};

/** The page of these tests. Call it once per test file, with a name of its own. */
export function useMovingPictures(name: string): void {
  useAppPage(name, [390, 844]);
  beforeEach(async () => {
    Object.assign(clock, { now: 0, until: Infinity });
    localStorage.removeItem(englishFirstKey);
    await resetZoom();
  });
  afterEach(() => setMotion("reduce"));
}

export function wordsIn(id: string) {
  return wholeSets.filter((set) => set.id === id).flatMap(({ words }) => words);
}

/** The phrase that the set ends on in the library is not in the small one. */
export function endingOn(pack: StudioPack, endsOn: string): StudioPack {
  return pack.wordSet === undefined ? pack : { ...pack, wordSet: { ...pack.wordSet, endsOn } };
}

export function lines(): readonly (string | null)[] {
  return [...document.querySelectorAll('[data-slot="verb-use"] button')].map((one) =>
    one.getAttribute("aria-label"),
  );
}

export function line(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)}`) });
}

export function clipOfUse(at: number): string | undefined {
  return uses[at]?.lines.male.clip?.url;
}

export const picture = '[data-slot="moving-picture"]';
export const englishFirstKey = "streetthai.english-first.v1";

export async function open(setup: AppSetup = {}, id: string = setId): Promise<MountedApp> {
  const app = await mountApp(`/phrases/words/${id}`, {
    content,
    movingPictures: pictures,
    signedInAs: learner,
    serve: (server) => server.passUntil(daysAfter(30)),
    ...setup,
  });
  await expect.element(word(wordsIn(id)[0]?.meaning ?? "")).toBeVisible();
  await framesPassed();
  return app;
}

/** The voice comes to the end of the word. */
export async function say({ audio }: Pick<MountedApp, "audio">, meaning: string): Promise<void> {
  audio.finish();
  await expect.element(word(meaning)).not.toHaveAttribute("aria-current");
}

/** One tap, and its voice to the end. */
export async function hear(app: MountedApp, meaning: string, { taps = 1 } = {}): Promise<void> {
  const clips = app.audio.started.length;
  if (taps > 0) await word(meaning).click();
  await expect.poll(() => app.audio.started.length).toBe(clips + 1);
  await say(app, meaning);
}

export function word(meaning: string) {
  return page.getByRole("button", { name: new RegExp(`^${RegExp.escape(meaning)},`) });
}

export function stage() {
  return page.getByRole("dialog");
}

export function stageWord() {
  return stage().getByRole("button", { name: /, / });
}

export function wordNumber(at: number, of = wordsIn(setId).length) {
  return stage().getByText(`${at} of ${of}`, { exact: true });
}

export function yourTurn() {
  return stage().getByText("Your turn: say it");
}

export function arrow(name: string) {
  return stage().getByRole("button", { name });
}

export function playAll() {
  return page.getByRole("button", { name: "Play all words", exact: true });
}

export function rowOf(meaning: string): Element {
  const row = word(meaning).element().closest('[data-slot="word-row"]');
  if (row === null) throw new Error(`no row for ${meaning}`);
  return row;
}

/** A click of the browser tools scrolls the row to a place of its own first. */
export function clickWithoutScroll(row: Element): void {
  row.querySelector("button")?.click();
}

export function shown(): readonly Element[] {
  return [...document.querySelectorAll(picture)];
}

export function step(): string | null | undefined {
  return document.querySelector(picture)?.getAttribute("data-step");
}

export function next(): string | null | undefined {
  return document.querySelector(picture)?.getAttribute("data-next");
}

/** What of the picture moves now, or of another part of the page, apart from fading. */
export function movements(part = document.querySelector(picture)): readonly string[] {
  return (part?.getAnimations({ subtree: true }) ?? []).flatMap((one) =>
    one instanceof CSSTransition && one.transitionProperty === "opacity" ? [] : [one.id || "moves"],
  );
}

/** Takes every movement to its end. One without an end throws. */
export function finishMovements(): void {
  for (const one of document.querySelector(picture)?.getAnimations({ subtree: true }) ?? []) {
    one.finish();
  }
}

/** The movements that make room for an open row. A click waits until its row stands still. */
export function slides(): readonly Animation[] {
  return document.getAnimations().filter(({ effect }) => effect?.getTiming().duration === 300);
}

export async function setMotion(value: "reduce" | "no-preference"): Promise<void> {
  await cdp().send("Emulation.setEmulatedMedia", {
    features: [{ name: "prefers-reduced-motion", value }],
  });
}

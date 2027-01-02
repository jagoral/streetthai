import type { PhraseLine, TopicPhrase } from "@streetthai/content";
import { afterEach, expect } from "vitest";
import { page } from "vitest/browser";
import type { RideMotion } from "../src/ride/ride-motion.ts";
import { where } from "../src/features/three-places/where.ts";
import { mountApp, useAppPage, type AppSetup, type MountedApp } from "./app-harness.tsx";
import {
  clearPage,
  expectPhase,
  slot,
  startLeaving as leave,
  startRiding as ride,
  type Playing,
} from "./ball-ride-harness.tsx";
import type { FakeAudioPlayer } from "./fake-audio-player.ts";
import { FakeRideMotion } from "./fake-ride-motion.ts";
import { pageReady } from "./page-changed.ts";
import { withPass } from "./places-device.ts";
import type { PageSize } from "./screen-checks.ts";

/** Gives each test an empty device of this size, and sets the text back after it. Call it once per file. */
export function useRideOnPage(name: string, size: PageSize = [360, 740]): void {
  useAppPage(name, size);
  afterEach(clearPage);
}

export interface RideOnPage<Motion extends RideMotion> {
  readonly app: MountedApp;
  readonly audio: FakeAudioPlayer;
  readonly motion: Motion;
  readonly line: PhraseLine;
  /** Puts another phrase on the open page, as a swipe does, and returns its line. */
  readonly change: (card: TopicPhrase) => Promise<PhraseLine>;
}

/** Opens the page of a phrase of the frozen library. The ball moves only when the test moves it. */
export function mountCard(card: TopicPhrase): Promise<RideOnPage<FakeRideMotion>>;
export function mountCard<Motion extends RideMotion>(
  card: TopicPhrase,
  motion: Motion,
  setup?: AppSetup,
): Promise<RideOnPage<Motion>>;
export async function mountCard(
  card: TopicPhrase,
  motion: RideMotion = new FakeRideMotion(),
  setup: AppSetup = {},
): Promise<RideOnPage<RideMotion>> {
  const app = await mountApp(addressOf(card), { ...withPass, rideMotion: motion, ...setup });
  await lineIsThere(card);
  const change = async (next: TopicPhrase) => {
    await app.router.navigate({ to: where.phrase, params: { id: next.id }, replace: true });
    await lineIsThere(next);
    return next.lines.male;
  };
  return { app, audio: app.audio, motion, line: card.lines.male, change };
}

/** Play of the open line, which has the place of the thumb. An answer has a Play of its own. */
export function play() {
  return page.elementLocator(slot("screen-footer")).getByRole("button", { name: /^Play/ });
}

export function playButton(): HTMLButtonElement {
  const button = play().element();
  if (!(button instanceof HTMLButtonElement)) throw new Error("Play is not a button");
  return button;
}

export function startLeaving(playing: Playing): Promise<void> {
  return leave({ ...playing, tap: () => play().click() });
}

export function startRiding(playing: Playing): Promise<void> {
  return ride({ ...playing, tap: () => play().click() });
}

function addressOf({ id }: TopicPhrase): string {
  return where.phrase.replace("$id", id);
}

async function lineIsThere({ meaning, lines: { male } }: TopicPhrase): Promise<void> {
  const isThere = () =>
    ofOpenPhrase("h1").some((title) => title.textContent === meaning) &&
    ofOpenPhrase('[data-slot="large-words"] [data-tone]').length === male.syllables.length;
  await pageReady(isThere);
  await expect.poll(isThere, { interval: 4 }).toBe(true);
  if (male.clip !== undefined) await expectPhase("home");
}

/** Without the phrases beside it, which wait for a swipe. */
function ofOpenPhrase(selector: string): readonly Element[] {
  return [...document.querySelectorAll(selector)].filter((one) => one.closest("[inert]") === null);
}

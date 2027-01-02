import { momentNow, type Moment } from "@streetthai/talk";
import { expect } from "vitest";
import { nameOf, type OpenTalk } from "./talk-page-harness.tsx";

/** One screen that somebody saw, as they saw it. */
export interface ScreenSeen {
  readonly words: string;
  readonly kind: string;
  readonly place: string;
  /** Which part of the visit it belongs to. */
  readonly beat: string;
  /** What they tapped there. */
  readonly tap: string;
  readonly moment: Moment | undefined;
}

/** Chooses one of the buttons by its place. The first one goes on with the talk. */
export type Hand = (names: readonly string[]) => number;

export const goesOn: Hand = () => 0;

/**
 * Walks to "Done for now" as a person does: reads, and taps what stands there. Each screen has to have words, and one
 * thing at least that can be tapped once every voice is over.
 */
export function walkToTheEnd(
  page: OpenTalk,
  hand: Hand = goesOn,
  look?: () => void,
): Promise<readonly ScreenSeen[]> {
  return walk(page, () => false, hand, look);
}

/** Walks on until the words of a screen and its buttons fit, and taps nothing there. */
export async function walkTo(
  page: OpenTalk,
  isThere: (words: string, names: readonly string[]) => boolean,
): Promise<readonly ScreenSeen[]> {
  const seen = await walk(page, isThere, goesOn);
  expect(isThere(wordsOfScreen(page), waysOn(page).map(nameOf)), "the screen came").toBe(true);
  return seen;
}

/** How many clips and single words have sounded. */
function soundsOf({ audio }: OpenTalk): number {
  return audio.started.length + audio.parts.length;
}

/** A word that the Learner wrote, which nobody recorded. */
function isOwnWord(moment: Moment | undefined): boolean {
  return moment?.kind === "say-after" && moment.ownWord !== undefined;
}

async function walk(
  page: OpenTalk,
  isThere: (words: string, names: readonly string[]) => boolean,
  hand: Hand,
  look: () => void = () => {},
): Promise<readonly ScreenSeen[]> {
  const seen: ScreenSeen[] = [];
  for (;;) {
    await page.settle();
    const moment = momentNow(page.talk.store.read());
    const words = wordsOfScreen(page);
    const names = waysOn(page).map(nameOf);
    const where = `${seen.length + 1}. ${moment?.kind} "${words}"`;
    expect(words.length, `${where} has words`).toBeGreaterThan(3);
    expect(names, `${where} leads on`).not.toEqual([]);
    expect(page.container.contains(document.activeElement), `${where} has the focus`).toBe(true);
    if (isThere(words, names) || moment?.kind === "done") return seen;
    if (seen.length > 200) throw new EndlessTalkError(seen);
    const tap = names[hand(names) % names.length] ?? "";
    const { kind = "none", place = "none", beat = "none" } = moment ?? {};
    seen.push({ words, kind, place, beat, tap, moment });
    look();
    if (!tap.startsWith("Speak")) {
      await page.press(tap);
      continue;
    }
    const before = soundsOf(page);
    await page.speak();
    if (!isOwnWord(moment) && !page.talk.switches.soundOff.isOn())
      expect(soundsOf(page), `${where} is heard`).toBeGreaterThan(before);
  }
}

/** The buttons that move the talk on, the wide or the round one first. */
export function waysOn(page: OpenTalk): readonly HTMLButtonElement[] {
  const buttons = page.buttons().filter((one) => !notOn.has(nameOf(one)));
  const foot = buttons.filter(inFoot);
  const ground = buttons.filter((one) => !inFoot(one));
  const speak = foot.filter((one) => /^(Speak|Done$)/.test(nameOf(one)));
  return [...speak, ...foot.filter((one) => !speak.includes(one)), ...ground];
}

function inFoot(one: Element): boolean {
  return one.closest('[data-slot="talk-foot"]') !== null;
}

/** The words of the middle and of the foot, as they stand there. */
export function wordsOfScreen({ container }: OpenTalk): string {
  return [...container.querySelectorAll<HTMLElement>('[data-slot="talk-middle"]')]
    .map((one) => one.innerText)
    .join(" ")
    .replaceAll(/\s+/g, " ")
    .trim();
}

/** Ways that lead out of the talk, or only say something once more. */
const notOn: ReadonlySet<string> = new Set([
  "Leave the talk",
  "Sound",
  "Sound off",
  "Play",
  "Slower, please",
  "Slower",
  "In English",
  "Hear the polite word",
  "Close",
]);

class EndlessTalkError extends Error {
  constructor(seen: readonly ScreenSeen[]) {
    super(
      `The talk does not end: ${seen
        .slice(-6)
        .map(({ words }) => words)
        .join(" / ")}`,
    );
    this.name = "EndlessTalkError";
  }
}

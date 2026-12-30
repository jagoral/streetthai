import { findAll } from "./film-error.ts";
import type { StopName } from "./times.ts";
import type { Voice } from "./voice.ts";
import type { Wardrobe } from "./wardrobe.ts";

export interface Talk {
  press(line: HTMLElement): void;
  say(line: HTMLElement): void;
  answer(): void;
  arrive(stop: StopName): void;
  leave(): void;
  turnSound(isOn: boolean): void;
  end(): void;
}

export interface TalkOptions {
  readonly page: HTMLElement;
  readonly voice: Voice;
  readonly wardrobe: Wardrobe;
  /** What a visitor who comes back had chosen. The scene where they left then does not speak by itself. */
  readonly isSoundOn?: boolean | undefined;
  onSound(isOn: boolean): void;
  onTrouble(hasTrouble: boolean): void;
  later?(run: () => void, milliseconds: number): ReturnType<typeof setTimeout>;
}

export function createTalk(options: TalkOptions): Talk {
  const { page, voice, wardrobe, onSound, onTrouble, later = setTimeout } = options;
  let isOn = options.isSoundOn;
  let isBack = isOn !== undefined;
  let here: StopName | undefined;
  let turn = 0;
  let hasJustBegun = false;
  let waiting: ReturnType<typeof setTimeout> | undefined;
  const heard = new Set<string>();

  function setSound(next: boolean): void {
    if (isOn === next) return;
    isOn = next;
    onSound(next);
    invite();
  }

  function invite(): void {
    const inviting = isOn === true || here === undefined ? [] : linesAt(here).slice(0, 1);
    for (const place of findAll<HTMLElement>(page, sayable))
      wardrobe.toggle(
        place,
        "invites",
        inviting.some((line) => place.contains(line) && !heard.has(nameOf(line))),
      );
  }

  function linesAt(stop: StopName): readonly HTMLElement[] {
    return (linesOfScenes[stop] ?? []).flatMap((selector) => findAll<HTMLElement>(page, selector));
  }

  async function sayAll(lines: readonly HTMLElement[]): Promise<void> {
    clearTimeout(waiting);
    const own = ++turn;
    onTrouble(false);
    for (const [index, line] of lines.entries()) {
      if (index > 0)
        await new Promise<void>((next) => (waiting = later(() => next(), betweenLines)));
      if (own !== turn) return;
      heard.add(nameOf(line));
      invite();
      const outcome = await voice.say(line);
      if (outcome === "failed") heard.delete(nameOf(line));
      if (own !== turn) return;
      if (outcome === "failed") onTrouble(true);
      if (outcome !== "heard") return;
    }
  }

  function ignoreNextTap(milliseconds: number): void {
    hasJustBegun = true;
    later(() => (hasJustBegun = false), milliseconds);
  }

  function sayWith(line: HTMLElement): void {
    if (isOn === undefined) setSound(true);
    const atDoor = linesAt("door");
    void sayAll(atDoor[0] === line ? atDoor : [line]);
  }

  return {
    press(line) {
      if (voice.said?.line === line) {
        if (hasJustBegun) return;
        turn += 1;
        return voice.stop();
      }
      sayWith(line);
      ignoreNextTap(doubleTap);
    },
    say(line) {
      if (isOn !== false && voice.said?.line !== line) sayWith(line);
    },
    answer() {
      if (isOn === undefined) setSound(true);
      if (isOn === true) void sayAll(linesAt("door"));
    },
    arrive(stop) {
      here = stop;
      const lines = linesAt(stop);
      if (isBack) for (const line of lines) heard.add(nameOf(line));
      isBack = false;
      invite();
      if (isOn !== true || lines.every((line) => heard.has(nameOf(line)))) return;
      clearTimeout(waiting);
      const own = ++turn;
      waiting = later(() => {
        if (own !== turn) return;
        ignoreNextTap(tapOnItsWay);
        void sayAll(lines);
      }, afterArrival);
    },
    leave() {
      clearTimeout(waiting);
      onTrouble(false);
      here = undefined;
      turn += 1;
    },
    turnSound(next) {
      setSound(next);
      turn += 1;
      if (!next) return voice.stop();
      const lines = here === undefined ? [] : linesAt(here);
      if (lines.length > 0) void sayAll(lines);
    },
    end() {
      clearTimeout(waiting);
      turn += 1;
      voice.stop();
    },
  };
}

const sayable = ".say, .over-picture, .pick";
const afterArrival = 260;
const betweenLines = 320;
const tapOnItsWay = 500;
const doubleTap = 300;

function nameOf(line: HTMLElement): string {
  return `${line.closest(".scene")?.id} ${line.dataset["line"]}`;
}

const shownAnswer = ".answers > .say:not(.is-out) .tone-line";

export const chosenTopic = "#street-topic .topic-card:not(.is-out) .tone-line";

const linesOfScenes: Partial<Readonly<Record<StopName, readonly string[]>>> = {
  glass: ["#street-glass .tone-line"],
  app: ['#street-app [data-line="order"]'],
  stall: ["#street-stall .tone-line"],
  ride: ["#street-road .tone-line"],
  driver: ["#street-driver .tone-line"],
  far: ['#street-tone [data-line="far"]'],
  near: ['#street-tone [data-line="near"]'],
  door: [
    `#street-door li:nth-child(1) ${shownAnswer}`,
    `#street-door li:nth-child(2) ${shownAnswer}`,
  ],
  lights: [chosenTopic],
  roof: [chosenTopic],
  "last-light": [chosenTopic],
};

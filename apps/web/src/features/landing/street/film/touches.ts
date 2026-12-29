import type { Clock } from "./clock.ts";
import type { Face } from "./faces.ts";
import { find } from "./film-error.ts";
import type { Lamps } from "./lamps.ts";
import { clamp } from "./numbers.ts";
import { shownAnswer } from "./scenes/door-scene.ts";
import type { Studio } from "./studio.ts";
import { teaUnder } from "./tea.ts";

export interface TouchOptions {
  readonly page: HTMLElement;
  readonly clock: Clock;
  readonly signal: AbortSignal;
  getStudio(): Studio;
  getLamps(): Lamps;
  clink(): void;
}

export function listenToTouches(options: TouchOptions): void {
  const { page, clock, signal, getStudio, getLamps, clink } = options;
  const world = find(page, "#street-world");
  const bulbs = find<HTMLElement>(page, "#street-bulbs");
  const passive = { passive: true, signal };

  world.addEventListener(
    "click",
    ({ target, clientX }) => {
      if (!(target instanceof Element)) return;
      const { tea, voice, times } = getStudio();
      const cube = target.closest<SVGElement>("[data-cube]")?.dataset["cube"];
      if (cube !== undefined) {
        tea.knock(Number(cube), 1.25);
        if (voice.said === undefined) clink();
      } else if (target.closest("[data-tea]") !== null) {
        tea.touch(teaUnder(find<SVGGraphicsElement>(world, "#street-cup"), clientX));
      } else {
        const who = whoIs(target);
        if (who === undefined) return;
        if (who !== "road") poke(getStudio(), who);
        const isEnd = clock.now > times.moments.lights[1];
        const line = page.querySelector<HTMLElement>((isEnd ? linesAtHome : linesOnTheWay)[who]);
        if (line !== null) voice.hear(line);
      }
      clock.wake();
    },
    { signal },
  );

  world.addEventListener(
    "pointerover",
    ({ target, pointerType }) => {
      if (pointerType !== "mouse" || !(target instanceof Element)) return;
      const { tea, isStill } = getStudio();
      const cube = target.closest<SVGElement>("[data-cube]")?.dataset["cube"];
      if (cube === undefined || isStill) return;
      tea.knock(Number(cube), 0.5);
      clock.wake();
    },
    passive,
  );

  const nameBulb = (target: EventTarget | null, force: number) => {
    if (!(target instanceof Element)) return;
    const at = target.closest<HTMLElement>(".bulb")?.dataset["at"];
    if (at === undefined) return;
    getLamps().name(Number(at));
    if (getStudio().isStill) return;
    getLamps().push(Number(at), force);
    clock.wake();
  };
  bulbs.addEventListener("click", ({ target }) => nameBulb(target, 190), { signal });
  bulbs.addEventListener(
    "pointerover",
    ({ target, pointerType }) => {
      if (pointerType === "mouse") nameBulb(target, 70);
    },
    passive,
  );

  let before: number | undefined;
  window.addEventListener(
    "pointermove",
    ({ clientX, clientY, pointerType }) => {
      const { isStill, room, tea } = getStudio();
      if (isStill) return;
      look(getStudio(), clock.now, { left: clientX, top: clientY });
      clock.wake();
      if (clock.now > 0.9 || pointerType !== "mouse") return;
      const by = clientX - (before ?? clientX);
      before = clientX;
      if (Math.abs(clientY - room.seaTop) >= 46 * room.unit || Math.abs(by) <= 2) return;
      tea.push(100 + (clientX - room.width / 2) / room.glassZoom, clamp(by * 0.05, -2.2, 2.2));
    },
    passive,
  );

  if (!tiltsFreely()) return;
  window.addEventListener(
    "deviceorientation",
    ({ gamma }) => {
      const { isStill, visitor } = getStudio();
      if (isStill || clock.now > 1.3 || gamma === null) return;
      const tilt = clamp(gamma / 90, -0.5, 0.5) * -0.16;
      if (Math.abs(tilt - visitor.tilt) <= 0.002) return;
      visitor.tilt = tilt;
      clock.wake();
    },
    passive,
  );
}

type Touched = Face | "road";

const things: Readonly<Record<Touched, string>> = {
  cat: "#street-cat, #street-night-cat",
  dog: "#street-dog, #street-night-tuk-body",
  bee: "#street-bee, #street-night-bee",
  road: "#street-road-line, .word-up",
};

const linesOnTheWay: Readonly<Record<Touched, string>> = {
  cat: "#street-stall .tone-line",
  dog: "#street-driver .tone-line",
  bee: `#street-door li:nth-child(2) ${shownAnswer}`,
  road: "#street-road .tone-line",
};

const linesAtHome: Readonly<Record<Touched, string>> = {
  cat: '#street-end [data-line="percent"]',
  dog: '#street-end [data-line="ahead"]',
  bee: '#street-end [data-line="come"]',
  road: "#street-road .tone-line",
};

function whoIs(target: Element): Touched | undefined {
  return (["cat", "dog", "bee", "road"] as const).find(
    (who) => target.closest(things[who]) !== null,
  );
}

function poke({ faces, springs, isStill }: Studio, face: Face): void {
  if (isStill) return;
  faces.blink(face);
  if (face === "cat") springs.catRightEar.speed += 190;
  if (face === "dog") springs.dogEar.speed += 420;
  if (face !== "bee") return;
  springs.beeLeftEar.speed += 190;
  springs.beeRightEar.speed -= 120;
}

interface Hand {
  readonly left: number;
  readonly top: number;
}

function look({ faces, times, springs, room }: Studio, now: number, hand: Hand): void {
  const { load, far, end } = times.moments;
  const seer = now < load + 0.2 ? "cat" : now < far[0] ? "dog" : now < end - 0.4 ? "bee" : "house";
  const { x, y, width, height } = faces.lookingFrom(seer).getBoundingClientRect();
  if (width === 0) return;
  const [across, down] = [hand.left - x - width / 2, hand.top - y - height / 2];
  const distance = Math.hypot(across, down) || 1;
  const reach = Math.min(1, distance / (room.height * 0.28)) / distance;
  springs.lookAcross.to = across * reach;
  springs.lookDown.to = down * reach;
}

function tiltsFreely(): boolean {
  return "DeviceOrientationEvent" in window && !("requestPermission" in DeviceOrientationEvent);
}

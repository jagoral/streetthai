import type { Face } from "./faces.ts";
import { find } from "./film-error.ts";
import type { Lamps } from "./lamps.ts";
import { clamp } from "./numbers.ts";
import type { Studio } from "./studio.ts";
import { teaUnder } from "./tea.ts";
import type { StopName } from "./times.ts";

export interface TouchOptions {
  readonly page: HTMLElement;
  readonly signal: AbortSignal;
  getStudio(): Studio;
  getLamps(): Lamps;
  getScene(): StopName | undefined;
  isSpeaking(): boolean;
  press(line: HTMLElement): void;
  clink(): void;
  wake(): void;
}

export function listenToTouches(options: TouchOptions): void {
  const { page, signal, getStudio, getLamps, getScene, isSpeaking, press, clink, wake } = options;
  const world = find<HTMLElement>(page, "#street-world");
  const bulbs = find<HTMLElement>(page, "#street-bulbs");
  const passive = { passive: true, signal };

  world.addEventListener(
    "click",
    ({ target, clientX }) => {
      if (!(target instanceof Element)) return;
      const { tea } = getStudio();
      const cube = target.closest<SVGElement>("[data-cube]")?.dataset["cube"];
      if (cube !== undefined) {
        tea.knock(Number(cube), 1.25);
        if (!isSpeaking()) clink();
      } else if (target.closest("[data-tea]") !== null) {
        tea.touch(teaUnder(find<SVGGraphicsElement>(world, "#street-cup"), clientX));
      } else {
        const who = whoIs(target);
        if (who === undefined) return;
        if (who !== "road") poke(getStudio(), who);
        const lines = getScene() === "end" ? linesAtHome : linesOnTheWay;
        const line = page.querySelector<HTMLElement>(lines[who]);
        if (line !== null) press(line);
      }
      wake();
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
      wake();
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
    wake();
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
      if (isStill || pointerType !== "mouse") return;
      const scene = getScene();
      look(getStudio(), scene, { left: clientX, top: clientY });
      wake();
      if (scene !== "glass") return;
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
      const { isStill, springs } = getStudio();
      if (isStill || getScene() !== "glass" || gamma === null) return;
      const tilt = clamp(gamma / 90, -0.5, 0.5) * -0.16;
      if (Math.abs(tilt - springs.tilt.to) <= 0.002) return;
      springs.tilt.to = tilt;
      wake();
    },
    passive,
  );
}

type Touched = Face | "road";

const things: Readonly<Record<Touched, string>> = {
  cat: '[data-id="street-cat"], [data-id="street-night-cat"]',
  dog: '[data-id="street-dog"], [data-id="street-night-tuk-body"]',
  bee: '[data-id="street-bee"], [data-id="street-night-bee"]',
  road: '[data-id="street-road-line"], .word-up',
};

const linesOnTheWay: Readonly<Record<Touched, string>> = {
  cat: "#street-stall .tone-line",
  dog: "#street-driver .tone-line",
  bee: "#street-door li:nth-child(2) .answers > .say:not(.is-out) .tone-line",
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

function look({ faces, springs, room }: Studio, scene: StopName | undefined, hand: Hand): void {
  const seer = scene === undefined ? undefined : seers[scene];
  const face = seer === undefined ? undefined : faces.lookingFrom(seer);
  if (face === undefined) return;
  const { x, y, width, height } = face.getBoundingClientRect();
  const [across, down] = [hand.left - x - width / 2, hand.top - y - height / 2];
  const distance = Math.hypot(across, down) || 1;
  const reach = Math.min(1, distance / (room.height * 0.28)) / distance;
  springs.lookAcross.to = across * reach;
  springs.lookDown.to = down * reach;
}

const seers: Partial<Readonly<Record<StopName, Face | "house">>> = {
  stall: "cat",
  driver: "dog",
  near: "bee",
  door: "bee",
  end: "house",
};

function tiltsFreely(): boolean {
  return "DeviceOrientationEvent" in window && !("requestPermission" in DeviceOrientationEvent);
}

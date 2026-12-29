import { iceCube, lipPath, teaPath, teaSurface } from "../tea-glass.ts";
import { find } from "./film-error.ts";
import type { FilmWindow } from "./film-window.ts";
import { float, iceUnder, letFall, swimTo, type Cube, type WordPlace } from "./ice.ts";
import { clamp } from "./numbers.ts";
import { setAttributeIfChanged, setTransform } from "./placing.ts";
import type { Spring } from "./springs.ts";
import type { VoiceTimes } from "./tone-stroke.ts";
import { createWaves } from "./waves.ts";

export interface Tea {
  putIce(words: readonly WordPlace[]): void;
  dropIce(height: number): void;
  push(x: number, force: number): void;
  touch(x: number): void;
  knock(cube: number, force: number): void;
  follow(now: number, times: VoiceTimes): void;
  rest(): void;
  run(seconds: number): boolean;
  draw(): void;
}

export interface TeaOptions {
  readonly room: FilmWindow;
  readonly cup: SVGElement;
  readonly copies: readonly SVGElement[];
  readonly tilt: Spring;
}

interface Knock {
  readonly cube: Cube;
  readonly turnDirection: number;
  readonly pushDirection: number;
  readonly force: number;
  left: number;
}

export function createTea({ room, cup, copies, tilt }: TeaOptions): Tea {
  const waves = createWaves();
  let ice: readonly Cube[] = [];
  let knocks: readonly Knock[] = [];
  let isOld = true;

  function drawIce(): void {
    for (const [part, isWet] of [
      ["dry", false],
      ["wet", true],
    ] as const)
      find(cup, `[data-ice="${part}"]`).innerHTML = ice
        .map(({ size, isDeep }, index) => {
          const look = isDeep && isWet ? ' opacity=".55"' : "";
          return `<g class="hit" data-cube="${index}"${look}>${isDeep && !isWet ? "" : iceCube(size, isWet)}</g>`;
        })
        .join("");
    isOld = true;
  }

  function drawCopies(): void {
    const drawn = ice.map(({ x, y, size, turned, isDeep }) => ({
      place: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turned})`,
      size,
      isDeep,
    }));
    for (const copy of copies)
      for (const [part, isWet] of [
        ["dry", false],
        ["wet", true],
      ] as const)
        find(copy, `[data-ice="${part}"]`).innerHTML = drawn
          .filter(({ isDeep }) => isWet || !isDeep)
          .map(({ place, size, isDeep }) => {
            const look = isDeep ? ' opacity=".55"' : "";
            return `<g transform="${place}"${look}>${iceCube(size, isWet)}</g>`;
          })
          .join("");
  }

  function push(x: number, force: number): void {
    waves.push(x, force);
  }

  return {
    putIce(words) {
      const places = iceUnder(words, room);
      if (places.length === ice.length) {
        for (const [index, cube] of ice.entries()) swimTo(cube, places[index] ?? cube);
      } else {
        ice = places;
        drawIce();
      }
      drawCopies();
      isOld = true;
    },
    dropIce(height) {
      for (const [index, cube] of ice.entries()) {
        cube.isFalling = true;
        letFall(cube, height + index * 16);
      }
    },
    push,
    touch(x) {
      push(x, 13);
      for (const cube of ice) {
        const near = 26 - Math.abs(cube.x - x);
        if (near <= 0) continue;
        cube.turning.speed += (cube.x < x ? -1 : 1) * near * 3;
        cube.down.speed += near * 0.5;
      }
    },
    knock(at, force) {
      const cube = ice[at];
      if (cube === undefined) return;
      const side = cube.turning.speed > 0 ? -1 : 1;
      cube.down.speed += 16 * force;
      cube.turning.speed += side * 130 * force;
      cube.aside.speed += side * 6 * force;
      push(cube.x, 9 * force);
      const [next] = ice
        .filter((other) => other !== cube && !other.isDeep)
        .toSorted((one, other) => Math.abs(one.x - cube.x) - Math.abs(other.x - cube.x));
      if (next !== undefined)
        knocks = [
          ...knocks,
          {
            cube: next,
            turnDirection: -side,
            pushDirection: Math.sign(next.x - cube.x),
            force,
            left: 0.07,
          },
        ];
    },
    follow(now, { starts, ends }) {
      for (const cube of ice) {
        if (cube.under === undefined) continue;
        const { first, last } = cube.under;
        const isSaid = now >= (starts[first] ?? 0) && now < (ends[last] ?? 0);
        if (isSaid && !cube.isDipped) push(cube.x, 5);
        cube.isDipped = isSaid;
      }
    },
    rest() {
      for (const cube of ice) cube.isDipped = false;
    },
    run(seconds) {
      for (const knock of knocks) knock.left -= seconds;
      for (const { cube, turnDirection, pushDirection, force } of knocks.filter(
        ({ left }) => left <= 0,
      )) {
        cube.turning.speed += turnDirection * 60 * force;
        cube.aside.speed += pushDirection * 5 * force;
        cube.down.speed += 5 * force;
      }
      knocks = knocks.filter(({ left }) => left > 0);
      for (const cube of ice)
        cube.down.to =
          (cube.isDipped ? cube.size * 0.34 : 0) +
          (cube.isDeep ? 0 : (waves.heightAt(cube.x) + tilt.at * (cube.x - 100)) * 0.85);
      const moves = ice.map((cube) => float(cube, seconds, () => push(cube.x, 9)));
      const isMoving = waves.run(seconds) || moves.includes(true) || knocks.length > 0;
      isOld ||= isMoving;
      return isMoving;
    },
    draw() {
      if (!isOld && Math.abs(tilt.at) <= 0.0005) return;
      isOld = false;
      const surface = teaSurface(tilt.at, waves.heights);
      setAttributeIfChanged(find(cup, '[data-part="tea"]'), "d", teaPath(surface));
      setAttributeIfChanged(find(cup, '[data-part="lip"]'), "d", lipPath(surface));
      for (const [index, { x, y, turned, down, turning, aside }] of ice.entries()) {
        const place = `translate(${(x + aside.at).toFixed(3)} ${(y + down.at).toFixed(3)}) rotate(${(turned + turning.at + tilt.at * 40).toFixed(2)})`;
        for (const drawn of cup.querySelectorAll(`[data-cube="${index}"]`))
          setTransform(drawn, place);
      }
    },
  };
}

export function teaUnder(cup: SVGGraphicsElement, left: number): number {
  const place = cup.getScreenCTM();
  return place === null ? 100 : clamp((left - place.e) / place.a, 60, 140);
}

import { surfacePointCount, wallsAt } from "../tea-glass.ts";
import { clamp, mix } from "./numbers.ts";
import { glassSea } from "./street-places.ts";

export interface Waves {
  readonly heights: Float32Array;
  push(x: number, force: number): void;
  heightAt(x: number): number;
  run(seconds: number): boolean;
}

export function createWaves(): Waves {
  const heights = new Float32Array(surfacePointCount);
  const speeds = new Float32Array(surfacePointCount);
  const last = surfacePointCount - 1;
  const [left, right] = wallsAt(glassSea);
  const at = (list: Float32Array, index: number) => list[clamp(index, 0, last)] ?? 0;
  const pointOf = (x: number) => ((x - left) / (right - left)) * last;
  let isMoving = false;

  return {
    heights,
    push(x, force) {
      const middle = pointOf(x);
      for (let index = 0; index <= last; index++)
        speeds[index] = at(speeds, index) + force * Math.exp(-((index - middle) ** 2) / 12);
      isMoving = true;
    },
    heightAt(x) {
      const place = clamp(pointOf(x), 0, last);
      const before = Math.floor(place);
      return mix(at(heights, before), at(heights, before + 1), place - before);
    },
    run(seconds) {
      if (!isMoving) return false;
      for (let index = 0; index <= last; index++) {
        const height = at(heights, index);
        const pull = at(heights, index - 1) + at(heights, index + 1) - 2 * height;
        const speed = at(speeds, index);
        speeds[index] = speed + (1100 * pull - 26 * height - 2.6 * speed) * seconds;
      }
      let sum = 0;
      for (let index = 0; index <= last; index++) {
        const speed = at(speeds, index);
        heights[index] = at(heights, index) + speed * seconds;
        sum += Math.abs(at(heights, index)) + Math.abs(speed) * 0.05;
      }
      isMoving = sum / surfacePointCount > 0.004;
      return isMoving;
    },
  };
}

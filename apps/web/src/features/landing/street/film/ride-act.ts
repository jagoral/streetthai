import { mix } from "./numbers.ts";
import { movedBy, type ActSpan, type Moved, type Plate, type Thing } from "./plates.ts";
import { vehicleSize, type Road } from "./road.ts";
import type { Shots } from "./shots.ts";
import type { VoiceTimes } from "./tone-stroke.ts";

export interface RideAct {
  drive(times: VoiceTimes): void;
  follow(seconds: number): void;
  rest(): void;
  finish(): void;
  goBack(): void;
}

export interface RideActOptions {
  readonly things: readonly Thing[];
  readonly plates: readonly Plate[];
  readonly act: ActSpan;
  readonly shots: Shots;
  readonly road: Road;
  readonly isStill: boolean;
}

export function createRideAct(options: RideActOptions): RideAct {
  const { things, plates, act, shots, road, isStill } = options;
  const acting = things
    .filter(({ hasAct }) => hasAct === true)
    .map((thing) => ({ thing, plates: plates.filter((plate) => plate.thing === thing.name) }));
  let running: readonly Animation[] = [];
  let driven: readonly Way[] = [];
  let length = 0;
  let isDriving = false;
  let isAtEnd = false;

  function play(way: readonly Way[], milliseconds: number): void {
    const before = running;
    length = isStill ? 1 : milliseconds;
    running = acting.flatMap(({ thing, plates: own }) => {
      const moves = way.map(({ at, time }) => ({ offset: at, ...movedBy(thing, act, time) }));
      const timing: KeyframeAnimationOptions = { duration: length, fill: "both" };
      return own.flatMap(({ holder, turner }) => [
        holder.animate(moves.map(shifted), timing),
        ...(moves.some(({ turn }) => Math.abs(turn) > 0.01)
          ? [turner.animate(moves.map(turned), timing)]
          : []),
      ]);
    });
    for (const animation of before) animation.cancel();
    driven = way;
  }

  function secondsNow(): number {
    return Number(running[0]?.currentTime ?? 0) / 1000;
  }

  function hurryTo(isEnd: boolean): void {
    if (isAtEnd === isEnd && !isDriving) return;
    const now = driven.length === 0 ? act.comes : timeAt(driven, (secondsNow() * 1000) / length);
    isDriving = false;
    isAtEnd = isEnd;
    play(evenWay(now, isEnd ? act.leaves : act.comes), isEnd ? 420 : 260);
  }

  function timeOfPlace(x: number): number {
    let [least, most] = [act.comes, act.leaves];
    for (let step = 0; step < 20; step++) {
      const middle = (least + most) / 2;
      if (shots.vehicleAt(middle) < x) least = middle;
      else most = middle;
    }
    return (least + most) / 2;
  }

  return {
    drive({ starts, ends }) {
      const last = ends.at(-1) ?? 1;
      const said = road.strokes.flatMap(({ start, width }, index) => [
        { at: starts[index] ?? 0, time: timeOfPlace(start - front) },
        { at: ends[index] ?? 0, time: timeOfPlace(start + width - front) },
      ]);
      const whole = last + parking / 1000;
      const points = [{ at: 0, time: act.comes }, ...said, { at: whole, time: act.leaves }];
      const way = Array.from({ length: 61 }, (_, step): Way => {
        const seconds = (step / 60) * whole;
        return { at: step / 60, time: softTimeAt(points, seconds) };
      });
      isDriving = true;
      isAtEnd = true;
      play(way, whole * 1000);
    },
    follow(seconds) {
      if (!isDriving || Math.abs(secondsNow() - seconds) < 0.06 || seconds * 1000 > length) return;
      for (const animation of running) animation.currentTime = seconds * 1000;
    },
    rest() {
      if (isDriving && secondsNow() * 1000 < length - parking - 50) hurryTo(false);
      isDriving = false;
    },
    finish: () => hurryTo(true),
    goBack: () => hurryTo(false),
  };
}

interface Way {
  readonly at: number;
  readonly time: number;
}

const front = 60 * vehicleSize;
const parking = 450;

function evenWay(from: number, to: number): readonly Way[] {
  return Array.from({ length: 31 }, (_, step) => ({
    at: step / 30,
    time: mix(from, to, step / 30),
  }));
}

function softTimeAt(points: readonly Way[], seconds: number): number {
  const reach = 0.09;
  const around = [-reach, -reach / 2, 0, reach / 2, reach].map((aside) =>
    timeAt(points, seconds + aside),
  );
  if (seconds <= 0) return points[0]?.time ?? 0;
  if (seconds >= (points.at(-1)?.at ?? 0)) return points.at(-1)?.time ?? 0;
  return around.reduce((sum, time) => sum + time, 0) / around.length;
}

function timeAt(points: readonly Way[], seconds: number): number {
  const next = points.findIndex(({ at }) => at >= seconds);
  const to = points[next === -1 ? points.length - 1 : next];
  const from = next > 0 ? points[next - 1] : to;
  if (from === undefined || to === undefined) return 0;
  const share = to.at === from.at ? 1 : (seconds - from.at) / (to.at - from.at);
  return mix(from.time, to.time, Math.min(1, Math.max(0, share)));
}

interface MovedAt extends Moved {
  readonly offset: number;
}

function shifted({ offset, x, y }: MovedAt): Keyframe {
  return { offset, transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px)` };
}

function turned({ offset, turn }: MovedAt): Keyframe {
  return { offset, transform: `rotate(${turn.toFixed(2)}deg)` };
}

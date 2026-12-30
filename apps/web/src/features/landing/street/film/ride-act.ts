import type { Plate, Thing } from "./plates.ts";
import type { RidePath } from "./ride-path.ts";
import { createRideWay, type RideWay, type Trips } from "./ride-way.ts";
import { rideInside } from "./travelling.ts";

export interface RideAct extends Omit<RideWay, "place" | "strength"> {
  draw(): void;
}

export interface RideActOptions {
  readonly things: readonly Thing[];
  readonly plates: readonly Plate[];
  readonly path: RidePath;
  readonly trips: Trips;
}

export function createRideAct({ things, plates, path, trips }: RideActOptions): RideAct {
  const way = createRideWay(path, trips);
  const actors = things.flatMap((thing) => {
    const actAt = thing.actAt?.bind(thing);
    if (actAt === undefined) return [];
    const from = actAt(path.first);
    const own = plates.filter((plate) => plate.thing === thing.name);
    return [{ own, movedTo: (place: number) => rideInside(from, actAt(place)) }];
  });
  let drawn: Pick<RideWay, "place" | "strength"> | undefined;
  return {
    get hasArrived() {
      return way.hasArrived;
    },
    get isLeft() {
      return way.isLeft;
    },
    pass: way.pass,
    wait: way.wait,
    hear: way.hear,
    rest: way.rest,
    run: way.run,
    settle: way.settle,
    draw() {
      const { place, strength } = way;
      if (drawn?.place === place && drawn.strength === strength) return;
      drawn = { place, strength };
      for (const { own, movedTo } of actors) {
        const { x, y, turn, scale } = movedTo(place);
        for (const { turner, sharpness } of own) {
          turner.style.opacity = strength === 1 ? "" : strength.toFixed(3);
          turner.style.transform = `translate(${(x * sharpness).toFixed(2)}px,${(y * sharpness).toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
        }
      }
    },
  };
}

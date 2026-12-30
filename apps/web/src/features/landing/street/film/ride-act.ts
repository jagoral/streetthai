import type { ActSpan, Plate, Thing } from "./plates.ts";
import { createRideWay, type RideWay, type Trips } from "./ride-way.ts";
import { rideInside } from "./travelling.ts";

export interface RideAct extends Omit<RideWay, "place"> {
  draw(): void;
}

export interface RideActOptions {
  readonly things: readonly Thing[];
  readonly plates: readonly Plate[];
  readonly act: ActSpan;
  readonly trips: Trips;
}

export function createRideAct({ things, plates, act, trips }: RideActOptions): RideAct {
  const way = createRideWay(act, trips);
  const actors = things.flatMap((thing) => {
    const actAt = thing.actAt?.bind(thing);
    if (actAt === undefined) return [];
    const from = actAt(act.first);
    const own = plates.filter((plate) => plate.thing === thing.name);
    return [{ own, movedTo: (place: number) => rideInside(from, actAt(place)) }];
  });
  let drawn: number | undefined;
  return {
    get hasArrived() {
      return way.hasArrived;
    },
    pass: way.pass,
    wait: way.wait,
    hear: way.hear,
    rest: way.rest,
    run: way.run,
    settle: way.settle,
    draw() {
      if (way.place === drawn) return;
      drawn = way.place;
      for (const { own, movedTo } of actors) {
        const { x, y, turn, scale } = movedTo(drawn);
        for (const { turner, sharpness } of own)
          turner.style.transform = `translate(${(x * sharpness).toFixed(2)}px,${(y * sharpness).toFixed(2)}px) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
      }
    },
  };
}

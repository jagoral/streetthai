import { glassRims, teaSurface } from "../tea-glass.ts";
import { appPlaceAt } from "./app-places.ts";
import type { Camera } from "./camera.ts";
import { landing, passed, soft, travelled } from "./numbers.ts";
import { hedgeRepeatWidth, hedgeRepeats } from "./pictures/hedge-picture.ts";
import { drawCup, type WorldParts } from "./pictures/world-picture.ts";
import type { Thing, ViewSize } from "./plates.ts";
import type { SceneMap } from "./scene-map.ts";
import type { Scenery } from "./scenery.ts";
import { sunAt } from "./sun.ts";
import type { StopName } from "./times.ts";
import type { Pose } from "./tracks.ts";
import { cupPose, vehiclePose, within } from "./travelling.ts";

export interface ThingsOptions {
  readonly scenery: Scenery;
  readonly map: SceneMap;
  readonly parts: WorldParts;
}

export interface Things {
  readonly behind: readonly Thing[];
  readonly inFront: readonly Thing[];
}

export function thingsOf({ scenery, map, parts }: ThingsOptions): Things {
  const { room, times, shots, road } = scenery;
  const { unit, isPhone, height, isLow } = room;
  const { app, stall, load, ride, driver, far, near, door, lights, last } = times.moments;
  const homeOf = (name: StopName) => map.scenes.findIndex((scene) => scene.name === name);
  const onStreet: PlaceAt = (time) =>
    time >= far[0] + 0.02 ? undefined : seenBy(shots.streetAt(time), room);
  const onHill: PlaceAt = (time) =>
    time <= ride[1] ? undefined : seenBy(shots.hillAt(time), room);
  const shown =
    (placeAt: PlaceAt, opacityAt: (time: number) => number): PlaceAt =>
    (time) => {
      const pose = placeAt(time);
      const opacity = opacityAt(time);
      return pose === undefined || opacity <= 0 ? undefined : { ...pose, opacity };
    };
  const isTalked = (time: number) =>
    passed(time, load + 0.1, load + 0.35) * (1 - passed(time, ride[1], ride[1] + 0.12));
  const isDay = (time: number) => (time < door[0] ? 1 : 0);
  const isDusk = (time: number) => (time < door[0] ? passed(time, far[1] + 0.1, near[0]) : 0);
  const isAway = driver[1] + 0.05;
  const { night } = shots;
  const atNight: PlaceAt = (time) => {
    const pose = onHill(time);
    if (pose === undefined) return undefined;
    return within(pose, {
      x: -night.houseX / night.unitsPerDayUnit,
      y: -night.houseY / night.unitsPerDayUnit,
      turn: 0,
      scale: 1 / night.unitsPerDayUnit,
    });
  };
  const wide = { x: -6400, y: -300, width: 14400, height: 6300 };
  const atHouse = { x: -200, y: -300, width: 520, height: 460 };
  const onVehicle: PlaceAt = (time) =>
    time < 2.28 || time >= isAway ? undefined : vehiclePose(scenery, time);
  const cup: PlaceAt = (time) => (time >= isAway ? undefined : cupPose(scenery, time));
  const atCart: PlaceAt = (time) => (time > ride[0] - 0.05 ? undefined : onStreet(time));
  const rightOfCart: PlaceAt = (time) => {
    const pose = atCart(time);
    if (pose === undefined) return undefined;
    const out = isPhone ? 0 : 130 * soft(passed(pose.scale / unit, 1.9, 3.5));
    return { ...pose, x: pose.x + out * pose.scale };
  };
  const uphill = (time: number): Pose | undefined => {
    const hill = shots.hillAt(time);
    const { isOn, x, y, size } = shots.uphillAt(time, hill);
    if (!isOn) return undefined;
    const turn = -7 * Math.sin(Math.PI * passed(time, driver[1] + 0.1, far[0]));
    return within(seenBy(hill, room), { x, y, turn, scale: size });
  };
  const cupBox = { x: 20, y: -180, width: 160, height: 380 };
  const changesShape = [app[1] + 0.12, app[1] + 0.34] as const;
  const appWay = {
    arrival: isPhone ? ([0.48, 0.96] as const) : ([0.54, 1.05] as const),
    leave: [app[1], stall[0] - 0.1] as const,
  };
  const pixel = unit / shots.streetAt(ride[0]).zoom;
  const wheels = [
    { name: "back", radius: 18, x: 38, y: 127 },
    { name: "front", radius: 15, x: 128, y: 130 },
  ];

  const behind: readonly Thing[] = [
    {
      name: "sun",
      markup: '<circle r="50" fill="#ffd83d"/>',
      box: { x: -50, y: -50, width: 100, height: 100 },
      placeAt: (time) => sunAt(scenery, time),
    },
    {
      name: "hill",
      markup: `<g style="--n:0%;--ink:#6f93c4">${parts.hill}</g>`,
      box: wide,
      placeAt: shown(onHill, isDay),
    },
    {
      name: "dusk-hill",
      markup: `<g style="--n:27%;--ink:#6f93c4">${parts.hill}</g>`,
      box: wide,
      placeAt: shown(onHill, isDusk),
    },
    {
      name: "uphill-vehicle",
      markup: `<g transform="translate(-38 -145)">${parts.vehicle}</g>`,
      box: { x: -40, y: -140, width: 170, height: 145 },
      placeAt: uphill,
    },
    {
      name: "house",
      home: homeOf("near"),
      markup: `<g id="street-day" style="--n:0%;--ink:#6f93c4;--pane:#a3b5d0">${parts.house}</g>`,
      box: atHouse,
      placeAt: shown(onHill, isDay),
    },
    {
      name: "dusk-house",
      markup: `<g style="--n:27%;--ink:#6f93c4;--pane:#ffd98a">${parts.house}</g>`,
      box: atHouse,
      placeAt: shown(onHill, isDusk),
    },
    {
      name: "night",
      home: homeOf("door"),
      markup: `<g id="street-night">${parts.night}</g>`,
      box: isPhone
        ? { x: -500, y: -600, width: 1400, height: 1500 }
        : { x: -900, y: -600, width: 3300, height: 1700 },
      placeAt: shown(atNight, (time) => soft(passed(time, near[1] + 0.04, door[0] - 0.02))),
    },
    ...(["stall", "vehicle"] as const).map((what) => ({
      name: `night-${what}`,
      home: homeOf("end"),
      markup: what === "stall" ? parts.nightStall : parts.nightVehicle,
      box: { x: -200, y: 0, width: 1900, height: 700 },
      placeAt(time: number) {
        const pose = atNight(time);
        if (pose === undefined || time < lights[1] + 0.02) return undefined;
        const comes =
          what === "stall"
            ? (isPhone ? 190 : 460) * (1 - landing(passed(time, lights[1] + 0.2, lights[1] + 0.85)))
            : (isPhone ? 330 : 1180) * (1 - landing(passed(time, lights[1] + 0.1, last - 0.1)));
        return { ...pose, x: pose.x - comes * pose.scale };
      },
    })),
    ...(isPhone
      ? [
          {
            name: "high-wall",
            markup: parts.highWall,
            box: { x: -140, y: -520, width: 390, height: 460 },
            placeAt: shown(
              onHill,
              (time) =>
                passed(time, door[0] - 0.24, door[0] - 0.06) *
                (1 - passed(time, door[1] + 0.05, door[1] + 0.25)),
            ),
          } satisfies Thing,
        ]
      : []),
    {
      name: "road-words",
      isFine: true,
      markup: parts.words,
      home: homeOf("ride"),
      hasAct: true,
      box: {
        x: road.start - 100,
        y: road.base - 1.3 * road.size,
        width: road.end - road.start + 300,
        height: 1.8 * road.size,
      },
      placeAt: shown(onStreet, isTalked),
    },
    {
      name: "ground",
      markup: parts.ground,
      hasAct: true,
      box: { x: -6000, y: -2000, width: 24000, height: 9000 },
      placeAt: onStreet,
    },
    {
      name: "road",
      home: homeOf("ride"),
      hasAct: true,
      markup: `${parts.roadLine}${isPhone ? parts.meanings(16 * pixel, 12 * pixel) : parts.meanings(18 * pixel, 10 * pixel)}${parts.pin}`,
      box: { x: road.start - 300, y: -1500, width: road.pin - road.start + 700, height: 2600 },
      placeAt: shown(onStreet, isTalked),
    },
    {
      name: "vehicle",
      home: homeOf("driver"),
      hasAct: true,
      markup: `<g transform="translate(-38 -145)">${parts.vehicle}</g>`,
      box: { x: -40, y: -140, width: 170, height: 146 },
      placeAt: onVehicle,
    },
    ...wheels.map(({ name, radius, x, y }) => ({
      name: `wheel-${name}`,
      hasAct: true,
      markup: parts.spokes,
      box: { x: -9, y: -9, width: 18, height: 18 },
      placeAt: (time: number) => {
        const pose = onVehicle(time);
        const spin = (shots.vehicleAt(time) / (radius * 4.2)) * 57.2958;
        return pose === undefined
          ? undefined
          : within(pose, { x: x - 38, y: y - 145, turn: spin, scale: 1 });
      },
    })),
    {
      name: "cart-post",
      markup: parts.cart.rightPost,
      box: { x: 860, y: -960, width: 40, height: 620 },
      placeAt: rightOfCart,
    },
    {
      name: "cart",
      home: homeOf("stall"),
      markup: parts.cart.stall,
      box: { x: -80, y: -1240, width: 1080, height: 1270 },
      placeAt: atCart,
    },
    {
      name: "cart-end",
      markup: parts.cart.rightEnd,
      box: { x: 540, y: -430, width: 440, height: 440 },
      placeAt: rightOfCart,
    },
    {
      name: "later-cup",
      hasAct: true,
      markup: cupArt(glassRims.wide),
      box: cupBox,
      placeAt: shown(cup, (time) =>
        isPhone ? passed(time, app[1] + 0.02, changesShape[0]) : time > stall[0] ? 1 : 0,
      ),
    },
    {
      name: "first-cup",
      home: homeOf("glass"),
      markup: `<g id="street-cup"><g id="street-cup-art">${cupArt(isPhone ? glassRims.tall : glassRims.wide)}</g></g>`,
      box: cupBox,
      placeAt: shown(cup, (time) =>
        isPhone ? 1 - passed(time, ...changesShape) : time < stall[0] + 0.01 ? 1 : 0,
      ),
    },
  ];

  const inFront: readonly Thing[] = [
    ...parts.hedges.map(({ speed, markup }, index) => ({
      name: `hedge-${index}`,
      hasAct: true,
      markup,
      box: { x: -80, y: 0, width: hedgeRepeats * hedgeRepeatWidth + 160, height: 400 },
      placeAt: (time: number) => {
        const up = passed(time, stall[1] + 0.1, ride[0]);
        const off = passed(time, ride[1] + 0.02, driver[0] - 0.1);
        if (up <= 0 || off >= 1) return undefined;
        const { x, zoom } = shots.streetAt(time);
        const way = (x - road.start) * zoom * speed + hedgeRepeatWidth * unit;
        const sinks = (1 - travelled(up)) * 170 + travelled(off) * (190 + index * 40);
        const top = height + (sinks - (isLow ? 62 : 120)) * unit;
        return { x: -way, y: top, turn: 0, scale: unit, opacity: 1 };
      },
    })),
    {
      name: "phone",
      isFine: true,
      home: homeOf("app"),
      markup: `<g id="street-phone">${parts.phone}</g>`,
      box: { x: -14, y: -14, width: 418, height: 872 },
      placeAt(time) {
        if (time <= appWay.arrival[0] || time >= appWay.leave[1]) return undefined;
        const { x, y, scale, turn } = appPlaceAt(shots.app, time, appWay);
        const middle = { x, y, scale, turn, opacity: 1 };
        return within(middle, { x: -195, y: -422, turn: 0, scale: 1 });
      },
    },
  ];
  return { behind, inFront };
}

export function seenBy({ x, y, zoom }: Camera, { width, height }: ViewSize): Pose {
  return {
    x: width / 2 - x * zoom,
    y: height / 2 - y * zoom,
    turn: 0,
    scale: zoom,
    opacity: 1,
  };
}

type PlaceAt = (time: number) => Pose | undefined;

function cupArt(rim: number): string {
  return drawCup({ rim, surface: teaSurface() });
}

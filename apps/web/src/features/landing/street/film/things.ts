import { glassRims, teaSurface } from "../tea-glass.ts";
import { appPlaceAt } from "./app-places.ts";
import type { Camera } from "./camera.ts";
import { landing, passed, soft, travelled } from "./numbers.ts";
import { highWall } from "./pictures/house-picture.ts";
import {
  drawCup,
  groundColour,
  nearGroundColour,
  type WorldParts,
} from "./pictures/world-picture.ts";
import type { Thing, ViewSize } from "./plates.ts";
import { groundFrom, type RoadRow } from "./road.ts";
import type { SceneMap } from "./scene-map.ts";
import type { Scenery } from "./scenery.ts";
import { cloudsAt, sunAt } from "./sun.ts";
import type { StopName } from "./times.ts";
import type { Pose } from "./tracks.ts";
import { cupInVehicle, cupPose, vehiclePose, within } from "./travelling.ts";
import { vehicleBox } from "./vehicle.ts";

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
  const { unit, isPhone } = room;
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
      return pose && { ...pose, opacity: opacityAt(time) };
    };
  const isTalked = (time: number) =>
    passed(time, load + 0.1, load + 0.35) * (1 - passed(time, ride[1] - 0.02, ride[1] + 0.05));
  const isAtPin = (time: number) =>
    passed(time, load + 0.1, load + 0.35) * (1 - passed(time, ride[1] + 0.05, ride[1] + 0.15));
  const isWritten = (time: number) => isTalked(time) * passed(time, ride[0] - 0.1, ride[0] - 0.01);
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
  const { path } = shots;
  const riding = (place: number) => vehiclePose(scenery, ride[0], path.seatAt(place));
  const lower = road.rows[1];
  const farDrop = lower === undefined ? 0 : road.groundAt(lower.end + 900) + lower.down - road.base;
  const onFarRoad: PlaceAt = (time) => {
    const pose = onStreet(time);
    if (pose === undefined) return undefined;
    const sinks = travelled(passed(time, ride[1] + 0.05, driver[0] - 0.06));
    return { ...pose, y: pose.y + sinks * farDrop * pose.scale };
  };
  const atCart: PlaceAt = (time) => (time > ride[0] - 0.05 ? undefined : onStreet(time));
  const rightOfCart: PlaceAt = (time) => {
    const pose = atCart(time);
    if (pose === undefined) return undefined;
    const out = isPhone ? 0 : 200 * soft(passed(pose.scale / unit, 1.9, 3.5));
    return { ...pose, x: pose.x + out * pose.scale };
  };
  const uphill = (time: number): Pose | undefined => {
    const hill = shots.hillAt(time);
    const { isOn, x, y, size } = shots.uphillAt(time, hill);
    if (!isOn) return undefined;
    const turn = -7 * Math.sin(Math.PI * passed(time, driver[1] + 0.1, far[0]));
    return within(seenBy(hill, room), { x, y, turn, scale: size });
  };
  const vehicle: PlaceAt = (time) => {
    if (time < 2.28) return undefined;
    return time < isAway ? vehiclePose(scenery, time, shots.seatAt(time)) : uphill(time);
  };
  const cup: PlaceAt = (time) => {
    if (time < isAway) return cupPose(scenery, time);
    const pose = uphill(time);
    return pose && cupInVehicle(pose);
  };
  const isOnRoad = (time: number) => (time < isAway ? 1 : 0);
  const isUphill = (time: number) => (time > driver[1] + 0.01 ? 1 : 0);
  const cupBox = { x: 20, y: -180, width: 160, height: 380 };
  const changesShape = [app[1] + 0.12, app[1] + 0.34] as const;
  const appWay = {
    arrival: isPhone ? ([0.48, 0.96] as const) : ([0.54, 1.05] as const),
    leave: [app[1], stall[0] - 0.1] as const,
  };
  const wordsOf = ({ start, end }: RoadRow) => ({
    isFine: true,
    markup: parts.words,
    home: homeOf("ride"),
    box: {
      x: start - 1.2 * road.size,
      y: road.base - 1.3 * road.size,
      width: end - start + 3.4 * road.size,
      height: road.meanings.base + 0.4 * road.meanings.size - road.base + 1.3 * road.size,
    },
  });
  const lineOf = ({ start, end }: RoadRow) => ({
    home: homeOf("ride"),
    markup: parts.roadLine,
    box: { x: start - 300, y: -1500, width: end - start + 900, height: 2600 },
  });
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
    ...(isPhone
      ? []
      : [
          {
            name: "clouds",
            markup: parts.clouds,
            box: { x: -120, y: -100, width: 520, height: 220 },
            placeAt: (time) => cloudsAt(scenery, time),
          } satisfies Thing,
        ]),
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
      placeAt: shown(vehicle, isUphill),
    },
    {
      name: "uphill-cup",
      markup: cupArt(glassRims.wide),
      box: cupBox,
      placeAt: shown(cup, isUphill),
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
            box: highWall,
            placeAt: shown(
              onHill,
              (time) =>
                passed(time, door[0] - 0.24, door[0] - 0.06) *
                (1 - passed(time, door[1] + 0.05, door[1] + 0.25)),
            ),
          } satisfies Thing,
        ]
      : []),
    ...road.rows.slice(0, 1).flatMap((row): readonly Thing[] => [
      { name: "road-words", ...wordsOf(row), placeAt: shown(onFarRoad, isWritten) },
      {
        name: "ground",
        markup: parts.ground(groundColour),
        box: { x: groundFrom, y: -2000, width: road.groundTo - groundFrom, height: 9000 },
        placeAt: onFarRoad,
      },
      { name: "road", ...lineOf(row), placeAt: shown(onFarRoad, isTalked) },
    ]),
    ...road.rows.slice(1).flatMap((row): readonly Thing[] => {
      const onRow: PlaceAt = (time) => {
        const pose = time < load ? undefined : onStreet(time);
        return pose && within(pose, { x: row.aside, y: row.down, turn: 0, scale: 1 });
      };
      return [
        { name: "near-words", ...wordsOf(row), placeAt: shown(onRow, isWritten) },
        {
          name: "near-ground",
          markup: parts.ground(nearGroundColour),
          box: {
            x: row.start - 2400,
            y: -2000,
            width: road.groundTo - row.start + 2400,
            height: 9000,
          },
          placeAt: onRow,
        },
        { name: "near-road", ...lineOf(row), placeAt: shown(onRow, isTalked) },
      ];
    }),
    {
      name: "pin",
      home: homeOf("ride"),
      markup: `${parts.palms}<g id="street-pin">${parts.pin}</g>`,
      box: { x: -18, y: -100, width: 96, height: 108 },
      placeAt: shown((time) => {
        const pose = onStreet(time);
        return (
          pose && within(pose, { x: path.pin.x, y: path.pin.y, turn: 0, scale: path.pin.size })
        );
      }, isAtPin),
    },
    {
      name: "vehicle",
      home: homeOf("driver"),
      markup: `<g transform="translate(-38 -145)">${parts.vehicle}</g>`,
      box: vehicleBox,
      placeAt: shown(vehicle, isOnRoad),
      actAt: riding,
    },
    ...wheels.map((wheel) => ({
      name: `wheel-${wheel.name}`,
      markup: parts.spokes,
      box: { x: -9, y: -9, width: 18, height: 18 },
      placeAt: shown((time) => {
        const pose = vehicle(time);
        return pose && wheelIn(pose, wheel, shots.seatAt(time).rolled);
      }, isOnRoad),
      actAt: (place: number) => wheelIn(riding(place), wheel, path.seatAt(place).rolled),
    })),
    {
      name: "cart-post",
      markup: parts.cart.rightPost,
      box: { x: 860, y: -960, width: 40, height: 620 },
      placeAt: shown(rightOfCart, (time) => passed(time, app[1] + 0.08, app[1] + 0.3)),
    },
    {
      name: "cart-sign",
      markup: parts.cart.sign,
      box: { x: 520, y: -920, width: 340, height: 260 },
      placeAt: shown(atCart, (time) => passed(time, app[1] + 0.02, app[1] + 0.14)),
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
      actAt: (place) => cupInVehicle(riding(place)),
      markup: cupArt(glassRims.wide),
      box: cupBox,
      placeAt: shown(cup, (time) =>
        isPhone
          ? passed(time, app[1] + 0.02, changesShape[0]) * isOnRoad(time)
          : time > stall[0] - 0.05 && time < isAway
            ? 1
            : 0,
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

interface Wheel {
  readonly radius: number;
  readonly x: number;
  readonly y: number;
}

function cupArt(rim: number): string {
  return drawCup({ rim, surface: teaSurface() });
}

function wheelIn(vehicle: Pose, { x, y, radius }: Wheel, rolled: number): Pose {
  return within(vehicle, { x: x - 38, y: y - 145, turn: (rolled / radius) * 57.2958, scale: 1 });
}

import { advance, clamp, ease, follow, mix, swing, type Swing } from "./motion-tools.ts";
import type { Animal, Quality } from "./two-words-library.ts";

/** The street repeats after this length, so an animal that is as long as the street meets its own tail. */
export const streetLength = 900;

/** One unit of an animal that is neither big nor small, in units of the street. An animal is 100 high. */
export const animalUnit = 0.26;

export type State = Quality | "plain" | "stall";

export type Shirt = "small" | "large";

export type Noise =
  | "tap"
  | "thump"
  | "stretch"
  | "shrink"
  | "float"
  | "fall"
  | "pop"
  | "boop"
  | "wonder"
  | "purr"
  | "quack"
  | "dash"
  | "yawn"
  | "cloth";

export interface Puff {
  x: number;
  y: number;
  readonly radius: number;
  readonly life: number;
  age: number;
  speedX: number;
  speedY: number;
}

export interface Eyes {
  open: number;
  openTo: number;
  wide: number;
  wideTo: number;
  x: number;
  xTo: number;
  y: number;
  yTo: number;
  blinkIn: number;
}

/** Everything that moves in the street, changed in place on every step. */
export interface StreetWorld {
  time: number;
  animal: Animal;
  state: State;
  /** Where the back of the animal stands. */
  rear: number;
  readonly size: Swing;
  readonly length: Swing;
  readonly height: Swing;
  readonly wobble: Swing;
  readonly ears: Swing;
  /** How deep a heavy animal presses the street down. */
  readonly dent: Swing;
  readonly wide: Swing;
  readonly eyes: Eyes;
  readonly camera: Camera;
  readonly duck: Duck;
  puffs: Puff[];
  shake: number;
  hop: number;
  hopSpeed: number;
  stride: number;
  striding: number;
  /** From 1 to 0 while the tail flicks. */
  flick: number;
  /** From 0 to 1 while one animal turns into another. */
  turn: number;
  tuktuk: number | undefined;
  shirt: Shirt | undefined;
  readonly shirtOn: Swing;
  /** How fast the street goes by, for the lines behind a fast animal. */
  rush: number;
}

export interface Camera {
  x: number;
  y: number;
  ySpeed: number;
  zoom: number;
  zoomSpeed: number;
}

/** The duck stands on the head of the animal, or walks beside it while the animal is slow. */
export interface Duck {
  jump: number;
  jumpSpeed: number;
  ahead: number;
  aheadTo: number;
}

export interface StreetOptions {
  /** From 0 to 1. */
  readonly random: () => number;
  readonly makeNoise: (noise: Noise, strength: number) => void;
  /** Without shaking and long rides of the camera. */
  readonly isCalm: boolean;
}

export interface Street {
  readonly world: StreetWorld;
  /** Does something after some seconds of the street's own time. */
  after(seconds: number, action: () => void): void;
  step(seconds: number): void;
  wake(): void;
  become(state: State): void;
  turnInto(animal: Animal): void;
  wear(shirt: Shirt | undefined): void;
  poke(what: "duck" | "animal"): void;
}

/** How large the animal is now, in units of the street for one of its own. */
export function scaleOf({ size }: StreetWorld): number {
  return animalUnit * Math.exp(size.value);
}

/** Where the front of the animal is. */
export function frontOf(world: StreetWorld): number {
  return world.rear + world.length.value * scaleOf(world);
}

export function createStreet({ random, makeNoise, isCalm }: StreetOptions): Street {
  const world = newWorld();
  const { eyes, camera, duck } = world;
  let waiting: Waiting[] = [];
  let stretch: Stretch | undefined;
  let holdsFront = false;
  let nextAnimal = world.animal;

  const after = (seconds: number, action: () => void) => {
    waiting.push({ at: world.time + seconds, action });
  };
  const look = (x: number, y: number) => {
    eyes.xTo = x;
    eyes.yTo = y;
  };

  const dust = (strength: number) => {
    const scale = Math.sqrt(scaleOf(world));
    const [rear, front] = [world.rear, frontOf(world)];
    for (let index = 0; index < 12; index++) {
      const side = index % 2 === 0 ? -1 : 1;
      world.puffs.push({
        x: mix(rear, front, index / 11),
        y: -2,
        speedX: side * (20 + random() * 60) * strength * scale,
        speedY: -(10 + random() * 26) * strength * scale,
        radius: (5 + random() * 8) * scale * strength,
        life: 0.7 + random() * 0.5,
        age: 0,
      });
    }
  };

  const thump = (strength: number) => {
    if (!isCalm) {
      world.shake = Math.max(world.shake, strength);
      world.wobble.speed += strength * (random() > 0.5 ? 2.6 : -2.6);
    }
    world.hopSpeed = Math.max(world.hopSpeed, strength * 42);
    world.ears.speed -= strength * 9;
    dust(strength);
    makeNoise("thump", strength);
  };

  const cloudOver = () => {
    const scale = scaleOf(world);
    const x = world.rear + (Math.min(world.length.value, 60) * scale) / 2;
    const middle = world.length.value > 100 ? frontOf(world) : x;
    for (let index = 0; index < 18; index++) {
      const angle = (index / 18) * Math.PI * 2;
      world.puffs.push({
        x: middle,
        y: -world.height.value - 50 * scale,
        speedX: Math.cos(angle) * 150 * scale,
        speedY: Math.sin(angle) * 120 * scale,
        radius: (16 + random() * 12) * scale,
        life: 0.5 + random() * 0.3,
        age: 0,
      });
    }
  };

  const entering: Readonly<Record<State, () => void>> = {
    plain() {},
    stall() {
      after(0.6, () => look(-0.4, -0.2));
    },
    big() {
      eyes.wideTo = 1;
      look(0, 0.9);
      const steps = [
        { at: 0, size: 3, strength: 0.5 },
        { at: 0.5, size: 6.4, strength: 0.75 },
        { at: 1.02, size: shapes.big.size, strength: 1.25 },
      ];
      world.size.target = world.size.value;
      for (const { at, size, strength } of steps)
        after(at, () => {
          world.size.target = Math.log(size);
          thump(strength);
        });
      after(2.1, () => look(-1, 0.6));
      after(2.7, () => look(1, 0.7));
      after(3.3, () => {
        look(0, 0.1);
        eyes.wideTo = 0;
      });
      after(1.7, () => (world.tuktuk = camera.x - 300));
      after(3.7, () => {
        eyes.openTo = 0.42;
        makeNoise("purr", 1);
      });
      after(5.6, () => (eyes.openTo = 1));
    },
    small() {
      eyes.wideTo = 1;
      look(0, -1);
      makeNoise("shrink", 1);
      after(2.2, () => {
        eyes.wideTo = 0.3;
        look(0, 0);
      });
    },
    long() {
      eyes.wideTo = 1;
      look(1, 0);
      world.length.target = world.length.value;
      after(0.4, () => {
        stretch = { from: world.length.value, at: world.time, seconds: isCalm ? 0.4 : 3.3 };
        makeNoise("stretch", stretch.seconds);
      });
      after(3.9, () => {
        look(1, 0.35);
        makeNoise("wonder", 1);
      });
      after(4.6, () => look(0, 0));
      after(5.1, () => look(1, 0.3));
      after(5.5, () => {
        world.flick = 1;
        makeNoise("boop", 1);
      });
      after(5.65, () => (eyes.openTo = 0));
      after(5.95, () => {
        eyes.openTo = 1;
        eyes.wideTo = 0.6;
        look(0, 0);
      });
      after(6.9, () => (eyes.wideTo = 0));
    },
    light() {
      eyes.wideTo = 0.8;
      look(0, 1);
      makeNoise("float", 1);
      world.height.target = 0;
      after(0.25, () => (world.height.target = shapes.light.height));
      after(2.8, () => {
        look(0, -0.1);
        eyes.wideTo = 0;
      });
      after(4, () => look(-0.8, 0.6));
    },
    heavy() {
      eyes.wideTo = 0.7;
      look(0, 0.6);
      const isLow = world.height.value < 60;
      if (isLow) world.height.speed = 330;
      after(isLow ? 0.12 : 0, () => (world.height.target = -20));
      const land = isLow ? 0.62 : 0.9;
      after(land, () => {
        world.height.value = 0;
        world.height.speed = 0;
        world.height.target = 0;
        world.dent.target = 1;
        world.wide.target = 1;
        thump(1.6);
      });
      after(land + 1, () => {
        eyes.wideTo = 0;
        eyes.openTo = 0.45;
        look(0, 0.5);
      });
      after(land + 2.4, () => look(0.8, 0.2));
      after(land + 3.4, () => (eyes.openTo = 1));
    },
    fast() {
      eyes.wideTo = 0;
      eyes.openTo = 0.6;
      look(1, 0);
      after(0.35, () => {
        eyes.wideTo = 0.7;
        eyes.openTo = 1;
        world.rush = isCalm ? 0.25 : 1;
        dust(1);
        makeNoise("dash", 1);
      });
    },
    slow() {
      eyes.wideTo = 0;
      eyes.openTo = 0.45;
      look(0.6, 0);
      makeNoise("yawn", 1);
      after(1.1, () => {
        duck.aheadTo = 1;
        duck.jumpSpeed = 46;
        makeNoise("quack", 1);
      });
      after(2.6, () => look(1, 0.4));
      after(4.4, () => makeNoise("quack", 0.6));
    },
  };

  const settle = (state: State) => {
    const shape = shapes[state];
    const wasLong = world.state === "long";
    waiting = waiting.filter(({ keeps }) => keeps === true);
    stretch = undefined;
    holdsFront = wasLong && state !== "long";
    world.state = state;
    world.shirt = undefined;
    world.size.target = Math.log(shape.size);
    world.length.target = shape.length;
    world.dent.target = 0;
    world.wide.target = 0;
    world.rush = 0;
    world.flick = 0;
    world.height.target = shape.height;
    world.height.stiffness = state === "light" ? 6 : state === "heavy" ? 34 : 16;
    world.height.damping = state === "light" ? 3.6 : state === "heavy" ? 1.5 : 7;
    duck.aheadTo = 0;
    eyes.openTo = 1;
    eyes.wideTo = 0;
    entering[state]();
  };

  const land = () => {
    world.height.value = 0;
    if (world.height.speed < -60 && world.state !== "heavy") thump(0.6);
    world.height.speed = 0;
  };

  const stretchOn = (seconds: number) => {
    if (stretch === undefined) return;
    const share = clamp((world.time - stretch.at) / stretch.seconds);
    world.length.value = mix(stretch.from, shapes.long.length, runOf(share));
    world.length.target = world.length.value;
    world.length.speed = 0;
    world.striding = mix(world.striding, share < 0.93 ? 1 : 0, follow(9, seconds));
    world.stride += seconds * (share < 0.6 ? 21 : 21 * (1.6 - share));
  };

  const moveBody = (seconds: number) => {
    const front = frontOf(world);
    const middle = (world.rear + front) / 2;
    advance(world.size, seconds);
    if (stretch === undefined) advance(world.length, seconds);
    else stretchOn(seconds);
    const span = world.length.value * scaleOf(world);
    if (holdsFront) world.rear = front - span;
    else if (world.state !== "long") world.rear = middle - span / 2;
    if (holdsFront && Math.abs(world.length.speed) < 4 && world.length.value < 70)
      holdsFront = false;

    advance(world.height, seconds);
    if (world.height.value < 0) land();
    advance(world.dent, seconds);
    advance(world.wide, seconds);

    const pace = world.state === "fast" ? 470 * world.rush : world.state === "slow" ? 3.4 : 0;
    if (pace > 0) {
      world.rear += pace * seconds;
      world.stride += seconds * (world.state === "slow" ? 1.1 : 25);
    }
    if (stretch === undefined)
      world.striding = mix(world.striding, pace > 0 ? 1 : 0, follow(6, seconds));
    if (world.turn < 1) {
      const before = world.turn;
      world.turn = Math.min(1, world.turn + seconds * 2.2);
      if (before < 0.5 && world.turn >= 0.5) world.animal = nextAnimal;
    }
  };

  const moveCamera = (seconds: number) => {
    const shape = shapes[world.state];
    const scale = scaleOf(world);
    const front = frontOf(world);
    const near = front - (Math.min(world.length.value, 58) * scale) / 2 + 7 * scale;
    const isLong = world.state === "long";
    const lead = world.state === "fast" ? 26 * world.rush : world.state === "slow" ? 9 : 0;
    const wanted = isLong
      ? mix(near, front + 4 * scale + 14, ease((world.length.value - 58) / 90))
      : near + lead;
    const pace = world.state === "fast" ? 470 * world.rush : 0;
    camera.x += pace * seconds;
    camera.x = mix(camera.x, wanted, follow(isLong || holdsFront ? 8 : 6, seconds));
    const stiffness = world.state === "big" ? 14 : 18;
    const damping = isCalm ? 9 : 7.6;
    camera.zoomSpeed +=
      ((Math.log(shape.zoom) - camera.zoom) * stiffness - camera.zoomSpeed * damping) * seconds;
    camera.zoom += camera.zoomSpeed * seconds;
    const closest = Math.log(closestView / scale);
    if (camera.zoom > closest) {
      camera.zoom = closest;
      camera.zoomSpeed = Math.min(0, camera.zoomSpeed);
    }
    camera.ySpeed += ((shape.eye - camera.y) * 7 - camera.ySpeed * 5) * seconds;
    camera.y += camera.ySpeed * seconds;
  };

  const moveEyes = (seconds: number) => {
    const share = follow(16, seconds);
    eyes.open = mix(eyes.open, eyes.openTo, follow(26, seconds));
    eyes.wide = mix(eyes.wide, eyes.wideTo, share);
    eyes.x = mix(eyes.x, eyes.xTo, share);
    eyes.y = mix(eyes.y, eyes.yTo, share);
    if (eyes.openTo !== 1) return;
    eyes.blinkIn -= seconds;
    if (eyes.blinkIn > 0) return;
    eyes.blinkIn = 2.2 + random() * 2.6;
    eyes.openTo = 0;
    after(0.1, () => {
      if (eyes.openTo === 0) eyes.openTo = 1;
    });
  };

  const moveThings = (seconds: number) => {
    world.shake *= Math.exp(-seconds * 5.5);
    world.flick = Math.max(0, world.flick - seconds * 2.2);
    advance(world.wobble, seconds);
    advance(world.ears, seconds);
    advance(world.shirtOn, seconds);
    world.hopSpeed -= 230 * seconds;
    world.hop += world.hopSpeed * seconds;
    if (world.hop < 0) {
      world.hop = 0;
      world.hopSpeed = world.hopSpeed < -26 ? -world.hopSpeed * 0.35 : 0;
    }
    duck.jumpSpeed -= 190 * seconds;
    duck.jump = Math.max(0, duck.jump + duck.jumpSpeed * seconds);
    if (duck.jump === 0) duck.jumpSpeed = Math.max(0, duck.jumpSpeed);
    duck.ahead = mix(
      duck.ahead,
      duck.aheadTo,
      follow(duck.aheadTo > duck.ahead ? 0.75 : 5, seconds),
    );
    if (world.tuktuk !== undefined) {
      world.tuktuk += seconds * (world.state === "big" ? 74 : 260);
      if (world.tuktuk > camera.x + 330)
        world.tuktuk = world.state === "big" ? camera.x - 330 : undefined;
    }
    for (const puff of world.puffs) {
      puff.age += seconds;
      puff.x += puff.speedX * seconds;
      puff.y += puff.speedY * seconds;
      puff.speedX *= Math.exp(-seconds * 3.4);
      puff.speedY *= Math.exp(-seconds * 3.4);
    }
    world.puffs = world.puffs.filter(({ age, life }) => age < life);
  };

  return {
    world,
    after(seconds, action) {
      waiting.push({ at: world.time + seconds, action, keeps: true });
    },
    step(seconds) {
      world.time += seconds;
      const due = waiting.filter(({ at }) => at <= world.time);
      waiting = waiting.filter(({ at }) => at > world.time);
      for (const { action } of due.toSorted((one, other) => one.at - other.at)) action();
      moveBody(seconds);
      moveCamera(seconds);
      moveEyes(seconds);
      moveThings(seconds);
    },
    wake() {
      eyes.openTo = 0.5;
      after(0.25, () => (eyes.openTo = 0));
      after(0.5, () => (eyes.openTo = 1));
      after(0.9, () => look(0.7, -0.2));
      after(1.6, () => look(0, 0));
      world.ears.speed += 8;
    },
    become: settle,
    turnInto(animal) {
      nextAnimal = animal;
      world.turn = 0;
      cloudOver();
      makeNoise("pop", 1);
      eyes.wideTo = 1;
      look(0, 0.6);
      if (world.state !== "light") {
        after(0.25, () => thump(0.5));
        after(1.2, () => {
          look(0, 0);
          eyes.wideTo = 0.2;
        });
        return;
      }
      after(0.2, () => {
        world.height.stiffness = 26;
        world.height.damping = 2;
        world.height.target = 90;
        look(0, 1);
        makeNoise("fall", 1);
      });
      after(1.05, () => {
        world.height.stiffness = 9;
        world.height.damping = 4.2;
        world.height.target = shapes.light.height;
        makeNoise("float", 1);
      });
      after(2.4, () => look(-0.9, 0.5));
      after(3.2, () => {
        look(0, 0);
        eyes.wideTo = 0;
        eyes.openTo = 0.5;
      });
      after(4.4, () => (eyes.openTo = 1));
    },
    wear(shirt) {
      world.shirt = shirt;
      if (shirt === undefined) return;
      world.shirtOn.value = 1;
      world.shirtOn.target = 0;
      world.shirtOn.speed = 0;
      makeNoise("cloth", shirt === "large" ? 1 : 0.6);
      eyes.wideTo = shirt === "large" ? 0.2 : 0.8;
      look(shirt === "large" ? 0 : -0.8, shirt === "large" ? -0.5 : 0.8);
      after(0.42, () => {
        world.ears.speed += 7;
        world.hopSpeed = Math.max(world.hopSpeed, 12);
      });
      after(1.6, () => {
        eyes.wideTo = 0;
        eyes.openTo = shirt === "large" ? 1 : 0.45;
        look(0, 0);
      });
    },
    poke(what) {
      if (what === "duck") {
        duck.jumpSpeed = 52;
        makeNoise("quack", 1);
        look(0, -1);
        after(0.9, () => look(0, 0));
        return;
      }
      world.ears.speed += 9;
      eyes.openTo = 0;
      after(0.2, () => (eyes.openTo = 1));
      makeNoise("boop", 1);
    },
  };
}

interface Waiting {
  readonly at: number;
  readonly action: () => void;
  /** It also happens when the animal has changed before. */
  readonly keeps?: boolean;
}

interface Stretch {
  readonly from: number;
  readonly at: number;
  readonly seconds: number;
}

/** How an animal stands and where the camera is. `eye` is how high the camera looks, and `zoom` is for a phone. */
interface Shape {
  readonly size: number;
  readonly length: number;
  readonly height: number;
  readonly zoom: number;
  readonly eye: number;
}

const longSize = 2.7;

/** An animal is never higher on the screen than 100 of these, in px on a phone, so that it is always whole. */
const closestView = 3.3;

const shapes: Readonly<Record<State, Shape>> = {
  plain: { size: 1, length: 52, height: 0, zoom: 5.4, eye: 0 },
  big: { size: 13.5, length: 46, height: 0, zoom: 0.9, eye: 0 },
  small: { size: 0.36, length: 52, height: 0, zoom: 9, eye: 0 },
  long: {
    size: longSize,
    length: streetLength / (animalUnit * longSize) - 62,
    height: 0,
    zoom: 2.25,
    eye: 0,
  },
  light: { size: 4.4, length: 52, height: 400, zoom: 1.32, eye: -335 },
  heavy: { size: 5.2, length: 54, height: 0, zoom: 1.5, eye: 0 },
  fast: { size: 2.5, length: 60, height: 0, zoom: 2.5, eye: 0 },
  slow: { size: 2.5, length: 52, height: 0, zoom: 2.9, eye: 0 },
  stall: { size: 3, length: 52, height: 0, zoom: 2.7, eye: 0 },
};

/** A run along the street: quick away, steady, and slow to the end. */
function runOf(share: number): number {
  if (share < 0.12) return (share * share) / (2 * 0.12) / 0.72;
  if (share < 0.6) return (share - 0.06) / 0.72;
  return clamp(1 - (1 - share) ** 2 / (0.8 * 0.72));
}

function newWorld(): StreetWorld {
  return {
    time: 0,
    animal: "cat",
    state: "plain",
    rear: -9,
    size: swing(0, 260, 17),
    length: swing(52, 150, 15),
    height: swing(0, 16, 7),
    wobble: swing(0, 210, 7),
    ears: swing(0, 120, 9),
    dent: swing(0, 160, 9),
    wide: swing(0, 170, 10),
    eyes: { open: 0, openTo: 0, wide: 0, wideTo: 0, x: 0, xTo: 0, y: 0, yTo: 0, blinkIn: 3 },
    camera: { x: 0, y: 0, ySpeed: 0, zoom: Math.log(shapes.plain.zoom), zoomSpeed: 0 },
    duck: { jump: 0, jumpSpeed: 0, ahead: 0, aheadTo: 0 },
    puffs: [],
    shake: 0,
    hop: 0,
    hopSpeed: 0,
    stride: 0,
    striding: 0,
    flick: 0,
    turn: 1,
    tuktuk: undefined,
    shirt: undefined,
    shirtOn: swing(0, 90, 11),
    rush: 0,
  };
}

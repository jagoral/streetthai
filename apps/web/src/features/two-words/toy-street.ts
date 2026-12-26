import { advance, clamp, ease, follow, mix, swing, type Swing } from "./motion-tools.ts";
import type { Quality, ToyId } from "./two-words-library.ts";

/** The street is a loop of this length, so an animal that is as long as the street meets its own tail. */
export const streetLength = 900;

/** One unit of an animal, in units of the street, while it is neither big nor small. It is 100 high. */
export const animalUnit = 0.5;

export type Noise =
  | "tap"
  | "thump"
  | "stretch"
  | "squeeze"
  | "shrink"
  | "float"
  | "fall"
  | "boop"
  | "wonder"
  | "quack"
  | "dash"
  | "yawn"
  | "chime"
  | "sweep";

/** A thing in the street, which moves by itself and keeps what the words did to it. */
export interface Toy {
  readonly id: ToyId;
  readonly kind: "animal" | "standing" | "hanging" | "sun";
  readonly home: number;
  /** Where it is along the street. */
  x: number;
  /** How far above the ground it hangs. */
  readonly hangs: number;
  readonly grow: Swing;
  /** From -1, short, over 0 to 1, long. */
  readonly length: Swing;
  readonly lift: Swing;
  readonly press: Swing;
  /** How fast it goes along the street, in units a second. */
  pace: number;
  paceTo: number;
  hop: number;
  hopSpeed: number;
  stride: number;
  striding: number;
  /** From 1 to 0 after it was touched. */
  touched: number;
  /** From 1 to 0 while it shakes its head. */
  refusing: number;
  /** Where it goes, always to the right, because it looks to the right. */
  walkTo: number | undefined;
  /** 1 while it is afraid of something. */
  fear: number;
  fearTo: number;
  flick: number;
  readonly ears: Swing;
  readonly eyes: MovingEyes;
  /** Which thing was changed last is in front. */
  order: number;
  readonly qualities: Set<Quality>;
  stretching: Stretching | undefined;
}

export interface MovingEyes {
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

export interface Stretching {
  readonly from: number;
  readonly at: number;
  readonly seconds: number;
}

export interface Puff {
  x: number;
  y: number;
  readonly radius: number;
  readonly life: number;
  age: number;
  speedX: number;
  speedY: number;
}

/** How the day looks, each from 0 to 1. */
export interface Weather {
  cold: number;
  hot: number;
  dusk: number;
  /** How far the fast sun has raced, in rounds. */
  race: number;
}

export interface ToyWorld {
  time: number;
  readonly toys: Readonly<Record<ToyId, Toy>>;
  readonly weather: Weather;
  readonly wobble: Swing;
  shake: number;
  puffs: Puff[];
  readonly camera: Camera;
  selected: ToyId | undefined;
  /** The picture stays with the chosen thing until somebody pulls the street. */
  isFollowing: boolean;
  /** Who wants something, and until when they speak. */
  speaker: { readonly id: ToyId; readonly until: number } | undefined;
}

export interface Camera {
  x: number;
  /** Where it goes by itself. Without it, it stays where the finger has left it. */
  goal: number | undefined;
  speed: number;
  zoom: number;
  zoomSpeed: number;
}

export interface ToyStreetOptions {
  /** From 0 to 1. */
  readonly random: () => number;
  readonly makeNoise: (noise: Noise, strength: number) => void;
  /** Without shaking, snow storms and long rides of the camera. */
  readonly isCalm: boolean;
}

export interface ToyStreet {
  readonly world: ToyWorld;
  after(seconds: number, action: () => void): void;
  step(seconds: number, view: StreetView): void;
  select(id: ToyId): void;
  /** Does to a thing what the word says, for as long as no opposite word comes. */
  change(id: ToyId, quality: Quality): void;
  pokeDuck(): void;
  /** Changes a thing without anybody touching it. */
  put(id: ToyId, quality: Quality): void;
  /** Makes a thing as it was at the start, wherever it is. */
  calm(id: ToyId): void;
  /** Shakes the head: this word does not fit, or this is not what was wanted. */
  refuse(id: ToyId): void;
  walk(id: ToyId, to: number): void;
  /** Shows a thing, or another place along the street while the picture is as wide as the thing needs. */
  watch(id: ToyId, place?: number): void;
  /** Somebody says something for some seconds. They stay the speaker until `undefined` comes. */
  speak(id: ToyId | undefined, seconds?: number): void;
  /** Moves the street under the finger, in units of the street. */
  drag(distance: number): void;
  release(): void;
  reset(): void;
}

/** How large the street is on the screen, in CSS px. */
export interface StreetView {
  readonly width: number;
  readonly ground: number;
}

/** The size of a thing as it stands in the street, without any word. */
export const toySizes: Readonly<Record<ToyId, ToySize>> = {
  cat: { width: 60, height: 50, big: 5.2, long: 0 },
  dog: { width: 60, height: 50, big: 5.2, long: 150 },
  elephant: { width: 66, height: 50, big: 5.2, long: 150 },
  tuktuk: { width: 84, height: 76, big: 2.9, long: 210 },
  chair: { width: 34, height: 30, big: 5, long: 150 },
  tree: { width: 90, height: 140, big: 2.5, long: 190 },
  shirt: { width: 38, height: 38, big: 4.4, long: 96 },
  mango: { width: 26, height: 38, big: 6, long: 110 },
  banana: { width: 40, height: 40, big: 5.4, long: 110 },
  sun: { width: 42, height: 42, big: 4.4, long: 250 },
};

export interface ToySize {
  readonly width: number;
  readonly height: number;
  /** How many times larger it is when it is big. */
  readonly big: number;
  /** How much longer it is when it is long, in units of the street. The cat gets as long as the street. */
  readonly long: number;
}

/** From the back legs to the front legs, in units of the animal. */
export function legsApart(toy: Toy): number {
  const share = toy.length.value;
  if (share <= 0) return 52 + share * 27;
  const unit = animalUnit * toy.grow.value;
  const longest =
    toy.id === "cat"
      ? streetLength / unit - 62
      : 52 + toySizes[toy.id].long / (animalUnit * Math.max(1, toy.grow.value));
  return mix(52, Math.max(80, longest), share);
}

/** The middle of a thing along the street. */
function middleOf(toy: Toy): number {
  if (toy.kind !== "animal") return toy.x;
  const apart = legsApart(toy);
  return toy.x + ((apart - Math.min(apart, 60)) / 2 + 8) * animalUnit * toy.grow.value;
}

/** The place between the head of the long cat and its own tail. */
function headOf(cat: Toy): number {
  return cat.x + (legsApart(cat) - 26) * animalUnit * cat.grow.value + 8;
}

/** Where a place in the loop is nearest to another place. */
export function nearest(x: number, to: number): number {
  return x + streetLength * Math.round((to - x) / streetLength);
}

export function createToyStreet({ random, makeNoise, isCalm }: ToyStreetOptions): ToyStreet {
  const world = newWorld();
  const { toys, weather, camera } = world;
  const everything = Object.values(toys);
  const animals = everything.filter(({ kind }) => kind === "animal");
  let waiting: Waiting[] = [];
  let order = 0;
  let isDragged = false;

  const after = (seconds: number, action: () => void) => {
    waiting.push({ at: world.time + seconds, action });
  };

  /** All animals look at a thing for some time. */
  const stare = (target: Toy, seconds: number, wide = 1) => {
    for (const animal of animals) {
      const isItself = animal === target;
      const way = nearest(target.x, animal.x) - animal.x;
      const isHigh =
        target.kind === "sun" ? !target.qualities.has("heavy") : target.lift.target > 40;
      look(animal, isItself ? 0 : clamp(way / 50, -1, 1), isItself ? 0.8 : isHigh ? -1 : 0);
      animal.eyes.wideTo = wide;
      after(seconds + random() * 0.4, () => {
        animal.eyes.wideTo = 0;
        look(animal, 0, 0);
      });
    }
  };

  const dust = (toy: Toy, strength: number) => {
    const half = Math.max(12, (toySizes[toy.id].width * toy.grow.value) / 2);
    for (let index = 0; index < 12; index++) {
      const side = index % 2 === 0 ? -1 : 1;
      world.puffs.push({
        x: toy.x + mix(-half, half, index / 11),
        y: 2,
        speedX: side * (24 + random() * 70) * strength,
        speedY: -(10 + random() * 26) * strength,
        radius: (5 + random() * 8) * strength,
        life: 0.6 + random() * 0.5,
        age: 0,
      });
    }
  };

  /** Something large or heavy meets the ground: the nearer a thing is, the higher it hops. */
  const thump = (toy: Toy, strength: number) => {
    if (!isCalm) {
      world.shake = Math.max(world.shake, strength);
      world.wobble.speed += strength * (random() > 0.5 ? 3 : -3);
    }
    for (const other of everything) {
      if (other === toy || other.kind === "sun") continue;
      const near = clamp(1.15 - Math.abs(nearest(other.x, toy.x) - toy.x) / 300);
      const weight = other.qualities.has("heavy") ? 0.12 : other.qualities.has("light") ? 2 : 1;
      const jump = strength * 78 * near * weight * (0.75 + random() * 0.5);
      other.hopSpeed = Math.max(other.hopSpeed, jump);
      other.ears.speed -= near * strength * 7;
    }
    dust(toy, strength);
    makeNoise("thump", strength);
  };

  const growBig = (toy: Toy) => {
    const { big } = toySizes[toy.id];
    const steps = [
      { at: 0, size: 1 + (big - 1) * 0.28, strength: 0.4 },
      { at: 0.42, size: 1 + (big - 1) * 0.6, strength: 0.65 },
      { at: 0.86, size: big, strength: 1 },
    ];
    for (const { at, size, strength } of steps)
      after(at, () => {
        if (!toy.qualities.has("big")) return;
        toy.grow.target = size;
        if (toy.kind === "sun") makeNoise("chime", strength);
        else thump(toy, strength);
      });
    stare(toy, 2.4);
  };

  const makeLong = (toy: Toy) => {
    const seconds = toy.id === "cat" ? (isCalm ? 0.4 : 3.3) : 0.9;
    toy.stretching = { from: toy.length.value, at: world.time, seconds };
    makeNoise("stretch", seconds);
    if (toy.id !== "cat") {
      stare(toy, 1.8);
      return;
    }
    toy.eyes.wideTo = 1;
    look(toy, 1, 0);
    after(seconds + 0.3, () => makeNoise("wonder", 1));
    after(seconds + 0.9, () => look(toy, 0, 0));
    after(seconds + 1.4, () => look(toy, 1, 0.3));
    after(seconds + 1.8, () => {
      toy.flick = 1;
      makeNoise("boop", 1);
    });
    after(seconds + 1.95, () => (toy.eyes.openTo = 0));
    after(seconds + 2.3, () => {
      toy.eyes.openTo = 1;
      look(toy, 0, 0);
    });
    after(seconds + 3.2, () => (toy.eyes.wideTo = 0));
  };

  /** Where the sun hides the least when it falls. */
  const freePlace = () => {
    const standing = everything.filter(({ kind, hangs }) => kind !== "sun" && hangs === 0);
    const places = sunPlaces.map((place) => camera.x + place);
    return (
      places.toSorted((one, other) => roomAt(other, standing) - roomAt(one, standing))[0] ??
      camera.x
    );
  };

  const makeHeavy = (toy: Toy) => {
    const isSun = toy.kind === "sun";
    if (isSun) toy.x = freePlace();
    const isHigh = toy.lift.value > 40 || toy.hangs > 0 || isSun;
    toy.lift.target = isSun ? -1 : -toy.hangs;
    toy.lift.stiffness = 60;
    toy.lift.damping = isHigh ? 5 : 11;
    if (!isHigh) toy.hopSpeed = 105;
    if (isHigh) makeNoise("fall", 1);
    stare(toy, 3);
    after(isSun ? 0.42 : isHigh ? 0.3 : 0.86, () => {
      if (!toy.qualities.has("heavy")) return;
      toy.hop = 0;
      toy.hopSpeed = 0;
      toy.press.target = 1;
      thump(toy, isSun ? 1.6 : 1.35);
    });
    after(1.9, () => {
      if (toy.qualities.has("heavy")) toy.eyes.openTo = 0.45;
    });
  };

  const calm = (id: ToyId) => {
    const toy = toys[id];
    toy.qualities.clear();
    for (const quality of ["heavy", "long", "fast"] as const) settle(toy, quality);
    toy.grow.target = 1;
    toy.length.target = 0;
    toy.eyes.openTo = 1;
    toy.eyes.wideTo = 0;
    look(toy, 0, 0);
  };

  const effects: Readonly<Record<Quality, (toy: Toy) => void>> = {
    big: growBig,
    small(toy) {
      toy.grow.target = toy.kind === "sun" ? 0.36 : 0.44;
      makeNoise("shrink", 1);
      stare(toy, 1.6, 0.6);
    },
    long: makeLong,
    short(toy) {
      toy.stretching = undefined;
      toy.length.target = -1;
      makeNoise("squeeze", 1);
      stare(toy, 1.4, 0.5);
    },
    light(toy) {
      toy.press.target = 0;
      toy.eyes.openTo = 1;
      toy.lift.stiffness = 7;
      toy.lift.damping = 3.4;
      toy.lift.target = toy.kind === "sun" ? 0.12 : toy.hangs > 0 ? 70 : 130;
      makeNoise("float", 1);
      stare(toy, 2.6, 0.7);
    },
    heavy: makeHeavy,
    fast(toy) {
      toy.paceTo = toy.kind === "sun" ? 0.45 : 330;
      makeNoise("dash", 1);
      if (toy.kind !== "sun") dust(toy, 0.7);
      stare(toy, 2, 0.8);
    },
    slow(toy) {
      toy.paceTo = toy.kind === "sun" ? 0 : toy.kind === "animal" ? 5 : 2.2;
      toy.eyes.openTo = 0.45;
      makeNoise("yawn", 1);
      after(2.6, () => {
        if (!toy.qualities.has("heavy")) toy.eyes.openTo = 1;
      });
    },
  };

  const moveToy = (toy: Toy, seconds: number) => {
    advance(toy.grow, seconds);
    if (toy.grow.value < smallest) {
      toy.grow.value = smallest;
      toy.grow.speed = 0;
    }
    advance(toy.lift, seconds);
    advance(toy.press, seconds);
    advance(toy.ears, seconds);
    const lowest = toy.kind === "sun" ? -1 : -toy.hangs;
    if (toy.lift.value < lowest) {
      toy.lift.value = lowest;
      toy.lift.speed = 0;
    }
    if (toy.stretching === undefined) advance(toy.length, seconds);
    else {
      const share = clamp((world.time - toy.stretching.at) / toy.stretching.seconds);
      toy.length.value = mix(toy.stretching.from, 1, toy.id === "cat" ? runOf(share) : ease(share));
      toy.length.target = toy.length.value;
      toy.length.speed = 0;
      if (share === 1) toy.stretching = undefined;
    }
    if (toy.walkTo === undefined) toy.pace = mix(toy.pace, toy.paceTo, follow(3, seconds));
    else {
      const left = toy.walkTo - toy.x;
      toy.pace = clamp(left * 5, 0, 360);
      if (left < 1) toy.walkTo = undefined;
    }
    toy.refusing = Math.max(0, toy.refusing - seconds * 1.1);
    if (toy.kind !== "sun") toy.x += toy.pace * seconds;
    const isStretchingCat = toy.id === "cat" && toy.stretching !== undefined;
    const speed = Math.abs(toy.pace);
    toy.striding = mix(toy.striding, speed > 1 || isStretchingCat ? 1 : 0, follow(7, seconds));
    toy.stride += seconds * (isStretchingCat ? 21 : Math.min(24, 1.2 + speed * 0.075));
    toy.hopSpeed -= 250 * seconds * (toy.qualities.has("light") ? 0.5 : 1);
    toy.hop += toy.hopSpeed * seconds;
    if (toy.hop < 0) {
      toy.hop = 0;
      toy.hopSpeed = toy.hopSpeed < -34 ? -toy.hopSpeed * 0.32 : 0;
    }
    toy.touched = Math.max(0, toy.touched - seconds * 1.6);
    toy.flick = Math.max(0, toy.flick - seconds * 2.2);
    toy.fear = mix(toy.fear, toy.fearTo, follow(5, seconds));
    if (toy.kind === "animal") moveEyes(toy, seconds);
  };

  const moveEyes = ({ eyes }: Toy, seconds: number) => {
    const share = follow(16, seconds);
    eyes.open = mix(eyes.open, eyes.openTo, follow(26, seconds));
    eyes.wide = mix(eyes.wide, eyes.wideTo, share);
    eyes.x = mix(eyes.x, eyes.xTo, share);
    eyes.y = mix(eyes.y, eyes.yTo, share);
    if (eyes.openTo !== 1) return;
    eyes.blinkIn -= seconds;
    if (eyes.blinkIn > 0) return;
    eyes.blinkIn = 2 + random() * 3;
    eyes.openTo = 0;
    after(0.1, () => {
      if (eyes.openTo === 0) eyes.openTo = 1;
    });
  };

  /** A big animal is afraid of a small one that is near. */
  const frighten = () => {
    for (const animal of animals) {
      const small = animals.find(
        (other) =>
          other !== animal &&
          other.qualities.has("small") &&
          Math.abs(nearest(other.x, animal.x) - animal.x) < 330,
      );
      const isAfraid = animal.qualities.has("big") && small !== undefined;
      if (isAfraid && animal.fearTo === 0) {
        animal.eyes.wideTo = 1;
        look(animal, clamp((nearest(small.x, animal.x) - animal.x) / 40, -1, 1), 1);
        small.hopSpeed = 95;
        makeNoise("boop", 1);
      }
      if (!isAfraid && animal.fearTo === 1) animal.eyes.wideTo = 0;
      animal.fearTo = isAfraid ? 1 : 0;
    }
  };

  const moveWeather = (seconds: number) => {
    const { qualities, pace } = toys.sun;
    const slow = follow(1.7, seconds);
    const isDown = qualities.has("heavy");
    weather.race += pace * seconds;
    const racing = clamp(pace / 0.45);
    const evening = 0.5 - 0.5 * Math.cos(weather.race * Math.PI * 2);
    weather.cold = mix(weather.cold, qualities.has("small") ? 1 : 0, slow);
    weather.hot = mix(weather.hot, qualities.has("big") && !isDown ? 1 : 0, slow);
    weather.dusk = mix(
      weather.dusk,
      isDown ? 1 : racing * evening,
      follow(isDown ? 2.2 : 9, seconds),
    );
  };

  const moveCamera = (seconds: number, { width, ground }: StreetView) => {
    const chosen = world.selected === undefined ? undefined : toys[world.selected];
    const wantedZoom = chosen === undefined ? 1 : fitOf(chosen, width, ground);
    camera.zoomSpeed +=
      ((Math.log(wantedZoom) - camera.zoom) * 16 - camera.zoomSpeed * (isCalm ? 9 : 7.4)) * seconds;
    camera.zoom += camera.zoomSpeed * seconds;
    const cat = toys.cat;
    if (cat.stretching !== undefined && world.selected === "cat" && !isDragged) {
      camera.goal = headOf(cat);
      camera.x = mix(camera.x, camera.goal, follow(8, seconds));
      return;
    }
    if (isDragged) return;
    if (chosen !== undefined && world.isFollowing) {
      const isLongCat = chosen === cat && cat.length.target > 0.5;
      const middle = isLongCat ? headOf(cat) : middleOf(chosen);
      camera.goal = nearest(middle + chosen.pace / 3.6, camera.x);
    }
    if (camera.goal !== undefined) {
      camera.x = mix(camera.x, camera.goal, follow(3.6, seconds));
      if (Math.abs(camera.goal - camera.x) < 0.3) camera.goal = undefined;
      return;
    }
    camera.x += camera.speed * seconds;
    camera.speed *= Math.exp(-seconds * 3.2);
  };

  const movePuffs = (seconds: number) => {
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
    after,
    step(seconds, view) {
      world.time += seconds;
      const due = waiting.filter(({ at }) => at <= world.time);
      waiting = waiting.filter(({ at }) => at > world.time);
      for (const { action } of due.toSorted((one, other) => one.at - other.at)) action();
      for (const toy of everything) moveToy(toy, seconds);
      frighten();
      moveWeather(seconds);
      moveCamera(seconds, view);
      movePuffs(seconds);
      advance(world.wobble, seconds);
      world.shake *= Math.exp(-seconds * 5.5);
    },
    select(id) {
      const toy = toys[id];
      world.selected = id;
      order += 1;
      toy.order = order;
      toy.touched = 1;
      toy.ears.speed += 8;
      if (toy.kind !== "sun" && !toy.qualities.has("heavy")) toy.hopSpeed = 46;
      world.isFollowing = false;
      if (toy.kind === "sun") return;
      world.isFollowing = true;
    },
    change(id, quality) {
      const toy = toys[id];
      world.isFollowing = toy.kind !== "sun";
      const opposite = oppositeOf(quality);
      const isNew = !toy.qualities.has(quality);
      const hadOpposite = toy.qualities.delete(opposite);
      toy.qualities.add(quality);
      if (hadOpposite && quality !== "big" && quality !== "small") settle(toy, opposite);
      if (isNew) effects[quality](toy);
      else {
        toy.hopSpeed = 60;
        toy.touched = 1;
        makeNoise("boop", 1);
      }
    },
    pokeDuck() {
      makeNoise("quack", 1);
      toys.cat.hopSpeed = Math.max(toys.cat.hopSpeed, 40);
    },
    drag(distance) {
      isDragged = true;
      camera.goal = undefined;
      world.isFollowing = false;
      camera.x -= distance;
      camera.speed = mix(camera.speed, -distance * 60, 0.4);
    },
    release() {
      isDragged = false;
    },
    put(id, quality) {
      toys[id].qualities.delete(oppositeOf(quality));
      toys[id].qualities.add(quality);
      effects[quality](toys[id]);
    },
    calm,
    refuse(id) {
      toys[id].refusing = 1;
      toys[id].touched = 1;
      makeNoise("boop", 0.6);
    },
    walk(id, to) {
      const toy = toys[id];
      const away = (((to - toy.x) % streetLength) + streetLength) % streetLength;
      toy.walkTo = toy.x + (away > streetLength - 12 ? 0 : away);
    },
    watch(id, place) {
      world.selected = id;
      world.isFollowing = place === undefined && id !== "sun";
      if (place !== undefined) camera.goal = nearest(place, camera.x);
    },
    speak(id, seconds = 0) {
      world.speaker = id === undefined ? undefined : { id, until: world.time + seconds };
    },
    reset() {
      waiting = [];
      world.speaker = undefined;
      world.selected = undefined;
      world.isFollowing = false;
      makeNoise("sweep", 1);
      for (const toy of everything) {
        calm(toy.id);
        toy.walkTo = undefined;
        toy.x = nearest(toy.home, toy.x);
      }
      camera.goal = nearest(0, camera.x);
    },
  };
}

interface Waiting {
  readonly at: number;
  readonly action: () => void;
}

/** How far a place is from the nearest thing. */
function roomAt(x: number, things: readonly Toy[]): number {
  return Math.min(
    ...things.map((toy) => Math.abs(nearest(toy.x, x) - x) - toySizes[toy.id].width / 2),
  );
}

/** A thing that gets small quickly never disappears. */
const smallest = 0.24;

/** Where the sun may fall, from the middle of the picture. */
const sunPlaces = [62, 40, 20, 0, -20, -40, -62];

function look({ eyes }: Toy, x: number, y: number): void {
  eyes.xTo = x;
  eyes.yTo = y;
}

function oppositeOf(quality: Quality): Quality {
  const pairs = {
    big: "small",
    small: "big",
    long: "short",
    short: "long",
    light: "heavy",
    heavy: "light",
    fast: "slow",
    slow: "fast",
  } as const satisfies Readonly<Record<Quality, Quality>>;
  return pairs[quality];
}

/** Ends what a word did, before its opposite begins. */
function settle(toy: Toy, quality: Quality): void {
  if (quality === "heavy") {
    toy.press.target = 0;
    toy.lift.target = 0;
    toy.eyes.openTo = 1;
  }
  if (quality === "light") toy.lift.target = 0;
  if (quality === "long" || quality === "short") {
    toy.stretching = undefined;
    toy.length.target = 0;
  }
  if (quality === "fast" || quality === "slow") toy.paceTo = 0;
}

/** How large the street may be, so that the whole thing is seen under the words. */
function fitOf(toy: Toy, width: number, ground: number): number {
  if (toy.kind === "sun") return 1;
  const size = toySizes[toy.id];
  const unit = streetScale(width, ground);
  const isWide = toy.kind === "animal" || toy.id === "tuktuk" || toy.id === "chair";
  const extra = toy.length.target > 0.5 && toy.id !== "cat" ? size.long : 0;
  const grown = toy.grow.target;
  const high = (toy.hangs + size.height * grown + (isWide ? 0 : extra)) * unit;
  const wide = (size.width * grown * 1.12 + (isWide ? extra : 0)) * unit;
  const lifted = Math.max(0, toy.lift.target) * 0.6 * unit;
  return clamp(Math.min((ground - 225) / (high + lifted), (width - 24) / wide), 0.4, 1);
}

/** How many CSS px one unit of the street has, before the camera moves away. */
export function streetScale(width: number, ground: number): number {
  return Math.min(Math.max(width / 390, 1), ground / 520) * 1.46;
}

/** A run along the street: quick away, steady, and slow to the end. */
function runOf(share: number): number {
  if (share < 0.12) return (share * share) / (2 * 0.12) / 0.72;
  if (share < 0.6) return (share - 0.06) / 0.72;
  return clamp(1 - (1 - share) ** 2 / (0.8 * 0.72));
}

function newWorld(): ToyWorld {
  return {
    time: 0,
    toys: {
      cat: newToy("cat", "animal", 0),
      dog: newToy("dog", "animal", 262),
      elephant: newToy("elephant", "animal", 425),
      sun: newToy("sun", "sun", 0),
      tree: newToy("tree", "standing", -112),
      shirt: newToy("shirt", "hanging", 60, 112),
      chair: newToy("chair", "standing", -78),
      tuktuk: newToy("tuktuk", "standing", 82),
      mango: newToy("mango", "hanging", 205, 84),
      banana: newToy("banana", "hanging", 340, 92),
    },
    weather: { cold: 0, hot: 0, dusk: 0, race: 0 },
    wobble: swing(0, 210, 7),
    shake: 0,
    puffs: [],
    camera: { x: 0, goal: undefined, speed: 0, zoom: 0, zoomSpeed: 0 },
    selected: undefined,
    isFollowing: false,
    speaker: undefined,
  };
}

function newToy(id: ToyId, kind: Toy["kind"], home: number, hangs = 0): Toy {
  return {
    id,
    kind,
    home,
    x: home,
    hangs,
    grow: swing(1, 190, 13),
    length: swing(0, 130, 12),
    lift: swing(0, 14, 6),
    press: swing(0, 170, 10),
    pace: 0,
    paceTo: 0,
    hop: 0,
    hopSpeed: 0,
    stride: 0,
    striding: 0,
    touched: 0,
    refusing: 0,
    walkTo: undefined,
    fear: 0,
    fearTo: 0,
    flick: 0,
    ears: swing(0, 120, 9),
    eyes: { open: 1, openTo: 1, wide: 0, wideTo: 0, x: 0, xTo: 0, y: 0, yTo: 0, blinkIn: 2 },
    order: 0,
    qualities: new Set(),
    stretching: undefined,
  };
}

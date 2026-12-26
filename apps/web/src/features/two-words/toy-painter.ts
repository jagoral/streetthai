import { paintAnimal, type AnimalPose } from "./animal-painter.ts";
import { clamp, mix } from "./motion-tools.ts";
import { paint, type Drawing, type StreetDrawings, type Thing } from "./street-drawings.ts";
import {
  animalUnit,
  legsApart,
  nearest,
  streetLength,
  streetScale,
  toySizes,
  type StreetView,
  type Toy,
  type ToyWorld,
} from "./toy-street.ts";
import type { Animal, ToyId } from "./two-words-library.ts";

/** The canvas, in CSS px. */
export interface CanvasView extends StreetView {
  readonly height: number;
  readonly pixelRatio: number;
}

export interface ToyPainter {
  /** `hint` is the thing that the ball jumps over, so that somebody touches it. */
  paint(view: CanvasView, hint: ToyId | undefined): void;
  /** What somebody touches at a place on the screen. */
  at(x: number, y: number): ToyId | "duck" | "wish" | undefined;
  /** How many CSS px one unit of the street has now. */
  scale(): number;
}

export function createToyPainter(
  context: CanvasRenderingContext2D,
  drawings: StreetDrawings,
  world: ToyWorld,
): ToyPainter {
  const { toys, weather, camera } = world;
  const everything = Object.values(toys);
  let boxes: Box[] = [];
  let scale = 1;
  let view: CanvasView = { width: 390, height: 844, ground: 600, pixelRatio: 1 };
  let sinks: readonly Toy[] = [];

  /** How far heavy things press down the street at a place. */
  const sinkAt = (x: number) =>
    sinks.reduce((sum, toy) => {
      const away = nearest(toy.x, x) - x;
      return sum + toy.press.value * 15 * Math.exp(-((away / 82) ** 2));
    }, 0);

  const drawing = (name: Thing, x: number, y: number, size: number) => {
    context.save();
    context.translate(x, y);
    context.scale(size, size);
    paint(context, drawings.things[name]);
    context.restore();
  };

  const paintSky = () => {
    const { width, height, ground } = view;
    const sky = context.createLinearGradient(0, 0, 0, ground);
    const [top, low] = skyOf(weather);
    sky.addColorStop(0, top);
    sky.addColorStop(1, low);
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    const span = width + 260;
    for (const [x, y, size, depth] of clouds) {
      const drift = x * (span / 640) - camera.x * scale * depth + world.time * 3;
      drawing("cloud", (((drift % span) + span) % span) - 130, height * y, size);
    }
  };

  const paintSun = () => {
    const { sun } = toys;
    const { width, ground } = view;
    const down = clamp(-sun.lift.value);
    const unit = mix(streetScale(width, ground), scale, down);
    const radius = 23 * sun.grow.value * unit;
    const isRacing = clamp(sun.pace / 0.45);
    const share = (weather.race % 1) + (weather.race < 0 ? 1 : 0);
    const float = clamp(sun.lift.value, 0, 1) * 8;
    const isPhone = width < 700;
    const sway = Math.sin(world.time * 0.7) * float * (isPhone ? 4 : 9);
    const highX = width / 2 + (isPhone ? width * 0.3 : 300) + sway;
    const highY = (isPhone ? Math.min(242, ground * 0.385) : 112) - float * 5;
    const raceX = mix(-radius * 2, width + radius * 2, share);
    const raceY = ground - Math.sin(share * Math.PI) * (ground - 245);
    const lowX = width / 2 + (nearest(sun.x, camera.x) - camera.x) * scale;
    const lowY = ground + (24 + sinkAt(sun.x)) * scale - radius * 0.86 - sun.hop * scale;
    const refusal = Math.sin(world.time * 19) * 9 * sun.refusing;
    const x = mix(mix(highX, raceX, isRacing), lowX, down) + refusal;
    const y = mix(mix(highY, raceY, isRacing), lowY, down * down);
    const pressed = sun.press.value * 0.2;
    const long = sun.length.value;
    const wide = radius * (long < 0 ? 1 + long * 0.35 : 1) + Math.max(0, long) * 125 * unit;
    const high = radius * (long < 0 ? 1 - long * 0.12 : 1);
    context.save();
    context.translate(x, y);
    context.scale(1 + pressed * 1.3, 1 - pressed);
    if (weather.hot > 0.05) {
      const ray = `rgb(255 226 92 / ${0.35 * weather.hot})`;
      const glow = radius * (1.16 + Math.sin(world.time * 2.4) * 0.03);
      pill(context, wide - radius + glow, high - radius + glow, ray);
    }
    pill(context, wide, high, "#ffd83d");
    paintSunFace(context, Math.min(radius, high), down > 0.5, sun.qualities.has("small"));
    context.restore();
    const [halfWide, halfHigh] = [Math.max(wide, 24), Math.max(high, 24)];
    boxes.push({
      id: "sun",
      x: x - halfWide,
      y: y - halfHigh,
      width: halfWide * 2,
      height: halfHigh * 2,
    });
  };

  const paintHouses = (left: number, right: number) => {
    for (let index = Math.floor(left / lot); index <= right / lot; index++) {
      const which = ((index % 8) + 8) % 8;
      const house = drawings.lots[which];
      if (house === undefined) continue;
      const x = index * lot;
      const lean = world.wobble.value * Math.cos(index * 1.7) * 0.05;
      const slope = (sinkAt(x + lot) - sinkAt(x)) / lot;
      context.save();
      context.translate(x, (sinkAt(x) + sinkAt(x + lot)) / 2);
      context.transform(1, slope, lean - slope, 1, 0, 0);
      paint(context, house);
      if (weather.cold > 0.02) paintSnowOn(context, houseHeights[which] ?? 292, weather.cold);
      context.restore();
    }
  };

  const paintGround = (left: number, right: number) => {
    const snow = weather.cold;
    const bands = [
      { y: -3, fill: blend("#e9edf3", "#ffffff", snow) },
      { y: 14, fill: blend("#c6d0de", "#e6eef6", snow) },
      { y: 17.5, fill: blend("#aab6c8", "#dfe8f2", snow) },
    ];
    const step = (right - left) / 60;
    for (const { y, fill } of bands) {
      context.beginPath();
      context.moveTo(left, 1600);
      for (let x = left; x <= right + step; x += step) context.lineTo(x, y + sinkAt(x));
      context.lineTo(right + step, 1600);
      context.fillStyle = fill;
      context.fill();
    }
  };

  const paintStreetThings = (left: number, right: number) => {
    for (let round = Math.floor(left / streetLength); round <= right / streetLength; round++) {
      const start = round * streetLength;
      for (const x of poles) drawing("pole", start + x, 2 + sinkAt(start + x), 0.92);
      drawing("cart", start + 530, sinkAt(start + 580) - 90, 0.62);
      drawing("scooter", start + 672, sinkAt(start + 695) - 40, 0.3);
      for (const x of [650, 495]) drawing("stool", start + x, sinkAt(start + x) - 16, 0.28);
      paintCables(context, start, world.wobble.value);
    }
  };

  const isSpeaking = (id: ToyId) => world.speaker?.id === id && world.time < world.speaker.until;

  const poseOf = (toy: Toy, animal: Animal): AnimalPose => ({
    animal,
    time: world.time + toy.home,
    length: legsApart(toy),
    height: Math.max(0, toy.lift.value + toy.hop * 0.4),
    growing: toy.grow.speed / toy.grow.value,
    pressed: toy.press.value,
    stride: toy.stride,
    striding: toy.striding,
    flick: toy.flick,
    ears: toy.ears.value,
    eyes: toy.eyes,
    hasSunglasses: weather.hot > 0.5,
    refusing: toy.refusing,
    speaking: isSpeaking(toy.id) ? 0.5 + 0.5 * Math.sin(world.time * 21) : 0,
  });

  const paintPet = (toy: Toy, animal: Animal, x: number) => {
    const unit = animalUnit * toy.grow.value;
    const pose = poseOf(toy, animal);
    const shiver = Math.sin(world.time * 62) * (toy.fear * 1.7 + weather.cold * 0.35);
    const high = Math.max(0, toy.lift.value);
    const drift = Math.sin(world.time * 1.4 + toy.home) * 5 * clamp(high / 60);
    const y = 12 + sinkAt(x) - high - toy.hop + drift;
    const tilt = Math.sin(world.time * 1.1 + toy.home) * 0.1 * clamp(high / 60);
    const half = (Math.min(pose.length, 60) / 2) * unit;
    const span = pose.length * unit;
    ellipse(
      context,
      x - half + span / 2 + 3 * unit,
      14 + sinkAt(x),
      (span / 2 + 22 * unit) * (1 - clamp(high / 260, 0, 0.6)),
      Math.min(7, 5 * unit),
      "rgb(46 64 96 / 0.2)",
    );
    context.save();
    context.translate(x + shiver, y - 45 * unit);
    context.rotate(tilt);
    context.translate(-half, 45 * unit);
    const flat = toy.press.value * 0.1;
    context.scale(unit * (1 + flat), unit * (1 - flat));
    const top = paintAnimal(context, drawings, pose);
    if (toy.id === "cat") {
      context.translate(top.x, top.y + 1);
      const size = duckScale / unit;
      context.scale(size, size);
      context.translate(-4, -29 - toy.hop * 2);
      paint(context, drawings.things.duck);
      boxes.push({ ...boxAround(context, 0, 0, 44), id: "duck" });
    }
    context.restore();
    const grown = 100 * unit;
    addBox(toy, x - half - 14 * unit, y - grown, span + 50 * unit, grown);
  };

  const paintStill = (toy: Toy, look: StillLook, x: number) => {
    const size = toySizes[toy.id];
    const unit = look.scale * toy.grow.value;
    const long = toy.length.value;
    const extra = long >= 0 ? (long * size.long) / unit : look.isSquashed ? 0 : long * look.shorter;
    const squash = look.isSquashed ? 1 + Math.min(0, long) * 0.52 : 1;
    const isWide = look.axis === "x";
    const high = size.height * toy.grow.value * squash + (isWide ? 0 : extra * unit);
    const wide = size.width * toy.grow.value + (isWide ? extra * unit : 0);
    const float = clamp(toy.lift.value / 60);
    const drift = Math.sin(world.time * 1.4 + toy.home) * 5 * float;
    const floor = look.floor + sinkAt(x);
    const hung = -(toy.hangs + size.height) - toy.lift.value;
    const isHung = toy.kind === "hanging";
    const bottom = isHung ? Math.min(floor, hung + high) : floor - Math.max(0, toy.lift.value);
    const y = bottom - toy.hop + drift;
    if (isHung && !toy.qualities.has("heavy") && !toy.qualities.has("light"))
      paintString(context, x, y - high, sinkAt(x));
    const near = clamp(1 - (floor - y) / (isHung ? 70 : 160));
    if (near > 0.02) ellipse(context, x, floor + 1, wide * 0.42 * near, 2.6, "rgb(46 64 96 / 0.2)");
    const sway =
      Math.sin(world.time * 1.1 + toy.home) * 0.1 * float +
      Math.sin(world.time * 24) * 0.07 * toy.touched +
      Math.sin(toy.stride) * 0.1 * toy.striding;
    const bounce = Math.abs(Math.cos(toy.stride)) * 5 * toy.striding * clamp(toy.pace / 60);
    context.save();
    context.translate(x, y - bounce);
    context.rotate(sway);
    const flat = toy.press.value * 0.16;
    const pull = clamp((toy.grow.speed / toy.grow.value) * 0.03, -0.14, 0.18);
    context.scale(unit * (1 + flat - pull * 0.5), unit * (1 - flat + pull) * squash);
    context.translate(-look.middle, -look.foot);
    paintStretched(context, drawings.things[look.name], look, extra);
    if (toy.id === "tuktuk") paintPassengers(context, drawings.things.duck, look.cut, extra);
    context.restore();
    addBox(toy, x - wide / 2, y - high, wide, high);
  };

  const addBox = (toy: Toy, x: number, y: number, width: number, height: number) => {
    const { ground, width: screen } = view;
    const toX = (place: number) => screen / 2 + (place - camera.x) * scale;
    const [wide, high] = [Math.max(width * scale, 44), Math.max(height * scale, 44)];
    boxes.push({
      id: toy.id,
      x: toX(x + width / 2) - wide / 2,
      y: ground + (y + height / 2) * scale - high / 2,
      width: wide,
      height: high,
    });
  };

  const boxAround = (from: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    const place = new DOMPoint(x, y).matrixTransform(from.getTransform());
    const { pixelRatio } = view;
    return {
      x: place.x / pixelRatio - size / 2,
      y: place.y / pixelRatio - size / 2,
      width: size,
      height: size,
    };
  };

  const paintToys = (left: number, right: number) => {
    const sorted = everything
      .filter(({ kind }) => kind !== "sun")
      .toSorted((one, other) => layerOf(one) - layerOf(other) || one.order - other.order);
    for (const toy of sorted) {
      const isLoop = toy.id === "cat" && toy.length.value > 0.4;
      const margin = isLoop ? streetLength : 260;
      const first = nearest(toy.x, camera.x);
      for (const round of [-2, -1, 0, 1, 2]) {
        const x = first + round * streetLength;
        if (x < left - margin || x > right + margin) continue;
        if (toy.kind === "animal") paintPet(toy, animalOf(toy.id), x);
        else paintStill(toy, stillLooks[stillOf(toy.id)], x);
      }
    }
  };

  const paintFront = () => {
    for (const puff of world.puffs) {
      const age = puff.age / puff.life;
      const radius = puff.radius * (0.5 + age);
      context.globalAlpha = (1 - age) * 0.9;
      const x = nearest(puff.x, camera.x);
      ellipse(context, x, puff.y + 12, radius, radius * 0.85, "#ffffff");
    }
    context.globalAlpha = 1;
  };

  const paintSnowfall = () => {
    if (weather.cold < 0.03) return;
    const { width, ground, height } = view;
    context.fillStyle = "#ffffff";
    context.globalAlpha = clamp(weather.cold * 1.2);
    const count = Math.round(width / 5);
    for (let index = 0; index < count; index++) {
      const speed = 46 + ((index * 37) % 50);
      const x = (index * 97.3 + Math.sin(world.time * 0.9 + index) * 22 - camera.x * scale) % width;
      const y = (index * 61.7 + world.time * speed) % (ground + 40);
      const size = 1.6 + ((index * 13) % 10) / 4;
      context.beginPath();
      context.arc((x + width) % width, Math.min(y, height), size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  };

  /** Who wants something has a bubble over the head. A touch on it says the sentence again. */
  const paintBubble = (id: ToyId) => {
    const places = boxes.filter((box) => box.id === id);
    const middle = view.width / 2;
    const box = places.toSorted(
      (one, other) =>
        Math.abs(one.x + one.width / 2 - middle) - Math.abs(other.x + other.width / 2 - middle),
    )[0];
    if (box === undefined) return;
    const x = clamp(box.x + box.width * 0.72, 40, view.width - 40);
    const y = Math.max(250, box.y - 34);
    const beat = isSpeaking(id) ? 1 + Math.sin(world.time * 14) * 0.06 : 1;
    context.save();
    context.translate(x, y);
    context.scale(beat, beat);
    context.fillStyle = "#ffffff";
    context.beginPath();
    context.moveTo(-14, 18);
    context.lineTo(-20, 38);
    context.lineTo(4, 24);
    context.fill();
    ellipse(context, 0, 0, 28, 26, "#ffffff");
    context.fillStyle = "#112d4e";
    context.beginPath();
    context.moveTo(-14, -5);
    context.lineTo(-8, -5);
    context.lineTo(0, -12);
    context.lineTo(0, 12);
    context.lineTo(-8, 5);
    context.lineTo(-14, 5);
    context.fill();
    context.strokeStyle = "#112d4e";
    context.lineWidth = 3;
    context.lineCap = "round";
    for (const [index, radius] of [7, 13].entries()) {
      context.globalAlpha = isSpeaking(id) ? clamp(Math.sin(world.time * 9 - index) + 0.8) : 1;
      context.beginPath();
      context.arc(1, 0, radius, -0.8, 0.8);
      context.stroke();
    }
    context.restore();
    boxes.push({ id: "wish", x: x - 32, y: y - 32, width: 64, height: 70 });
  };

  /** Somebody who touches the ball means the thing under it. */
  const paintHintBall = (hint: ToyId, x: number, y: number) => {
    paintBall(context, x, y);
    boxes.push({ id: hint, x: x - 24, y: y - 24, width: 48, height: 48 });
  };

  const paintHint = (hint: ToyId) => {
    const box = boxes.find(({ id }) => id === hint);
    const { width, ground } = view;
    const jump = Math.abs(Math.sin(world.time * 5.2)) * 14;
    if (box !== undefined && box.x + box.width > 30 && box.x < width - 30) {
      const isUnderWords = box.y < 230;
      const top = isUnderWords ? box.y + box.height + 34 : box.y - 16;
      paintHintBall(hint, clamp(box.x + box.width / 2, 24, width - 24), top - jump);
      return;
    }
    const toy = toys[hint];
    const isRight = nearest(toy.x, camera.x) > camera.x;
    paintHintBall(hint, isRight ? width - 26 + jump * 0.6 : 26 - jump * 0.6, ground - 60);
  };

  return {
    paint(next, hint) {
      view = next;
      const { width, ground, pixelRatio } = view;
      boxes = [];
      sinks = everything.filter(({ press }) => Math.abs(press.value) > 0.01);
      scale = streetScale(width, ground) * Math.exp(camera.zoom);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      paintSky();
      const isDown = toys.sun.lift.value < -0.35;
      if (!isDown) paintSun();
      const shake = world.shake * 6;
      context.save();
      context.translate(
        width / 2 + Math.sin(world.time * 71) * shake,
        ground + Math.sin(world.time * 83 + 1) * shake,
      );
      context.scale(scale, scale);
      context.translate(-camera.x, 0);
      const left = camera.x - width / 2 / scale - 40;
      const right = camera.x + width / 2 / scale + 40;
      paintHouses(left, right);
      paintGround(left, right);
      paintStreetThings(left, right);
      paintToys(left, right);
      paintFront();
      context.restore();
      if (isDown) paintSun();
      paintSnowfall();
      if (world.speaker !== undefined) paintBubble(world.speaker.id);
      if (hint !== undefined) paintHint(hint);
    },
    at(x, y) {
      const isIn = (box: Box) =>
        x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
      const first = ["wish", "duck"].flatMap((id) =>
        boxes.filter((box) => box.id === id && isIn(box)),
      )[0];
      return first?.id ?? boxes.findLast(isIn)?.id;
    },
    scale: () => scale,
  };
}

interface Box {
  readonly id: ToyId | "duck" | "wish";
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A drawing that gets longer in the middle: everything on one side of `cut` moves away from the other side. */
interface StillLook {
  readonly name: Thing;
  readonly scale: number;
  readonly axis: "x" | "y";
  readonly cut: number;
  /** Where it is cut when it gets shorter, if that is another place. */
  readonly shortCut?: number;
  /** How much is left out in the middle when it is short, in units of the drawing. */
  readonly shorter: number;
  /** Pressed flat as a whole when it is short, because its lines are not straight. */
  readonly isSquashed?: boolean;
  readonly middle: number;
  /** The bottom of the drawing. */
  readonly foot: number;
  /** Where the bottom stands in the street. */
  readonly floor: number;
}

type StillId = Exclude<ToyId, Animal | "sun">;

const stillLooks: Readonly<Record<StillId, StillLook>> = {
  tuktuk: {
    name: "tuk",
    scale: 0.56,
    axis: "x",
    cut: 58,
    shortCut: 77.5,
    shorter: 27,
    middle: 80,
    foot: 145,
    floor: 32,
  },
  chair: {
    name: "stool",
    scale: 0.52,
    axis: "x",
    cut: 0,
    shorter: 0,
    middle: 0,
    foot: 56,
    floor: 10,
  },
  tree: {
    name: "palm",
    scale: 0.98,
    axis: "y",
    cut: 50,
    shorter: 62,
    middle: 0,
    foot: 110,
    floor: 3,
  },
  shirt: { name: "tee", scale: 1, axis: "y", cut: 8, shorter: 14, middle: 0, foot: 20, floor: 14 },
  mango: {
    name: "mango",
    isSquashed: true,
    scale: 0.6,
    axis: "y",
    cut: 2,
    shorter: 26,
    middle: 0,
    foot: 33,
    floor: 14,
  },
  banana: {
    name: "banana",
    isSquashed: true,
    scale: 0.62,
    axis: "y",
    cut: 24,
    shorter: 26,
    middle: 0,
    foot: 55,
    floor: 14,
  },
};

const lot = 112.5;

const houseHeights = [156, 224, 156, 224, 224, 156, 224, 224];

const poles = [160, 610];

const duckScale = 0.2;

const clouds = [
  [60, 0.22, 0.8, 0.03],
  [330, 0.31, 0.6, 0.045],
  [210, 0.05, 0.55, 0.025],
  [520, 0.26, 0.9, 0.035],
] as const;

function animalOf(id: ToyId): Animal {
  return id === "dog" || id === "elephant" ? id : "cat";
}

function stillOf(id: ToyId): StillId {
  return id === "tuktuk" || id === "tree" || id === "shirt" || id === "mango" || id === "banana"
    ? id
    : "chair";
}

/** What stands behind and what in front. A thing that has fallen down lies in front of all others. */
function layerOf({ id, kind, qualities, length }: Toy): number {
  if (id === "tree") return 0;
  if (id === "tuktuk") return 4;
  if (id === "cat" && length.value > 0.4) return 2.5;
  if (kind === "hanging") return qualities.has("heavy") ? 5 : qualities.has("big") ? 4.5 : 1;
  return kind === "animal" ? 3 : 2;
}

/**
 * Paints a drawing that is longer by `extra`, or shorter when it is less than 0. The middle line of the drawing is
 * pulled apart, so wheels, legs and leaves keep their shape. A tall thing grows up from its foot.
 */
function paintStretched(
  context: CanvasRenderingContext2D,
  drawing: Drawing,
  { axis, cut: longCut, shortCut = longCut }: StillLook,
  extra: number,
): void {
  const cut = extra < 0 ? shortCut : longCut;
  if (Math.abs(extra) < 0.6) {
    paint(context, drawing);
    return;
  }
  const isWide = axis === "x";
  const missing = Math.max(0, -extra) / 2;
  const [before, behind] = isWide ? [-extra / 2, extra / 2] : [-extra, 0];
  const part = (from: number, to: number, move: number, stretch = 1) => {
    context.save();
    const start = stretch === 1 ? 0 : from;
    if (isWide) context.translate(move + start, 0);
    else context.translate(0, move + start);
    context.scale(isWide ? stretch : 1, isWide ? 1 : stretch);
    if (isWide) context.translate(-start, 0);
    else context.translate(0, -start);
    context.beginPath();
    if (isWide) context.rect(from, -400, to - from, 800);
    else context.rect(-400, from, 800, to - from);
    context.clip();
    paint(context, drawing);
    context.restore();
  };
  if (extra > 0) part(cut, cut + 1, before, extra + 1.6);
  part(-400, cut - missing + 0.5, before);
  part(cut + missing + 0.3, 400, behind);
}

/** The longer the tuk-tuk, the more ducks sit in it. */
function paintPassengers(
  context: CanvasRenderingContext2D,
  duck: Drawing,
  cut: number,
  extra: number,
): void {
  const count = Math.floor((extra - 10) / 40);
  for (let index = 0; index < count; index++) {
    context.save();
    context.translate(cut - extra / 2 + 30 + index * 40, 87);
    context.scale(0.42, 0.42);
    context.translate(-4, -28);
    paint(context, duck);
    context.restore();
  }
}

function paintSunFace(
  context: CanvasRenderingContext2D,
  radius: number,
  isTired: boolean,
  isCold: boolean,
): void {
  const unit = radius / 20;
  context.strokeStyle = "#33201c";
  context.lineCap = "round";
  context.lineWidth = 1.6 * unit;
  for (const side of [-1, 1]) {
    if (!isTired) {
      ellipse(context, side * 6 * unit, -2 * unit, 1.7 * unit, 2.3 * unit, "#33201c");
      continue;
    }
    context.beginPath();
    context.moveTo((side * 7 - 3.4) * unit, -1 * unit);
    context.lineTo((side * 7 + 3.4) * unit, -1 * unit);
    context.stroke();
  }
  context.beginPath();
  if (isTired || isCold) {
    context.moveTo(-3.5 * unit, 7 * unit);
    context.lineTo(3.5 * unit, 7 * unit);
  } else context.arc(0, 2 * unit, 5 * unit, 0.3, Math.PI - 0.3);
  context.stroke();
}

/** Snow on the roof, on the signs and on the shade over the shop. */
function paintSnowOn(context: CanvasRenderingContext2D, high: number, cold: number): void {
  context.globalAlpha = clamp(cold * 1.3);
  context.fillStyle = "#ffffff";
  for (const [y, deep] of [
    [-high - 18, 9],
    [-89, 8],
  ] as const) {
    context.beginPath();
    context.roundRect(-2, y, 116, deep * cold, 4);
    context.fill();
    for (const [x, wide] of [
      [8, 15],
      [38, 20],
      [76, 13],
      [94, 16],
    ] as const) {
      context.beginPath();
      context.roundRect(x, y, wide, (deep + 5) * cold, 5);
      context.fill();
    }
  }
  context.globalAlpha = 1;
}

function paintString(context: CanvasRenderingContext2D, x: number, y: number, sink: number): void {
  context.strokeStyle = "#5b6780";
  context.lineWidth = 1.1;
  context.beginPath();
  context.moveTo(x, y + 3);
  context.lineTo(x, Math.min(y - 4, -cableHeight + sink));
  context.stroke();
}

const cableHeight = 166;

function paintCables(context: CanvasRenderingContext2D, start: number, wobble: number): void {
  context.strokeStyle = "#5b6780";
  context.lineWidth = 1.1;
  for (const [y, sag] of [
    [218, 14],
    [213, 22],
    [172, 10],
  ] as const) {
    context.beginPath();
    context.moveTo(start - 290, -y);
    context.quadraticCurveTo(start - 65, -y + sag + wobble * 6, start + 160, -y);
    context.quadraticCurveTo(start + 385, -y + sag - wobble * 6, start + 610, -y);
    context.stroke();
  }
}

function skyOf({ cold, hot, dusk }: ToyWorld["weather"]): readonly [string, string] {
  const top = blend(
    blend(blend("#74c4ee", "#9db9d3", cold), "#ffbf5e", hot * 0.8),
    "#f58f68",
    dusk,
  );
  const low = blend(blend(blend("#d6f0fb", "#eef4f9", cold), "#fff1bd", hot), "#ffe0a4", dusk);
  return [top, low];
}

/** A colour between two others, each as `#rrggbb`. */
function blend(from: string, to: string, share: number): string {
  const [start, end] = [channels(from), channels(to)];
  const mixed = start.map((value, index) =>
    Math.round(mix(value, end[index] ?? value, clamp(share)))
      .toString(16)
      .padStart(2, "0"),
  );
  return `#${mixed.join("")}`;
}

function channels(colour: string): readonly number[] {
  return [1, 3, 5].map((start) => Number.parseInt(colour.slice(start, start + 2), 16));
}

function paintBall(context: CanvasRenderingContext2D, x: number, y: number): void {
  ellipse(context, x, y, 13, 13, "#ffffff");
  ellipse(context, x, y, 11, 11, "#e8273c");
  ellipse(context, x - 3.4, y - 3.8, 2.9, 2, "#ffb3b8");
}

function pill(context: CanvasRenderingContext2D, wide: number, high: number, fill: string): void {
  context.beginPath();
  context.roundRect(-wide, -high, wide * 2, high * 2, Math.max(0, Math.min(wide, high)));
  context.fillStyle = fill;
  context.fill();
}

function ellipse(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  fill: string,
): void {
  context.beginPath();
  context.ellipse(x, y, Math.max(0, radiusX), Math.max(0, radiusY), 0, 0, Math.PI * 2);
  context.fillStyle = fill;
  context.fill();
}

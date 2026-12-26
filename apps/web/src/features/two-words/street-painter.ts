import { paintAnimal } from "./animal-painter.ts";
import { clamp, ease } from "./motion-tools.ts";
import { paint, type StreetDrawings, type Thing } from "./street-drawings.ts";
import { frontOf, scaleOf, streetLength, type StreetWorld } from "./street-world.ts";

/** The part of the screen for the street, in CSS px. */
export interface View {
  readonly width: number;
  readonly height: number;
  /** How far from the top the ground is. */
  readonly ground: number;
  readonly pixelRatio: number;
}

/** What is at a place on the screen that somebody taps. */
export interface StreetPainter {
  paint(view: View): void;
  at(x: number, y: number): "duck" | "animal" | undefined;
}

export function createStreetPainter(
  context: CanvasRenderingContext2D,
  drawings: StreetDrawings,
  world: StreetWorld,
): StreetPainter {
  let duckAt = { x: -99, y: -99 };
  let animalAt = { x: 0, y: 0, width: 0, height: 0 };

  const thing = (name: Thing, x: number, y: number, scale: number) => {
    context.save();
    context.translate(x, y);
    context.scale(scale, scale);
    paint(context, drawings.things[name]);
    context.restore();
  };

  const paintSky = ({ width, height }: View, zoom: number) => {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#74c4ee");
    sky.addColorStop(0.7, "#d6f0fb");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    const rise = world.camera.y * zoom;
    const sun = Math.min(38, width * 0.09);
    circle(context, width * 0.84, height * 0.1 - rise * 0.05 + 6, sun, "#ffd83d");
    const span = width + 260;
    for (const [x, y, scale, depth] of clouds) {
      const drift = x * (span / 640) - world.camera.x * zoom * depth + world.time * 3;
      const place = (((drift % span) + span) % span) - 130;
      thing("cloud", place, height * y - rise * 0.18, scale);
    }
  };

  /** How far a heavy animal has pressed down the street at a place. */
  const sinkAt = (x: number) => {
    const middle = (world.rear + frontOf(world)) / 2;
    return world.dent.value * 17 * Math.exp(-(((x - middle) / 120) ** 2));
  };

  const paintHouses = (left: number, right: number) => {
    for (let index = Math.floor(left / lot); index <= right / lot; index++) {
      const drawing = drawings.lots[((index % 8) + 8) % 8];
      if (drawing === undefined) continue;
      const x = index * lot;
      const near = clamp(1.3 - Math.abs(x + lot / 2 - world.camera.x) / 520, 0.2, 1);
      const lean = world.wobble.value * Math.cos(index * 1.7) * 0.055 * near;
      const slope = (sinkAt(x + lot) - sinkAt(x)) / lot;
      context.save();
      context.translate(x, (sinkAt(x) + sinkAt(x + lot)) / 2);
      context.transform(1, slope, lean - slope, 1, 0, 0);
      paint(context, drawing);
      context.restore();
    }
  };

  const paintGround = (left: number, right: number, zoom: number) => {
    const bands = [
      { y: -3, fill: "#e9edf3" },
      { y: 10, fill: "#c6d0de" },
      { y: 13.4, fill: "#aab6c8" },
    ];
    for (const { y, fill } of bands) {
      context.beginPath();
      context.moveTo(left, 1400);
      const step = (right - left) / 48;
      for (let x = left; x <= right + step; x += step) context.lineTo(x, y + sinkAt(x));
      context.lineTo(right + step, 1400);
      context.fillStyle = fill;
      context.fill();
    }
    context.globalAlpha = clamp(1.9 - zoom);
    context.fillStyle = "#ffffff";
    for (let x = Math.floor(left / 70) * 70; x < right; x += 70) context.fillRect(x, 52, 34, 3.4);
    context.globalAlpha = 1;
  };

  const standing = (name: Thing, x: number, scale: number, foot: number, index: number) => {
    const y = hopOf(world, index) + sinkAt(x);
    ellipse(context, x, 1 + sinkAt(x), 62 * scale, 2, "#c3cdda");
    thing(name, x - 80 * scale, y - foot * scale, scale);
  };

  const paintThings = (left: number, right: number) => {
    for (let round = Math.floor(left / streetLength); round <= right / streetLength; round++) {
      const start = round * streetLength;
      for (const x of [215, 665]) thing("pole", start + x, 2 + sinkAt(start + x), 1);
      standing("scooter", start + 62, 0.29, 137, 1);
      standing("cart", start + 330, 0.62, 146, 2);
      standing("scooter", start + 520, 0.29, 137, 3);
      for (const [x, index] of stools)
        thing("stool", start + x, hopOf(world, index) - 16 + sinkAt(start + x), 0.28);
      thing("palm", start + 610, -104 + sinkAt(start + 610), 0.95);
      thing("palm", start + 780, -88 + sinkAt(start + 780), 0.8);
      paintCables(context, start, world.wobble.value);
    }
  };

  const paintDuck = (x: number, y: number, zoom: number) => {
    const { ahead, jump } = world.duck;
    const walks = ahead > 0.02 && ahead < 0.97 && world.duck.aheadTo === 1;
    const floor = 7 + sinkAt(x);
    const placeX = x + ahead * 52;
    const placeY = y + (floor - y) * ease(ahead * 4) - jump;
    context.save();
    context.translate(placeX, placeY);
    const waddle = walks ? Math.sin(world.time * 11) * 0.12 : 0;
    context.rotate(waddle - world.rush * 0.75);
    context.scale(duckScale, duckScale);
    context.translate(-4, -29);
    paint(context, drawings.things.duck);
    context.restore();
    const place = new DOMPoint(placeX, placeY - 6).matrixTransform(context.getTransform());
    duckAt = { x: place.x, y: place.y };
    return zoom;
  };

  const paintOne = (rear: number, zoom: number) => {
    const scale = scaleOf(world);
    const length = world.length.value;
    const height = Math.max(0, world.height.value);
    const calm = clamp(height / 100);
    const bob = Math.sin(world.time * 1.5) * 7 * calm;
    const middle = rear + (length / 2) * scale;
    const turn = world.turn < 1 ? Math.abs(Math.cos(ease(world.turn) * Math.PI)) : 1;
    context.save();
    context.translate(middle, 6 - height + bob + sinkAt(middle));
    context.translate(0, -45 * scale);
    const tilt = clamp(world.height.speed * 0.0012, -0.2, 0.2) * calm;
    context.rotate(Math.sin(world.time * 1.1) * 0.09 * calm - tilt);
    context.translate(0, 45 * scale);
    context.scale(scale * Math.max(0.05, turn), scale);
    context.translate(-length / 2, 0);
    const before = context.getTransform();
    const top = paintAnimal(context, drawings, world);
    const crown = new DOMPoint(top.x, top.y).matrixTransform(before);
    context.restore();
    const inStreet = crown.matrixTransform(context.getTransform().inverse());
    paintDuck(inStreet.x, inStreet.y + 0.6 * scale - world.hop * 0.5, zoom);
  };

  const paintAnimals = (left: number, right: number, zoom: number) => {
    const scale = scaleOf(world);
    const length = world.length.value;
    const isLong = length > 200;
    const rounds = isLong ? [1, 0, -1] : [0];
    const seen = rounds
      .map((round) => world.rear + round * streetLength)
      .filter((rear) => rear < right + 60 * scale && rear + (length + 60) * scale > left);
    const thin = clamp(1 - world.height.value / 260, 0.25, 1);
    for (const rear of seen) {
      const middle = rear + (length / 2 + 3) * scale;
      const wide = (length / 2 + 24) * scale * thin;
      const y = 6 + Math.min(2, scale) + sinkAt(middle);
      ellipse(context, middle, y, wide, Math.min(9, 5 * scale) * thin, "rgb(46 64 96 / 0.22)");
    }
    for (const rear of seen) paintOne(rear, zoom);
    animalAt = {
      x: world.rear - 20 * scale,
      y: -world.height.value - 108 * scale,
      width: (length + 60) * scale,
      height: 112 * scale,
    };
  };

  const paintFront = ({ width, ground }: View, zoom: number) => {
    if (world.tuktuk !== undefined && zoom < 3) {
      const y = 40 - world.hop + Math.sin(world.time * 30) * 0.3;
      ellipse(context, world.tuktuk, 41, 34, 3, "#8f9cb2");
      thing("tuk", world.tuktuk - 40, y - 72.5, 0.5);
    }
    for (const puff of world.puffs) {
      const age = puff.age / puff.life;
      const radius = puff.radius * (0.5 + age);
      context.globalAlpha = (1 - age) * 0.9;
      ellipse(context, puff.x, puff.y, radius, radius * 0.85, "#ffffff");
    }
    context.globalAlpha = 1;
    return { width, ground };
  };

  const paintRush = ({ width, ground }: View) => {
    if (world.rush < 0.5) return;
    context.fillStyle = "rgb(255 255 255 / 0.55)";
    for (let index = 0; index < 9; index++) {
      const speed = 1500 + ((index * 379) % 700);
      const span = width + 300;
      const x = width + 100 - ((world.time * speed + index * 233) % span);
      context.fillRect(x, ground - 26 - ((index * 97) % 210), 90 + ((index * 53) % 80), 2.4);
    }
  };

  let toStreet = new DOMMatrix();

  return {
    paint(view) {
      const { width, ground, pixelRatio } = view;
      const zoom = Math.exp(world.camera.zoom) * Math.min(Math.max(width / 390, 0.8), ground / 600);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
      paintSky(view, zoom);
      const shake = world.shake * 7;
      context.save();
      context.translate(
        width / 2 + Math.sin(world.time * 71) * shake,
        ground + Math.sin(world.time * 83 + 1) * shake,
      );
      context.scale(zoom, zoom);
      context.translate(-world.camera.x, -world.camera.y);
      toStreet = context.getTransform().inverse();
      const left = world.camera.x - width / 2 / zoom - 40;
      const right = world.camera.x + width / 2 / zoom + 40;
      paintHills(context, world.camera.x, left, right);
      paintHouses(left, right);
      paintGround(left, right, zoom);
      paintThings(left, right);
      paintAnimals(left, right, zoom);
      paintFront(view, zoom);
      context.restore();
      paintRush(view);
    },
    at(x, y) {
      const { a } = context.getTransform();
      const device = new DOMPoint(x * a, y * a);
      if (Math.hypot(device.x - duckAt.x, device.y - duckAt.y) < 30 * a) return "duck";
      const place = device.matrixTransform(toStreet);
      const isInside =
        place.x > animalAt.x &&
        place.x < animalAt.x + animalAt.width &&
        place.y > animalAt.y &&
        place.y < animalAt.y + animalAt.height;
      return isInside ? "animal" : undefined;
    },
  };
}

const lot = 112.5;

const duckScale = 0.2;

const clouds = [
  [60, 0.2, 0.8, 0.03],
  [330, 0.33, 0.6, 0.045],
  [210, 0.07, 0.55, 0.025],
  [520, 0.25, 0.9, 0.035],
] as const;

const stools = [
  [395, 4],
  [417, 5],
  [-40, 6],
] as const;

/** Things on the pavement hop when the ground shakes, each one a little differently. */
function hopOf({ hop }: StreetWorld, index: number): number {
  return -hop * (0.5 + ((index * 37) % 10) / 12);
}

function paintHills(
  context: CanvasRenderingContext2D,
  camera: number,
  left: number,
  right: number,
): void {
  const slide = camera * 0.4;
  for (
    let index = Math.floor((left - slide) / 260) - 1;
    index <= (right - slide) / 260 + 1;
    index++
  ) {
    const high = 150 + (((index % 3) + 3) % 3) * 18;
    ellipse(context, index * 260 + slide, 8, 190, high, "#a9d59a");
  }
}

function paintCables(context: CanvasRenderingContext2D, start: number, wobble: number): void {
  context.strokeStyle = "#5b6780";
  context.lineWidth = 1.1;
  for (const [y, sag] of [
    [236, 16],
    [231, 24],
    [226, 30],
  ] as const) {
    context.beginPath();
    context.moveTo(start - 235, -y);
    context.quadraticCurveTo(start - 10, -y + sag + wobble * 6, start + 215, -y);
    context.quadraticCurveTo(start + 440, -y + sag + 4 - wobble * 6, start + 665, -y);
    context.stroke();
  }
}

function circle(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  fill: string,
): void {
  ellipse(context, x, y, radius, radius, fill);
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

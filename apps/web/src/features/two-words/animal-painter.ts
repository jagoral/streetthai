import { clamp, ease, mix } from "./motion-tools.ts";
import { paint, type StreetDrawings } from "./street-drawings.ts";
import type { Animal } from "./two-words-library.ts";

/** How an animal stands at one moment. */
export interface AnimalPose {
  readonly animal: Animal;
  readonly time: number;
  /** From the back legs to the front legs. */
  readonly length: number;
  /** How high above the street it is, in units of the street. */
  readonly height: number;
  /** How fast it grows, which stretches it for a moment. */
  readonly growing: number;
  /** 1 while it is heavy and pressed down. */
  readonly pressed: number;
  readonly stride: number;
  /** 1 while its legs run. */
  readonly striding: number;
  readonly flick: number;
  readonly ears: number;
  readonly eyes: Eyes;
  readonly hasSunglasses: boolean;
  /** From 1 to 0 while it shakes its head. */
  readonly refusing: number;
  /** 1 while its mouth is open to speak. */
  readonly speaking: number;
}

export interface Eyes {
  readonly open: number;
  readonly wide: number;
  /** Where it looks, from -1 to 1. */
  readonly x: number;
  readonly y: number;
}

/** Where the top of the head is, in units of the animal. */
export interface HeadTop {
  readonly x: number;
  readonly y: number;
}

/**
 * Paints the animal with its back foot at 0, 0, looking to the right. It is about 100 high, and `length` is
 * how far the front legs stand from the back legs, so the same animal can be as long as the street.
 */
export function paintAnimal(
  context: CanvasRenderingContext2D,
  { heads }: Pick<StreetDrawings, "heads">,
  pose: AnimalPose,
): HeadTop {
  const look = looks[pose.animal];
  const length = pose.length;
  const air = clamp(pose.height / 40);
  const squash = clamp(pose.growing * 0.035, -0.16, 0.2) - pose.pressed * 0.2;
  const breath = Math.sin(pose.time * 2.1) * 0.6;
  const body = bodyOf(pose, look);
  context.save();
  context.scale(1 - squash * 0.75, 1 + squash);
  paintTail(context, pose, look);
  paintLeg(context, pose, look, { x: 13, isFar: true, phase: 1.4, isFront: false, air });
  paintLeg(context, pose, look, { x: length - 1, isFar: true, phase: 3.6, isFront: true, air });
  paintBody(context, look, body, breath);
  paintLeg(context, pose, look, { x: 4, isFar: false, phase: 0, isFront: false, air });
  paintLeg(context, pose, look, { x: length - 12, isFar: false, phase: 2.2, isFront: true, air });

  const x = length + 7;
  const y = -body.top - 7 + waveAt(pose, length) - breath;
  context.save();
  context.translate(x, y);
  const nod = clamp(pose.ears * 0.12, -0.2, 0.2);
  context.rotate(Math.sin(pose.time * 1.3) * 0.02 + pose.eyes.x * 0.05 + nod);
  context.translate(Math.sin(pose.time * 19) * 7 * pose.refusing, 0);
  context.scale(look.head, look.head);
  paint(context, heads[pose.animal]);
  if (pose.hasSunglasses) paintSunglasses(context, look);
  else paintEyes(context, pose, look);
  if (look.mouth !== undefined)
    paintMouth(context, Math.max(pose.eyes.wide, pose.speaking), look.mouth);
  context.restore();
  context.restore();
  return { x: x * (1 - squash * 0.75), y: (y - look.crown) * (1 + squash) };
}

interface Look {
  readonly coat: string;
  readonly shade: string;
  readonly paw: string;
  readonly leg: number;
  readonly body: number;
  readonly belly: number;
  readonly tail: number;
  readonly head: number;
  /** From the middle of the head to the place of the duck. */
  readonly crown: number;
  readonly eyeX: number;
  readonly eyeY: number;
  readonly eye: number;
  readonly mouth?: number;
  readonly isStriped: boolean;
}

const looks: Readonly<Record<Animal, Look>> = {
  cat: {
    coat: "#f0b368",
    shade: "#d2914a",
    paw: "#fdf0d8",
    leg: 12,
    body: 38,
    belly: 25,
    tail: 9,
    head: 1,
    crown: 19,
    eyeX: 13,
    eyeY: 0,
    eye: 6.8,
    mouth: 13,
    isStriped: true,
  },
  elephant: {
    coat: "#93a2b8",
    shade: "#76869f",
    paw: "#d5dce6",
    leg: 17,
    body: 48,
    belly: 22,
    tail: 3.6,
    head: 0.66,
    crown: 31,
    eyeX: 19,
    eyeY: -9,
    eye: 6.4,
    isStriped: false,
  },
  dog: {
    coat: "#e0a15e",
    shade: "#b9783c",
    paw: "#f6e3c4",
    leg: 12,
    body: 36,
    belly: 25,
    tail: 8,
    head: 1,
    crown: 21,
    eyeX: 11,
    eyeY: -3,
    eye: 5.4,
    mouth: 11,
    isStriped: false,
  },
};

const line = "#33201c";

interface Body {
  readonly top: number;
  readonly belly: number;
  readonly back: number;
  readonly front: number;
  /** Points along the body, each with how far it is moved up or down. */
  readonly spine: readonly Point[];
}

interface Point {
  readonly x: number;
  readonly y: number;
}

function bodyOf(pose: AnimalPose, look: Look): Body {
  const length = pose.length;
  const [back, front, half] = [-3, length + 9, look.body / 2];
  const count = length > 110 ? Math.ceil(length / 26) : 6;
  const spine = Array.from({ length: count + 1 }, (_, index) => {
    const x = mix(back + half * 0.8, front - half * 0.8, index / count);
    return { x, y: waveAt(pose, x) };
  });
  return { top: look.belly + look.body, belly: look.belly, back, front, spine };
}

/** A long body moves like a wave while it runs. */
function waveAt({ length, striding, time }: AnimalPose, x: number): number {
  if (length <= 110) return 0;
  return (
    Math.sin(x * 0.012 - time * 7) * 3.2 * striding + Math.sin(x * 0.009 + 1) * 1.6 * (1 - striding)
  );
}

function paintBody(
  context: CanvasRenderingContext2D,
  look: Look,
  { top, belly, back, front, spine }: Body,
  breath: number,
): void {
  const half = look.body / 2;
  const [first, last] = [spine[0]?.y ?? 0, spine.at(-1)?.y ?? 0];
  context.beginPath();
  context.moveTo(back + half * 0.8, -top + first);
  for (const { x, y } of spine) context.lineTo(x, -top + y);
  const nose = front + half * 0.35;
  context.bezierCurveTo(nose, -top + last, nose, -belly + last, front - half * 0.8, -belly + last);
  for (const { x, y } of spine.toReversed()) context.lineTo(x, -belly + y + breath * 0.5);
  const rump = back - half * 0.45;
  context.bezierCurveTo(rump, -belly + first, rump, -top + first, back + half * 0.8, -top + first);
  context.closePath();
  context.fillStyle = look.coat;
  context.fill();
  context.save();
  context.clip();
  context.beginPath();
  context.moveTo(back - 20, -belly - 8);
  for (const { x, y } of spine) context.lineTo(x, -belly - 8 + y);
  context.lineTo(front + 20, -belly - 8 + last);
  context.lineTo(front + 20, 0);
  context.lineTo(back - 20, 0);
  context.fillStyle = look.shade;
  context.fill();
  if (look.isStriped) paintStripes(context, look, front - 25, top, spine);
  context.restore();
}

function paintStripes(
  context: CanvasRenderingContext2D,
  { shade }: Look,
  end: number,
  top: number,
  spine: readonly Point[],
): void {
  const [start, finish] = [spine[0]?.x ?? 0, spine.at(-1)?.x ?? 1];
  context.strokeStyle = shade;
  context.lineWidth = 5;
  context.lineCap = "round";
  for (let x = 10, index = 0; x < end; x += 14, index++) {
    const near = Math.round(((x - start) / (finish - start)) * (spine.length - 1));
    const y = spine[clamp(near, 0, spine.length - 1)]?.y ?? 0;
    context.beginPath();
    context.moveTo(x, -top - 4 + y);
    context.quadraticCurveTo(x + 3, -top + 7 + y, x + 1, -top + 13 + (index % 2) * 5 + y);
    context.stroke();
  }
}

function paintTail(context: CanvasRenderingContext2D, pose: AnimalPose, look: Look): void {
  const flick = ease(pose.flick > 0.5 ? (1 - pose.flick) * 2 : pose.flick * 2);
  const sway = Math.sin(pose.time * 2.6) * 5;
  const root = -(look.belly + look.body - 9);
  context.beginPath();
  context.moveTo(1, root);
  if (look.tail < 5) context.quadraticCurveTo(-13, root + 4, -12 + sway * 0.5, root + 22);
  else
    context.bezierCurveTo(
      -20,
      root + 6 - flick * 14,
      -22 - flick * 16,
      root - 16 + sway * 0.4,
      -10 - flick * 22 + sway * 0.7,
      root - 30 + flick * 16,
    );
  context.strokeStyle = look.shade;
  context.lineWidth = look.tail;
  context.lineCap = "round";
  context.stroke();
  if (look.tail < 5) dot(context, -12 + sway * 0.5, root + 24, 3, 5, "#5f6d85");
}

interface Leg {
  readonly x: number;
  readonly isFar: boolean;
  readonly phase: number;
  readonly isFront: boolean;
  /** 1 while the animal is high above the street. */
  readonly air: number;
}

function paintLeg(
  context: CanvasRenderingContext2D,
  pose: AnimalPose,
  look: Look,
  { x, isFar, phase, isFront, air }: Leg,
): void {
  const isStill = !isFront && pose.length > 110;
  const stride = isStill ? 0 : pose.striding;
  const step = pose.stride + phase;
  const dangle = air * (Math.sin(pose.time * 2.4 + phase) * 0.24 + (isFront ? -0.12 : 0.16));
  const height = look.belly + 14;
  const lift = stride * Math.max(0, Math.cos(step)) * 6;
  const corners = [2, 2, look.leg * 0.42, look.leg * 0.42];
  context.save();
  context.translate(x, -height);
  context.rotate(Math.sin(step) * 0.62 * stride + dangle);
  context.beginPath();
  context.roundRect(-look.leg / 2, 0, look.leg, height - lift, corners);
  context.fillStyle = isFar ? look.shade : look.coat;
  context.fill();
  if (!isFar) {
    context.clip();
    const paw = look.isStriped || look.mouth !== undefined ? 7 : 3;
    context.fillStyle = look.paw;
    context.fillRect(-look.leg / 2, height - lift - paw, look.leg, paw + 2);
  }
  context.restore();
}

function paintEyes(context: CanvasRenderingContext2D, { eyes }: AnimalPose, look: Look): void {
  const open = clamp(eyes.open);
  const radius = look.eye * (1 + eyes.wide * 0.22);
  for (const x of [-look.eyeX, look.eyeX]) {
    const y = look.eyeY;
    context.strokeStyle = line;
    context.lineCap = "round";
    if (open < 0.16) {
      context.beginPath();
      context.moveTo(x - radius * 0.85, y + 1);
      context.quadraticCurveTo(x, y + radius * 0.75, x + radius * 0.85, y + 1);
      context.lineWidth = 2.2;
      context.stroke();
      continue;
    }
    const lid = y - radius * 1.05 + radius * 1.7 * (1 - open);
    context.save();
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = "#ffffff";
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    const pupil = radius * (0.7 - eyes.wide * 0.22);
    const [pupilX, pupilY] = [x + eyes.x * radius * 0.34, y + eyes.y * radius * 0.34];
    dot(context, pupilX, pupilY, pupil, pupil, line);
    dot(
      context,
      pupilX + pupil * 0.34,
      pupilY - pupil * 0.38,
      pupil * 0.26,
      pupil * 0.26,
      "#ffffff",
    );
    if (open < 0.95) {
      context.fillStyle = look.coat;
      context.fillRect(x - radius - 1, y - radius * 1.4, radius * 2 + 2, lid - y + radius * 1.4);
    }
    context.restore();
    if (open < 0.95) {
      const half = Math.sqrt(Math.max(0, radius ** 2 - (lid - y) ** 2));
      context.beginPath();
      context.moveTo(x - half, lid);
      context.lineTo(x + half, lid);
      context.lineWidth = 1.7;
      context.stroke();
    }
  }
}

function paintMouth(context: CanvasRenderingContext2D, wide: number, y: number): void {
  if (wide > 0.55) {
    dot(context, 0, y + 5, 3.4 * wide, 4.2 * wide, "#7a2b2a");
    return;
  }
  context.strokeStyle = "#6d5139";
  context.lineCap = "round";
  context.lineWidth = 1.7;
  context.beginPath();
  context.moveTo(0, y);
  context.lineTo(0, y + 2);
  context.moveTo(-5.8, y + 2);
  context.quadraticCurveTo(-3, y + 6.2, 0, y + 2);
  context.quadraticCurveTo(3, y + 6.2, 5.8, y + 2);
  context.stroke();
}

function paintSunglasses(context: CanvasRenderingContext2D, look: Look): void {
  const [wide, high] = [look.eye * 1.45, look.eye * 1.15];
  context.fillStyle = "#1b2433";
  for (const x of [-look.eyeX, look.eyeX]) {
    context.beginPath();
    context.roundRect(x - wide, look.eyeY - high * 0.8, wide * 2, high * 2, [3, 3, wide, wide]);
    context.fill();
  }
  context.strokeStyle = "#1b2433";
  context.lineWidth = 2.6;
  context.beginPath();
  context.moveTo(-look.eyeX * 2.1, look.eyeY - high * 0.5);
  context.lineTo(look.eyeX * 2.1, look.eyeY - high * 0.5);
  context.stroke();
  context.strokeStyle = "#ffffff";
  context.lineWidth = 1.5;
  for (const x of [-look.eyeX, look.eyeX]) {
    context.beginPath();
    context.moveTo(x - wide * 0.5, look.eyeY + high * 0.3);
    context.lineTo(x - wide * 0.05, look.eyeY - high * 0.35);
    context.stroke();
  }
}

function dot(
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

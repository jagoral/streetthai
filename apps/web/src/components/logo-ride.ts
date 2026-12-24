/** How the mark stands at one moment, in units of its path data. */
export interface LogoPose {
  /** The centre of the ball. */
  readonly ball: Point;
  /** The scale of the ball, which stays round while the letter gives. */
  readonly ballSize: number;
  /** The scale of the letter from its feet, and its lean in degrees. */
  readonly width: number;
  readonly height: number;
  readonly lean: number;
}

export interface LogoRide {
  /**
   * Winds up and sends the ball out of its ring, over the letter as a voice over a phrase, and home.
   * During the ride it knocks the ball up from where it is, once it is out on the letter; a press just
   * before the ball is home starts another ride as it lands.
   */
  press(): void;
  /** The button is down, or not. */
  hold(isDown: boolean): void;
  /** The pointer rests on the mark, or not. */
  hover(isOver: boolean): void;
  /** Moves on by `ms`. Returns whether anything still moves. */
  step(ms: number): boolean;
  pose(): LogoPose;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** The centre of the ball at rest in its ring. */
export const ballHome: Point = { x: 34.98, y: 42.04 };

export function createLogoRide(): LogoRide {
  const crouch = createSpring(1500, 52);
  const grow = createSpring(420, 26);
  const perk = createSpring(520, 24);
  const give = createSpring(1100, 38);
  const lean = createSpring(900, 38, 0.03);
  const springs = [crouch, grow, perk, give, lean];
  let time: number | undefined;
  let isHeld = false;
  let lift = 0;
  let liftSpeed = 0;
  let popsOnHead = false;
  let ridesAgain = false;
  let owed = 0;

  const isAway = () => time !== undefined && (time < land || lift > 0);

  function pop(room: number) {
    liftSpeed = Math.max(liftSpeed, Math.sqrt(2 * gravity * Math.max(0, room - lift)));
    if (give.value() < 0.02) give.kick(1.4);
  }

  function tick() {
    const seconds = tickLength / 1000;
    if (time !== undefined) {
      const before = time;
      time += tickLength;
      const passes = (moment: number) => before < moment && time !== undefined && time >= moment;
      if (passes(leap)) give.kick(1.4);
      if (passes(hopEnd) && popsOnHead) {
        popsOnHead = false;
        pop(highestPop);
      }
      liftSpeed -= gravity * tickLength;
      const wasUp = lift > 0;
      lift = Math.max(0, lift + liftSpeed * tickLength);
      if (lift === 0) liftSpeed = 0;
      if (lift === 0 && (passes(land) || (wasUp && time > land))) {
        give.kick(4.2);
        lean.kick(-60);
        if (ridesAgain) time = 0;
        ridesAgain = false;
      }
      const { x } = ballAt(time);
      lean.aim(time > hopEnd && time < leap ? (x - 60) / 10 : 0);
    }
    crouch.aim(isHeld || (time !== undefined && time < windUp) ? 1 : 0);
    for (const spring of springs) spring.step(seconds);
    if (time !== undefined && !isAway() && springs.every((spring) => spring.isStill())) {
      time = undefined;
    }
  }

  return {
    press() {
      if (!isAway()) {
        time = 0;
        return;
      }
      const now = time ?? 0;
      if (now < hopEnd) popsOnHead = true;
      else if (now > land - 95) ridesAgain = true;
      else pop(now < leap - 80 ? highestPop : highestPopInLeap);
    },
    hold(isDown) {
      isHeld = isDown;
    },
    hover(isOver) {
      grow.aim(isOver ? 1 : 0);
      perk.aim(isOver ? 1 : 0);
    },
    step(ms) {
      for (owed += ms; owed >= tickLength; owed -= tickLength) tick();
      const isMoving = time !== undefined || springs.some((spring) => !spring.isStill());
      if (!isMoving) {
        owed = 0;
        for (const spring of springs) spring.settle();
      }
      return isMoving;
    },
    pose() {
      const { x, y } = ballAt(time ?? 0);
      const ball = { x, y: y - lift };
      const away = Math.min(1, Math.hypot(ball.x - ballHome.x, ball.y - ballHome.y) / 6);
      const squash = 0.06 * crouch.value() + give.value();
      const size = 1 + 0.07 * grow.value();
      return {
        ball,
        ballSize: size * (1 + 0.08 * perk.value() * (1 - away)),
        width: size * (1 + squash * 0.45),
        height: size * (1 - squash),
        lean: lean.value(),
      };
    },
  };
}

const tickLength = 2;
const windUp = 75;
const hopEnd = 180;
const leap = 440;
const land = 655;

/** In units per ms squared: a pop of `highestPop` is over in 160 ms. */
const gravity = 0.00375;
const highestPop = 12;
const highestPopInLeap = 6;

/** Where the ball's centre stands as it rolls on the letter's upper edge, by x. */
const edge: readonly Point[] = [
  [46, 14.25],
  [48, 14.95],
  [50, 16.01],
  [52, 17.27],
  [54, 18.77],
  [56, 20.34],
  [57, 20.73],
  [58, 20.6],
  [60, 19.32],
  [62, 17.92],
  [64, 16.75],
  [66, 15.76],
  [68, 14.95],
  [70, 14.31],
  [72, 13.83],
  [74, 13.49],
  [76, 13.28],
  [78, 13.2],
  [83, 13.41],
].map(([x = 0, y = 0]) => ({ x, y }));
const head = { x: 46, y: 14.25 };
const crest = { x: 83, y: 13.41 };

/** The voice of the ride: a quick fall into the notch, a climb that slows, and a breath on the crest. */
const beats: readonly Beat[] = [
  { at: hopEnd, x: head.x, speed: 0.13 },
  { at: 235, x: 57, speed: 0.2 },
  { at: 395, x: 81, speed: 0.05 },
  { at: leap, x: crest.x, speed: 0.02 },
];

interface Beat {
  readonly at: number;
  readonly x: number;
  /** In units per ms. */
  readonly speed: number;
}

function ballAt(time: number): Point {
  if (time <= windUp || time >= land) return ballHome;
  if (time < hopEnd) return hopAt((time - windUp) / (hopEnd - windUp));
  if (time < leap) return rideAt(time);
  return leapAt((time - leap) / (land - leap));
}

function hopAt(progress: number): Point {
  const t = 1 - (1 - progress) ** 1.3;
  const u = 1 - t;
  const curve = (from: number, first: number, second: number, to: number) =>
    u ** 3 * from + 3 * u * u * t * first + 3 * u * t * t * second + t ** 3 * to;
  return { x: curve(ballHome.x, 35, 39, head.x), y: curve(ballHome.y, 31, 11, head.y) };
}

function rideAt(time: number): Point {
  const index = Math.max(
    1,
    beats.findIndex(({ at }) => at > time),
  );
  const [from, to] = [beats[index - 1], beats[index]];
  if (from === undefined || to === undefined) return crest;
  const length = to.at - from.at;
  const t = (time - from.at) / length;
  const u = 1 - t;
  const x =
    from.x * (1 + 2 * t) * u * u +
    length * from.speed * t * u * u +
    to.x * t * t * (3 - 2 * t) -
    length * to.speed * t * t * u;
  return { x, y: edgeAt(x) };
}

function edgeAt(x: number): number {
  const index = edge.findIndex((point) => point.x >= x);
  const [from, to] = [edge[index - 1], edge[index]];
  if (from === undefined || to === undefined) return index === 0 ? head.y : crest.y;
  return from.y + ((to.y - from.y) * (x - from.x)) / (to.x - from.x);
}

function leapAt(t: number): Point {
  const top = 5;
  const rise = Math.sqrt(crest.y - top);
  const peak = rise / (rise + Math.sqrt(ballHome.y - top));
  const y =
    t < peak
      ? top + (crest.y - top) * (1 - t / peak) ** 2
      : top + (ballHome.y - top) * ((t - peak) / (1 - peak)) ** 2;
  const across = t - 0.09 * (1 - Math.exp(-t / 0.09)) * (1 - t);
  return { x: crest.x + (ballHome.x - crest.x) * across, y };
}

interface Spring {
  aim(goal: number): void;
  kick(speed: number): void;
  step(seconds: number): void;
  isStill(): boolean;
  settle(): void;
  value(): number;
}

function createSpring(stiffness: number, damping: number, precision = 0.002): Spring {
  let value = 0;
  let speed = 0;
  let goal = 0;
  return {
    aim: (next) => void (goal = next),
    kick: (push) => void (speed += push),
    step(seconds) {
      speed += ((goal - value) * stiffness - speed * damping) * seconds;
      value += speed * seconds;
    },
    isStill: () => Math.abs(value - goal) < precision && Math.abs(speed) < precision * 20,
    settle() {
      value = goal;
      speed = 0;
    },
    value: () => value,
  };
}

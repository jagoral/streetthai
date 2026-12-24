import { expect, test } from "vitest";
import { ballHome, createLogoRide, type LogoRide } from "../src/components/logo-ride.ts";

const rest = { ball: ballHome, ballSize: 1, width: 1, height: 1, lean: 0 };

test("a press sends the ball over the letter and home, and the mark ends exactly at rest in time", () => {
  const ride = createLogoRide();
  ride.press();
  const { path, duration } = play(ride);
  expect(duration).toBeGreaterThan(700);
  expect(duration).toBeLessThanOrEqual(900);
  expect(Math.max(...path.map(({ x }) => x))).toBeGreaterThan(80);
  expect(path.find(({ x, y }) => x > 56 && x < 58 && y > 19)).toBeDefined();
  expect(ride.pose()).toEqual(rest);
});

test("the ride lasts as long on a fast screen as on a slow one", () => {
  const durations = [30, 60, 120, 144, 240].map((framesPerSecond) => {
    const ride = createLogoRide();
    ride.press();
    let duration = 0;
    while (ride.step(1000 / framesPerSecond) && duration < 3000) duration += 1000 / framesPerSecond;
    return duration;
  });
  expect(Math.max(...durations) - Math.min(...durations)).toBeLessThan(1000 / 30);
});

test("the ball waits in its ring while the letter winds up", () => {
  const ride = createLogoRide();
  ride.press();
  ride.step(70);
  expect(ride.pose().ball).toEqual(ballHome);
  expect(ride.pose().height).toBeLessThan(0.97);
  ride.step(40);
  expect(ride.pose().ball.y).toBeLessThan(ballHome.y - 5);
});

test("a second press at any moment moves the ball without a jump, and it still ends at rest", () => {
  for (let moment = 0; moment <= 900; moment += 20) {
    const ride = createLogoRide();
    ride.press();
    ride.step(moment);
    const before = ride.pose().ball;
    ride.press();
    const { path, largestStep, duration } = play(ride, before);
    expect(largestStep, `pressed at ${moment} ms`).toBeLessThan(1.5);
    expect(Math.min(...path.map(({ y }) => y)), `pressed at ${moment} ms`).toBeGreaterThan(-2);
    expect(duration, `pressed at ${moment} ms`).toBeLessThan(1050);
    expect(ride.pose()).toEqual(rest);
  }
});

test("a press during the ride knocks the ball at least 4 px up at the size of the rail", () => {
  const [once, twice] = [createLogoRide(), createLogoRide()];
  for (const ride of [once, twice]) {
    ride.press();
    ride.step(200);
  }
  twice.press();
  let highest = 0;
  for (let ms = 0; ms < 160; ms += 2) {
    once.step(2);
    twice.step(2);
    highest = Math.max(highest, once.pose().ball.y - twice.pose().ball.y);
  }
  expect(highest / unitsPerPixel).toBeGreaterThan(4);
});

test("however fast the presses come, the ball stays inside the window", () => {
  for (const every of [40, 90, 130, 250]) {
    const ride = createLogoRide();
    ride.hover(true);
    let top = 0;
    for (let ms = 0; ms < 2000; ms += 2) {
      if (ms % every === 0) ride.press();
      ride.step(2);
      const { ball, ballSize, height } = ride.pose();
      top = Math.min(top, 93 - (93 - ball.y) * height - 11.11 * ballSize);
    }
    expect((23 - top) / unitsPerPixel, `every ${every} ms`).toBeLessThan(roomOverMark);
  }
});

test("the mark grows under the pointer, gives under the button, and comes back", () => {
  const ride = createLogoRide();
  ride.hover(true);
  play(ride);
  expect(ride.pose()).toMatchObject({ width: 1.07, height: 1.07 });
  ride.hold(true);
  play(ride);
  expect(ride.pose().height).toBeLessThan(1.02);
  ride.hold(false);
  ride.hover(false);
  play(ride);
  expect(ride.pose()).toEqual(rest);
});

/** The mark is 41 px wide, from 88 units, and stands 30 px under the top of the window. */
const unitsPerPixel = 88 / 40.8;
const roomOverMark = 30;

function play(ride: LogoRide, from = ride.pose().ball) {
  const path = [from];
  let largestStep = 0;
  let duration = 0;
  for (let moves = true; moves && duration < 3000; duration += 2) {
    moves = ride.step(2);
    const { ball } = ride.pose();
    const last = path.at(-1) ?? ball;
    largestStep = Math.max(largestStep, Math.hypot(ball.x - last.x, ball.y - last.y));
    path.push(ball);
  }
  return { path, largestStep, duration };
}

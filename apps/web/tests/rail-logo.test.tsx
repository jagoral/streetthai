import { Outlet } from "@tanstack/react-router";
import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { ballHome } from "../src/components/logo-ride.ts";
import { RailLogo } from "../src/components/rail-logo.tsx";
import { mountPaths, useRidePage } from "./ball-ride-harness.tsx";
import { FakeRideMotion } from "./fake-ride-motion.ts";

useRidePage();

test("a press on the logo sends its ball over the letter and home", async () => {
  const motion = new FakeRideMotion();
  mountLogo(motion);
  const logo = page.getByRole("link", { name: "StreetThai" });
  await expect.element(logo).toBeVisible();
  await logo.click();
  const places: number[] = [];
  for (let frame = 0; frame < 120 && motion.running; frame += 1) {
    motion.advance(16);
    places.push(ballX() ?? 0);
  }
  expect(motion.running).toBe(false);
  expect(Math.max(...places)).toBeGreaterThan(80);
  expect(ballX()).toBe(ballHome.x);
});

test("the ride goes on while the press opens Home from another screen", async () => {
  const motion = new FakeRideMotion();
  mountLogo(motion, "/food");
  await page.getByRole("link", { name: "StreetThai" }).click();
  await expect.element(page.getByText("the screen at /", { exact: true })).toBeVisible();
  for (let frame = 0; frame < 25; frame += 1) motion.advance(16);
  expect(ballX()).toBeGreaterThan(70);
});

test("with less motion a press leaves the logo still", async () => {
  const motion = new FakeRideMotion(true);
  mountLogo(motion);
  await page.getByRole("link", { name: "StreetThai" }).click();
  expect(motion.running).toBe(false);
  expect(ballX()).toBeUndefined();
});

function mountLogo(motion: FakeRideMotion, initialPath = "/"): void {
  mountPaths({
    initialPath,
    layout: () => (
      <>
        <RailLogo motion={motion} />
        <Outlet />
      </>
    ),
    routes: ["/", "/food"].map((path) => ({
      path,
      component: () => <p>the screen at {path}</p>,
    })),
  });
}

/** Where the ball is drawn, in units of the mark, or `undefined` before it first moves. */
function ballX(): number | undefined {
  const transform = document.querySelector("[data-logo-ball]")?.getAttribute("transform");
  return transform == null ? undefined : Number.parseFloat(transform.replace("translate(", ""));
}

import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { letPass, mountDays, soundEnds, type MountedDays } from "./days-device.ts";
import { dayTold } from "./diary-samples.ts";

useAppPage("day-acts-test", [390, 844]);

const button = (name: string) => page.getByRole("button", { name, exact: true });
const wave = () => document.querySelector('[data-slot="sea-wave"]');
const head = () => document.querySelector('[data-slot="empty-table"] [data-part="head"]');

/** The day at the sea, whose line is heard to its end. */
async function heardAtSea(): Promise<MountedDays> {
  const app = await mountDays(`${where.day}#2026-11-02`, { told: [dayTold("2026-11-02")] });
  await button("Hear it first").click();
  expect(wave()).toBeNull();
  await soundEnds(app, 1);
  await expect.element(button("Hear it again")).toBeVisible();
  return app;
}

/** Its code loads after the page, so time passes here until it is there. */
async function waveComes({ phone, catchUp }: MountedDays): Promise<void> {
  const passes = () => {
    phone.clock.advance(20);
    catchUp();
    return wave();
  };
  await expect.poll(passes, { interval: 4 }).not.toBeNull();
}

test("one wave comes after the voice, once, and the still picture stands there again", async () => {
  const app = await heardAtSea();
  await waveComes(app);
  await letPass(app, 7000);
  await expect.poll(wave, { interval: 4 }).toBeNull();
  await button("Hear it again").click();
  await soundEnds(app, 2);
  await expect.element(button("Hear it again")).toBeVisible();
  for (let frame = 0; frame < 30; frame += 1) {
    app.phone.clock.advance(20);
    app.catchUp();
  }
  expect(wave()).toBeNull();
});

test("whoever plays the line again in the middle of the wave sends it away", async () => {
  const app = await heardAtSea();
  await waveComes(app);
  await letPass(app, 600);
  await button("Hear it again").click();
  await letPass(app, 500);
  expect(wave()).toBeNull();
});

test("the cat at the empty table moves once its parts are there, and then stands still", async () => {
  const app = await mountDays(where.days);
  await expect.poll(head, { interval: 4 }).not.toBeNull();
  await expect.poll(() => app.phone.clock.running, { interval: 4 }).toBe(true);
  const before = head()?.getAttribute("transform");
  await letPass(app, 1800);
  expect(head()?.getAttribute("transform")).not.toBe(before);
  await letPass(app, 9000);
  expect(app.phone.clock.running).toBe(false);
});

test("the second sentence of the day sends the wave away too, and none comes under it", async () => {
  const more = { line: "sea-is-beautiful", english: "The sea is beautiful." };
  const app = await mountDays(`${where.day}#2026-11-02`, {
    told: [{ ...dayTold("2026-11-02"), more }],
  });
  await button("Hear it first").click();
  await expect.poll(() => app.audio.started.length).toBe(1);
  await page.getByRole("group", { name: more.english }).getByRole("button").first().click();
  await expect.poll(() => app.audio.started.length).toBe(2);
  await letPass(app, 1000);
  expect(wave()).toBeNull();
  await soundEnds(app, 2);
  await waveComes(app);
});

test("on a low phone the picture is only a strip by then, and no wave comes", async () => {
  await page.viewport(360, 640);
  const app = await heardAtSea();
  await letPass(app, 1000);
  expect(wave()).toBeNull();
});

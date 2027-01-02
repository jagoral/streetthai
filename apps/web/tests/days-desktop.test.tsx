import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { letPass, mountDays, soundEnds } from "./days-device.ts";
import { boxOf } from "./screen-checks.ts";
import { firstDay, learnedLines, twoMonths } from "./told-days.ts";

useAppPage("days-desktop-test", [1440, 900]);

const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });
const onStage = (name: string) => page.getByRole("heading", { name, level: 2, exact: true });
const button = (name: string | RegExp) =>
  page.getByRole("button", { name, exact: typeof name === "string" });
const link = (name: string | RegExp) =>
  page.getByRole("link", { name, exact: typeof name === "string" });

const seaDay = `${where.day}#2026-11-28`;

/** What the list marks as open, which is one row at most. */
const openRow = () => {
  const open = document.querySelectorAll('[data-slot="diary-row"] [aria-current]');
  expect(open.length).toBeLessThan(2);
  return open[0]?.getAttribute("aria-label");
};

/** The days of the list that Tab reaches. */
const stops = () =>
  [...document.querySelectorAll('[data-slot="diary-row"][data-kind="day"] a[tabindex="0"]')].map(
    (row) => row.getAttribute("aria-label"),
  );

test("the old day stands on the stage beside the whole diary, and the address stays", async () => {
  const app = await mountDays(where.days, { told: twoMonths, learned: learnedLines });
  await expect.element(title("My days")).toBeVisible();
  await expect.element(onStage("Not yet. I'm hungry!")).toBeVisible();
  expect(openRow()).toBe("Not yet. I'm hungry! 2 November.");
  expect(app.address()).toBe(where.days);
  await expect.element(link(/^42 ?lines learned$/)).toBeVisible();
  await expect
    .element(link(/^42 ?lines learned$/))
    .toHaveAccessibleDescription(/^You said or picked each one without opening Help/);
  await expect
    .element(page.getByText("It is only in this browser.", { exact: false }))
    .toBeVisible();
});

test("the tall place on the stage shows the picture of a day whole, and nothing of it is cut off", async () => {
  await mountDays(seaDay, { told: twoMonths });
  await expect.element(onStage("I went to the sea.")).toBeVisible();
  const [tall] = [
    ...document.querySelectorAll<SVGSVGElement>('[data-picture="days/sea"]'),
  ].toSorted((one, other) => other.clientHeight - one.clientHeight);
  expect(tall?.clientHeight).toBeGreaterThan(tall?.clientWidth ?? 0);
  const scale = tall?.getScreenCTM()?.a ?? 0;
  expect(scale).toBeGreaterThan(0);
  expect(scale * 72).toBeLessThanOrEqual((tall?.clientWidth ?? 0) + 0.5);
});

test("the arrows go down to the earlier day and up to the later one, as the buttons do", async () => {
  const app = await mountDays(seaDay, { told: twoMonths });
  await expect.element(onStage("I went to the sea.")).toBeVisible();
  await userEvent.keyboard("{ArrowDown}");
  await expect.element(onStage("It was so hot!")).toBeVisible();
  await expect.element(link("Earlier day")).not.toHaveAttribute("aria-current");
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(onStage("I went to the sea.")).toBeVisible();
  await link("Later day").click();
  await expect.element(onStage("I was on an island.")).toBeVisible();
  expect(app.address()).toBe(`${where.day}#2026-11-29`);
});

test("Space is the round button, wherever the focus is", async () => {
  const app = await mountDays(seaDay, { told: twoMonths });
  await expect.element(button("Speak")).toBeVisible();
  await userEvent.keyboard("[Space>]");
  await expect.element(button("Done")).toBeVisible();
  await letPass(app, 2000);
  await userEvent.keyboard("[/Space]");
  await expect.element(button("Stop")).toBeVisible();
  await userEvent.keyboard("[Space]");
  await expect.element(button("Say it again")).toBeVisible();
  expect(app.audio.started).toHaveLength(1);
});

test("rule 11: the Thai of a day is not on the stage before it was said", async () => {
  await mountDays(seaDay, { told: twoMonths });
  await expect.element(button("Hear it first")).toBeVisible();
  for (const word of ["bpai", "tá", "ทะเล", "before now"]) {
    expect(document.body.innerHTML).not.toContain(word);
  }
  await button("Hear it first").click();
  await expect.poll(() => document.body.innerHTML).toContain("ทะเล");
});

test("rule 27: no key moves on the stage from the first tap to the end of the voice", async () => {
  const app = await mountDays(seaDay, { told: twoMonths });
  await expect.element(button("Speak")).toBeVisible();
  const place = boxOf(button("Speak").element());
  await userEvent.keyboard("[Space>]");
  await expect.element(button("Done")).toBeVisible();
  expect(boxOf(button("Done").element())).toEqual(place);
  await letPass(app, 2000);
  await userEvent.keyboard("[/Space]");
  await expect.element(button("Stop")).toBeVisible();
  expect(boxOf(button("Stop").element())).toEqual(place);
  const slower = boxOf(button("Slower").element());
  await soundEnds(app, 1);
  await expect.element(button("Say it again")).toBeVisible();
  expect(boxOf(button("Say it again").element())).toEqual(place);
  expect(boxOf(button("Slower").element())).toEqual(slower);
});

test("a button with its name opens a month and brings it to the top of the list", async () => {
  await mountDays(where.days, { told: twoMonths });
  await button("November").first().click();
  const november = page.getByRole("region", { name: "November" });
  await expect.element(link(/^I went to the gym\./)).toBeInTheDocument();
  await expect.element(november).toBeInViewport();
  await expect.element(button("November").first()).toHaveAttribute("aria-current", "true");
  await link(/^I was on an island\./).click();
  await expect.element(onStage("I was on an island.")).toBeVisible();
  expect(openRow()).toBe("I was on an island. 29 November.");
  await expect.element(november).toBeInViewport();
});

test("while a month is heard, the list marks its day, and Space stops it", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await button("All of December").click();
  await link("Hear December").click();
  await expect.element(onStage("Pad thai with fresh shrimp.")).toBeVisible();
  await expect.poll(openRow).toMatch(/^Pad thai with fresh shrimp\./);
  await userEvent.keyboard("{ArrowUp}");
  await expect.element(onStage("I did Muay Thai.")).toBeVisible();
  await expect.poll(openRow).toMatch(/^I did Muay Thai\./);
  await userEvent.keyboard("[Space]");
  await expect.element(button("Play")).toBeVisible();
  expect(new Set(app.audio.started).size).toBe(2);
});

test("taking out a day brings the list back, and Undo the day", async () => {
  const app = await mountDays(seaDay, { told: twoMonths });
  const before = app.kept();
  app.clock.hold();
  await button("Change this day").click();
  await button(/^Take this day out/).click();
  await expect.element(page.getByText("28 November is taken out")).toBeVisible();
  await expect.element(onStage("Not yet. I'm hungry!")).toBeVisible();
  await button("Undo").click();
  await expect.poll(app.kept).toBe(before);
});

test("the whole talks and the real people open beside the list", async () => {
  await mountDays(where.days, { told: twoMonths });
  await link(/^6 ?whole talks$/).click();
  await expect.element(onStage("At the market")).toBeVisible();
  expect(openRow()).toBe("At the market. A whole talk without help, 2 January.");
  await link(/^6 ?real people you heard$/).click();
  await expect.element(onStage("Six real people you heard")).toBeVisible();
  await expect.element(title("My days")).toBeVisible();
});

test("Tab reaches one day of the list, also while the stage shows no day of it", async () => {
  const app = await mountDays(where.people, { told: twoMonths });
  await expect.poll(stops).toEqual(["Not yet. I'm hungry! 2 November."]);
  await app.router.navigate({ to: where.day, hash: "2027-01-01" });
  await expect.element(onStage("Noodles.")).toBeVisible();
  await expect.poll(stops).toEqual(["Noodles. 1 January. It was really delicious."]);
});

test("the address of a talk that is not here says so, beside those that are", async () => {
  await mountDays(`${where.held}#2025-01-01.lunch-with-ploy`, { told: twoMonths });
  await expect.element(onStage("This talk is not here")).toBeVisible();
  await expect.element(onStage("Your other whole talks")).toBeVisible();
});

test("before the first talk and on the first day the stage has the same words as a phone", async () => {
  const empty = await mountDays(where.days);
  await expect.element(onStage("What did you do today?")).toBeVisible();
  await expect.element(link("Go to the first talk")).toBeVisible();
  await empty.close();
  await mountDays(where.days, { told: firstDay, today: "2026-11-02" });
  await expect.element(onStage("Not yet. I'm hungry!")).toBeVisible();
  await expect.element(link("Earlier day")).not.toBeInTheDocument();
  await expect.element(link("Later day")).not.toBeInTheDocument();
});

test("a copy is saved, and the list says from when it is", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await button("Keep a copy").first().click();
  await button("Save it").click();
  await expect.element(page.getByText("Last copy: 2 January.")).toBeInTheDocument();
  expect(app.phone.files).toHaveLength(1);
});

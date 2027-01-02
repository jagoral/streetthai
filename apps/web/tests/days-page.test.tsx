import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { latelyKey } from "../src/features/lines/lately.ts";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { learner } from "./billing-harness.ts";
import { mountDays } from "./days-device.ts";
import { dayTold, personHeard, talkHeld } from "./diary-samples.ts";
import { expectNoHorizontalOverflow, expectTargets, settle } from "./screen-checks.ts";
import { firstDay, firstWeek, learnedLines, twoMonths } from "./told-days.ts";

useAppPage("days-page-test", [390, 844]);

const main = page.getByRole("main");
const title = (name: string) => page.getByRole("heading", { name, level: 1, exact: true });
const button = (name: string | RegExp) => page.getByRole("button", { name, exact: true });
const link = (name: string | RegExp) => page.getByRole("link", { name });

/** What the rows of the diary say to a screen reader, from the newest to the oldest. */
const rows = () =>
  [...document.querySelectorAll('[data-slot="diary-row"] a')].map(
    (row) => row.getAttribute("aria-label") ?? "",
  );

const months = () =>
  [...document.querySelectorAll("main h2")].map((heading) => heading.textContent ?? "");

test("rule 6: the lines learned are the same number here, in Phrases and on their own page", async () => {
  const app = await mountDays(where.days, { told: twoMonths, learned: learnedLines });
  await link(/^42 ?lines learned$/).click();
  await expect.element(title("Your lines")).toBeVisible();
  await expect.element(page.getByRole("link", { name: "Learned 42", exact: true })).toBeVisible();
  await expect
    .poll(() => document.querySelectorAll('main [data-slot="line-row"]').length)
    .toBe(learnedLines.length);

  await app.router.navigate({ to: where.phrases });
  await expect.element(page.getByRole("link", { name: "Learned 42", exact: true })).toBeVisible();
});

test("rule 7: nothing between two days says how long nothing was told", async () => {
  const told = ["2026-11-01", "2026-11-02", "2026-11-30"].map((day) => dayTold(day));
  const app = await mountDays(where.days, { told, today: "2026-12-01" });
  await expect.element(page.getByText("A month ago you told Ploy:")).toBeVisible();

  expect(Object.keys(JSON.parse(app.kept()))).toHaveLength(3);
  expect(rows()).toHaveLength(2);
  expect(rows().map((words) => /\d+ November/.exec(words)?.[0])).toEqual([
    "30 November",
    "2 November",
  ]);
  const [newer, older] = document.querySelectorAll('[data-slot="diary-row"]');
  expect(newer?.nextElementSibling).toBe(older);
  expect(main.element().textContent).not.toMatch(/\d+ days?\b|missed|streak|in a row/i);
});

test("rule 8: every day stands once, and the one on top is not in the list", async () => {
  await mountDays(where.days, { told: twoMonths });
  await expect.element(page.getByText("Two months ago you told Ploy:")).toBeVisible();
  await button("All of December").click();
  await button("November").click();
  await expect.poll(() => rows().length).toBe(twoMonths.length - 1);

  expect(new Set(rows()).size).toBe(rows().length);
  expect(rows().filter((words) => /\b2 November/.test(words))).toEqual([]);
});

test("rule 8: with one day and somebody who was heard, the day on top is nowhere else", async () => {
  await mountDays(where.days, {
    told: [dayTold("2026-11-02"), personHeard("2026-11-05")],
    today: "2026-11-09",
  });
  await expect.element(page.getByRole("heading", { name: "I went to the sea." })).toBeVisible();
  expect(rows()).toEqual([expect.stringContaining("I've eaten already.")]);
});

test("rule 10: a closed month shows three days as three pictures, and none of its whole talk", async () => {
  await mountDays(where.days, {
    told: [
      dayTold("2026-11-02", {
        picture: "days/gym",
        word: "the gym",
        english: "I went to the gym.",
      }),
      dayTold("2026-11-09"),
      dayTold("2026-11-10", { picture: "days/book", word: "a book", english: "I was reading." }),
      talkHeld("2026-11-11", { talk: "lunch-with-ploy" }),
      dayTold("2026-12-28", { picture: "days/games", word: "games", english: "I played games." }),
      dayTold("2027-01-01", { picture: "days/park", word: "the park", english: "I went out." }),
    ],
  });
  const november = page.getByRole("region", { name: "November" });
  await expect.element(november).toBeVisible();
  const pictures = november.element().querySelectorAll('[data-slot="day-picture"]');
  expect([...pictures].map((picture) => picture.getAttribute("data-picture"))).toEqual([
    "days/book",
    "days/sea",
    "days/gym",
  ]);
  expect(november.element().textContent).not.toContain("Lunch");
  await expect.element(button("November")).toHaveAttribute("aria-expanded", "false");
});

test.for([
  [where.days, "Two months ago you told Ploy:"],
  [`${where.day}#2026-11-28`, "I went to the sea."],
  [`${where.month}#2026-12`, "Hear December"],
  [where.held, "At the market"],
  [where.people, "Six real people you heard"],
] as const)("%s opens with its days when the server sent the page first", async ([path, name]) => {
  await mountDays(path, { told: twoMonths, isFromServer: true });
  await expect.element(page.getByText(name, { exact: true }).first()).toBeInTheDocument();
});

test("a list that is still open on the next day shows the old day of that day", async () => {
  const app = await mountDays(where.days, {
    told: [
      dayTold("2026-12-26", { english: "I was reading.", line: "word-reading" }),
      dayTold("2026-12-27"),
      dayTold("2026-12-31", { english: "I slept.", line: "slept-well#1" }),
    ],
  });
  const onTop = page.getByRole("region", { name: "A week ago you told Ploy" });
  await expect.element(onTop.getByRole("heading")).toHaveTextContent("I was reading.");
  await app.clock.sleep(24 * 60 * 60 * 1000);
  window.dispatchEvent(new Event("focus"));
  await expect.element(onTop.getByRole("heading")).toHaveTextContent("I went to the sea.");
});

test("rule 15: a day that is taken out and brought back leaves the same diary, byte for byte", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  const before = app.kept();
  app.clock.hold();
  await link(/^Noodles\./).click();
  await expect.element(title("Noodles.")).toBeVisible();
  await button("Change this day").click();
  await page.getByRole("button", { name: /^Take this day out/ }).click();

  await expect.element(title("My days")).toBeVisible();
  await expect.element(page.getByRole("status").getByText("1 January is taken out")).toBeVisible();
  await expect.poll(() => rows().some((words) => words.startsWith("Noodles."))).toBe(false);
  expect(app.kept()).not.toBe(before);

  await button("Undo").click();
  await expect.element(link(/^Noodles\./)).toBeVisible();
  expect(app.kept()).toBe(before);
  await expect.element(page.getByText("1 January is taken out")).not.toBeInTheDocument();
});

test("the bar with Undo goes after six seconds, but waits for somebody whose focus is on it", async () => {
  const app = await mountDays(`${where.day}#2027-01-01`, { told: twoMonths });
  const first = app.clock.hold();
  const second = app.clock.hold();
  await button("Change this day").click();
  await page.getByRole("button", { name: /^Take this day out/ }).click();
  await expect.element(button("Undo")).toBeVisible();
  while (document.activeElement !== button("Undo").element()) await userEvent.tab();

  first();
  await expect.element(button("Undo")).toHaveFocus();
  await userEvent.tab();
  second();
  await expect.element(button("Undo")).not.toBeInTheDocument();
});

test("rule 24: Your lines leads back to My days, and from Phrases to Phrases", async () => {
  const app = await mountDays(where.days, { told: twoMonths, learned: learnedLines });
  await link(/lines learned$/).click();
  await link("Back to My days").click();
  await expect.element(title("My days")).toBeVisible();
  expect(app.address()).toBe(where.days);
  await expect.element(link(/lines learned$/)).toHaveFocus();

  await app.router.navigate({ to: where.phrases });
  await link(/^Learned/).click();
  await link("Back to Phrases").click();
  await expect.poll(app.address).toBe(where.phrases);
});

test("rule 24: a day leads back to its row in the month that was open", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await button("November").click();
  const gym = link(/^I went to the gym\./);
  await gym.click();
  await expect.element(title("I went to the gym.")).toBeVisible();
  await link("Later day").click();
  await expect.element(title("Noodles.")).toBeVisible();
  await link("Earlier day").click();
  await expect.element(title("I went to the gym.")).toBeVisible();

  await link("Back to My days").click();
  await expect.element(gym).toHaveFocus();
  await expect.element(gym).toBeInViewport();
  await expect.element(button("November")).toHaveAttribute("aria-expanded", "true");

  await gym.click();
  await expect.element(title("I went to the gym.")).toBeVisible();
  app.router.history.back();
  await expect.element(gym).toBeVisible();
});

test("rule 28: the date of a copy stays when newer days come, and nobody reads that there is none", async () => {
  await mountDays(where.days, {
    told: [...twoMonths, dayTold("2027-02-03")],
    today: "2027-02-03",
    diary: (diary) => diary.keptCopy({ day: "2026-12-31", at: 1 }),
  });
  await expect
    .element(page.getByText("Last copy: 31 December. Newer days are not in it."))
    .toBeVisible();
  await expect.element(page.getByText("No copy yet", { exact: false })).not.toBeInTheDocument();
});

test("before the first talk the page leads to it, and can open a copy", async () => {
  const app = await mountDays(where.days);
  await expect.element(page.getByRole("heading", { name: "No days here yet." })).toBeVisible();
  await expect.element(button("Open a copy")).toBeVisible();
  await expect.element(page.getByText("In all")).not.toBeInTheDocument();
  await link("Go to the first talk").click();
  await expect.poll(app.address).toBe(where.talk);
});

test("somebody who learned before there was a diary sees their lines, and no empty numbers", async () => {
  await mountDays(where.days, { learned: learnedLines });
  await expect
    .element(page.getByRole("heading", { name: "Your days begin with your next talk" }))
    .toBeVisible();
  await expect.element(link(/^42 ?lines learned$/)).toBeVisible();
  expect(main.element().textContent).not.toMatch(/whole talk|real p/);
  await expect.element(button("Open a copy")).toBeVisible();
});

test("the first day stands alone and large", async () => {
  await mountDays(where.days, { told: firstDay, today: "2026-11-02" });
  await expect.element(page.getByText("Monday 2 November, your first day here")).toBeVisible();
  await expect.element(page.getByText("Ploy: “Have you eaten yet?”")).toBeVisible();
  await expect
    .element(page.getByText("You told Ploy. Whatever you tell stays here, and only on this phone."))
    .toBeVisible();
  expect(rows()).toEqual([]);
  expect(months()).toEqual(["Not yet. I'm hungry!"]);
  await expect.element(button("Open a copy")).toBeVisible();
});

test("Hear it from the list plays the line, which then stands under Lately in Phrases", async () => {
  const app = await mountDays(where.days, { told: firstDay, taught: ["not-yet-hungry"] });
  await link("Hear it").click();
  await expect.poll(() => app.audio.started).toHaveLength(1);
  expect(app.local.get(latelyKey)).toContain("not-yet-hungry");
});

test("the newest month is whole, the one before shows seven, and older ones are closed", async () => {
  await mountDays(where.days, { told: twoMonths });
  await expect
    .poll(months)
    .toEqual(["Not yet. I'm hungry!", "January", "December", "November", "In all"]);
  expect(rows()).toHaveLength(2 + 7);
  await expect.element(link("Hear December")).toBeVisible();
  await expect.element(link("Hear January")).not.toBeInTheDocument();

  await button("All of December").click();
  await expect.element(link(/^I was at a waterfall\./)).toHaveFocus();
  await button("December").click();
  await expect.poll(() => rows().length).toBe(2 + 7);
});

test("a row reads as one sentence, with its date in full", async () => {
  await mountDays(where.days, { told: twoMonths });
  await expect.element(link("Noodles. 1 January. It was really delicious.")).toBeVisible();
  await expect
    .element(link("“… hungry …”. A neighbour, for real, one word you caught, 29 December."))
    .toBeVisible();
  await expect.element(link("At the market. A whole talk without help, 2 January.")).toBeVisible();
});

test("from the seventh day on the page asks once to keep a copy, until somebody says Not now", async () => {
  const week = [...firstWeek, dayTold("2026-11-08")];
  const early = await mountDays(where.days, { told: week.slice(0, -1), today: "2026-11-08" });
  await expect.element(button("Keep a copy")).toBeVisible();
  await expect.element(button("Not now")).not.toBeInTheDocument();
  await early.close();

  await mountDays(where.days, { told: week, today: "2026-11-09" });
  await button("Not now").click();
  await expect.element(button("Not now")).not.toBeInTheDocument();
  await expect.element(page.getByText("No copy yet. A lost phone takes them along.")).toBeVisible();
});

test("a copy goes out as one file with the date, and opens whole on a new phone", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  await button("Keep a copy").click();
  await button("Save or send it").click();
  await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
  const [file] = app.phone.files;
  if (file === undefined) throw new Error("no file came out");
  expect(file.type).toBe("text/html");
  expect(file.name).toContain("2027-01-02");
  await expect.element(page.getByText("Last copy: 2 January.")).toBeVisible();
  const before = app.kept();
  await app.close();

  const next = await mountDays(where.days);
  next.clock.hold();
  await openCopy(file);
  const days = new Set(twoMonths.map(({ day }) => day)).size;
  await expect.element(page.getByText(`${days} days are back.`)).toBeVisible();
  expect(next.kept()).toBe(before);
  await expect.poll(() => rows().length).toBe(2 + 7);
});

test("somebody who closes the share sheet has no copy", async () => {
  const app = await mountDays(where.days, { told: twoMonths });
  app.phone.closesSheet = true;
  await button("Keep a copy").click();
  await button("Save or send it").click();
  await expect.element(button("Save or send it")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.element(page.getByText("Last copy", { exact: false })).not.toBeInTheDocument();
  expect(app.phone.files).toEqual([]);
});

test("a file that is no copy changes nothing and says so", async () => {
  const app = await mountDays(where.days);
  app.clock.hold();
  await openCopy(new File(["<h1>Holiday</h1>"], "holiday.html", { type: "text/html" }));
  await expect.element(page.getByText("This is no copy of My days.")).toBeVisible();
  expect(app.kept()).toBe("[]");
});

test("Settings has the same button, and My days then says what came of it", async () => {
  const app = await mountDays("/settings");
  app.clock.hold();
  await expect.element(button(/^Open a copy/)).toBeVisible();
  await openCopy(new File(["<h1>Holiday</h1>"], "holiday.html", { type: "text/html" }));
  await expect.element(page.getByText("This is no copy of My days.")).toBeVisible();
  expect(app.address()).toBe("/days");
});

test.each([
  ["signed in", learner, true],
  ["signed out", null, false],
] as const)(
  "what the account knows is true for somebody who is %s",
  async (_who, signedInAs, knows) => {
    await mountDays(where.days, { told: twoMonths, signedInAs });
    await expect
      .element(
        page.getByText(
          "This page keeps what you tell people in the story about your own day. It is only on this phone, and signing in does not save it.",
        ),
      )
      .toBeVisible();
    await button("Keep a copy").click();
    const sheet = page.getByRole("dialog");
    await expect.element(sheet).toBeVisible();
    const sentence = "Your account knows only which lines you practised, and when.";
    expect(sheet.element().textContent?.includes(sentence)).toBe(knows);
    expect(document.body.textContent).not.toMatch(/nobody else/i);
  },
);

test("whole talks of another phone stand without a date", async () => {
  await mountDays(where.days, { told: twoMonths, talksBefore: ["you-are-late", "gone"] });
  const before = page.getByRole("region", { name: "Before this phone" });
  await expect.element(before.getByRole("link")).toHaveTextContent("You are lateA whole talk");
  await expect.element(link(/^8 ?whole talks$/)).toBeVisible();
});

test("nothing is cut and every control is large enough", async () => {
  await mountDays(where.days, { told: twoMonths, learned: learnedLines });
  await button("All of December").click();
  await expect.poll(() => rows().length).toBeGreaterThan(20);
  await settle(main.element());
  for (const part of document.querySelectorAll("main section")) expectNoHorizontalOverflow(part);
  expectTargets(main.element());
});

async function openCopy(file: File): Promise<void> {
  const field = document.querySelector<HTMLInputElement>('input[type="file"]');
  if (field === null) throw new Error("nothing takes a file");
  const files = new DataTransfer();
  files.items.add(file);
  field.files = files.files;
  field.dispatchEvent(new Event("change", { bubbles: true }));
}

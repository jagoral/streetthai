import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary } from "./places-device.ts";
import {
  boxOf,
  expectTargets,
  expectTextInside,
  framesPassed,
  soundBegins,
} from "./screen-checks.ts";

useAppPage("phrases-place-test", [390, 844]);

test("Phrases opens for somebody new with three good lines, and with no chip", async () => {
  const app = await mountPlaces(where.phrases);
  await expect.element(title("Good to have on day one")).toBeVisible();
  expect(linesShown()).toEqual(["not-spicy", "how-much", "say-that-again"]);
  await expect.element(page.getByRole("link", { name: /^Learned/ })).not.toBeInTheDocument();
  await expect.element(page.getByText("Every voice here is an AI voice.")).toBeInTheDocument();
  const places = [...document.querySelectorAll("main [data-slot=link-row] a")].map((row) =>
    row.getAttribute("aria-label"),
  );
  expect(places).toHaveLength(11);
  expect(places.slice(0, 3)).toEqual([
    "Eat and drink, 30 dishes, the bill",
    "Get around, taxi, bus, the way",
    "Help, ambulance, police, lost",
  ]);
  expectTargets(document.body);
  expectTextInside(document.body);
  await app.close();
});

test("rule 26: a row keeps its height and the place of Show while it plays and after", async () => {
  const app = await mountPlaces(where.phrases);
  const play = page.getByRole("button", { name: "Play: Not spicy, please." });
  const show = page.getByRole("button", { name: "Show in Thai: Not spicy, please." });
  await expect.element(play).toBeEnabled();
  const row = play.element().closest("li");
  if (row === null) throw new Error("no row");
  const before = [boxOf(row), boxOf(show.element())];
  await play.click();
  await soundBegins(app.audio);
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  await expect.poll(() => row.querySelector("[data-said]")).not.toBeNull();
  expect([boxOf(row), boxOf(show.element())]).toEqual(before);
  app.audio.finish();
  await expect.element(play).toHaveAttribute("aria-pressed", "false");
  expect(row.querySelector("[data-said]")).toBeNull();
  expect([boxOf(row), boxOf(show.element())]).toEqual(before);
});

test("rule 4: a line with the Pass plays in its place after a talk asked for it, and is locked before", async () => {
  const eat = where.place.replace("$id", "eat");
  const before = await mountPlaces(eat);
  await expect.element(title("At the table")).toBeVisible();
  expect(linesShown()).not.toContain("iced-coffee");
  await before.close();

  const after = await mountPlaces(eat, { taught: ["iced-coffee"] });
  await expect.element(title("Your lines")).toBeVisible();
  expect(linesShown()[0]).toBe("iced-coffee");
  const play = page.getByRole("button", { name: "Play: One iced coffee, please." });
  await expect.element(play).toBeEnabled();
  await play.click();
  await soundBegins(after.audio);
  await expect
    .element(page.getByRole("button", { name: "Show in Thai: One iced coffee, please." }))
    .toBeVisible();
});

test("rule 4: search finds a taught line under Your lines, and another one of the Pass with its lock", async () => {
  await mountPlaces(where.phrases, { taught: ["iced-coffee"] });
  await page.getByRole("searchbox").fill("iced coffee");
  const own = page.getByRole("region", { name: "Your lines" });
  await expect
    .element(own.getByRole("button", { name: "Play: One iced coffee, please." }))
    .toBeEnabled();
  await page.getByRole("searchbox").fill("spicy");
  await expect
    .element(page.getByRole("link", { name: "A bit less spicy, please. Locked.", exact: false }))
    .toHaveAttribute("href", "/plans?phrase=less-spicy");
});

test("rule 3: Help plays and shows its five lines for free, and never names a price", async () => {
  await mountPlaces(where.place.replace("$id", "help"));
  await expect.element(title("Play it, or show it")).toBeVisible();
  expect(linesShown()).toEqual([
    "help-me",
    "call-an-ambulance",
    "to-hospital",
    "call-the-police",
    "im-lost",
  ]);
  for (const key of document.querySelectorAll("main [data-slot=line-row] button"))
    expect(key).toBeEnabled();
  expect(document.body.innerText).not.toMatch(/[$€฿]|price|a month/i);
});

test("rule 29: Hotel and home has a lock for somebody new, and the count of the own lines after talks", async () => {
  const fresh = await mountPlaces(where.phrases);
  await expect.element(roomRow("repairs, rent, Pass, locked")).toBeVisible();
  await fresh.close();
  await mountPlaces(where.phrases, {
    learned: ["nice-and-quiet-here", "aircon-not-cold", "cant-sleep"],
  });
  await expect.element(roomRow("repairs, rent, 3 yours")).toBeVisible();
});

test("rule 21: the sentence on allergies stands over the lines of Eat and drink and with every dish found", async () => {
  const allergies = page.getByText("If you have a food allergy", { exact: false });
  const eat = await mountPlaces(where.place.replace("$id", "eat"));
  await expect.element(allergies).toBeVisible();
  await eat.close();
  await mountPlaces(where.phrases);
  for (const word of ["pad thai", "peanut", "spicy"]) {
    await page.getByRole("searchbox").fill(word);
    await expect.element(allergies.first()).toBeVisible();
  }
});

test.each([0, 1, 451])("rule 23: all %i saved lines stand on their page", async (count) => {
  const saved = wholeLibrary.phrases.slice(0, count).map(({ id }) => id);
  await mountPlaces(`${where.lines}?show=saved`, { saved });
  await expect
    .element(page.getByRole("link", { name: `Saved ${count}`, exact: false }))
    .toBeVisible();
  await expect.poll(rowsShown).toBe(count);
});

test("rule 23: nobody is left with an empty page, and a saved line that needs the Pass has a lock", async () => {
  const empty = await mountPlaces(`${where.lines}?show=saved`);
  await expect.element(page.getByText("Nothing saved yet")).toBeVisible();
  await empty.close();
  await mountPlaces(`${where.lines}?show=saved`, { saved: ["less-spicy"] });
  await expect
    .element(page.getByRole("link", { name: /^A bit less spicy, please. Locked/ }))
    .toBeVisible();
});

test("Show fills the screen with the Thai, and Close, Escape and Back lead to the button again", async () => {
  const app = await mountPlaces(where.phrases);
  const show = page.getByRole("button", { name: "Show in Thai: Not spicy, please." });
  const screen = page.getByRole("dialog");
  const ways = [
    () => screen.getByRole("button", { name: "Close" }).click(),
    () => userEvent.keyboard("{Escape}"),
    async () => app.router.history.back(),
  ];
  for (const leave of ways) {
    await show.click();
    await expect.element(screen.getByText("เผ็ด", { exact: false }).last()).toBeVisible();
    await leave();
    await expect.element(screen).not.toBeInTheDocument();
    await expect.element(show).toHaveFocus();
    expect(app.address()).toBe(where.phrases);
  }
  await show.click();
  await screen.getByRole("button", { name: "Play it out loud" }).click();
  await soundBegins(app.audio);
});

test("the search offers words before the first letter, and Cancel and Escape lead back to Phrases", async () => {
  await mountPlaces(where.phrases);
  const field = page.getByRole("searchbox");
  await field.click();
  await expect.element(page.getByText("People often look for")).toBeVisible();
  await page.getByRole("button", { name: "toilet" }).click();
  await expect.element(page.getByText("Where is the restroom?")).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect.element(title("Good to have on day one")).toBeVisible();

  await field.click();
  await field.fill("taxi");
  await expect.element(title("Good to have on day one")).not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.element(title("Good to have on day one")).toBeVisible();

  await field.click();
  await userEvent.keyboard("{Tab}{Tab}{Enter}");
  await expect.element(field).toHaveValue("bill");
  await expect.element(field).toHaveFocus();
});

test("rule 20: every page says the same at 200 percent text, and nothing leaves the screen", async () => {
  const learned = ["not-spicy", "how-much", "check-bill", "cant-sleep"];
  for (const [address, name] of [
    [where.today, "Today"],
    [where.phrases, "What do you need?"],
    [where.place.replace("$id", "eat"), "Order a dish"],
    [where.place.replace("$id", "help"), "Play it, or show it"],
    [where.place.replace("$id", "room"), "Your lines"],
    [`${where.lines}?show=learned`, "Eat and drink"],
    [where.practise, "Build a sentence, word by word"],
  ] as const) {
    const app = await mountPlaces(address, { learned, saved: ["not-spicy"] });
    await expect.element(title(name)).toBeVisible();
    await expect.poll(linesWithoutThai).toEqual([]);
    await expect.poll(() => app.router.options.context.saved.read().isLoaded).toBe(true);
    const words = wordsShown();
    document.documentElement.style.fontSize = "200%";
    onTestFinished(() => {
      document.documentElement.style.removeProperty("font-size");
    });
    await framesPassed();
    expect(wordsShown()).toEqual(words);
    for (const strip of document.querySelectorAll<HTMLElement>("[data-slot=dish-strip]"))
      strip.style.display = "none";
    expectTextInside(document.body);
    expectTargets(document.body);
    document.documentElement.style.removeProperty("font-size");
    await app.close();
  }
});

function roomRow(words: string) {
  return page.getByRole("link", { name: `Hotel and home, ${words}` });
}

function rowsShown(): number {
  return document.querySelectorAll("main [data-slot=line-row], main [data-slot=locked-line-row]")
    .length;
}

function title(name: string) {
  return page.getByRole("heading", { name, exact: true }).first();
}

function linesShown(): readonly (string | null)[] {
  return [...document.querySelectorAll("main [data-slot=line-row]")].map((row) =>
    row.getAttribute("data-line"),
  );
}

function wordsShown(): readonly string[] {
  return document.body.innerText.split(/\s+/).filter((word) => word !== "");
}

/** The rows whose line is not here yet. */
function linesWithoutThai(): readonly Element[] {
  return [
    ...document.querySelectorAll(
      "[data-slot=missing-line-row], [data-slot=line-row]:not(:has([aria-label^='Show in Thai']))",
    ),
  ];
}

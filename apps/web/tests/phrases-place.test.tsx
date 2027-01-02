import { expect, onTestFinished, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { where } from "../src/features/three-places/where.ts";
import { useAppPage } from "./app-harness.tsx";
import { day0, daysAfter, learner } from "./billing-harness.ts";
import { mountPlaces, wholeLibrary } from "./places-device.ts";
import {
  boxOf,
  expectTargets,
  expectTextInside,
  framesPassed,
  pressButton,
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

test.each(["/food", "/food/pad-thai"])(
  "rule 21: the sentence on allergies stands on %s, which the places lead to",
  async (address) => {
    await mountPlaces(address);
    await expect
      .element(page.getByText("If you have a food allergy", { exact: false }).first())
      .toBeVisible();
  },
);

test("rule 6: the number on Learned is the number of lines on its page, with and without a lock", async () => {
  await mountPlaces(`${where.lines}?show=learned`, {
    learned: ["how-much", "eaten-yet#2", "word-mango"],
    inTopics: ["not-spicy", "cant-sleep"],
  });
  await expect.element(page.getByRole("link", { name: "Learned 5", exact: true })).toBeVisible();
  await expect.element(page.getByRole("link", { name: /^I can't sleep. Locked/ })).toBeVisible();
  await expect.poll(rowsShown).toBe(5);
});

test("a learned word stands in the place of its Word Set", async () => {
  await mountPlaces(where.place.replace("$id", "eat"), { learned: ["word-mango"] });
  await expect.element(title("Your lines")).toBeVisible();
  expect(linesShown()[0]).toBe("word-mango");
});

test("no row moves while somebody plays one, and a second tap stops it", async () => {
  const app = await mountPlaces(`${where.lines}?show=lately`, {
    learned: ["how-much", "check-bill", "not-spicy"],
  });
  await expect.poll(() => linesShown().length).toBe(3);
  const before = linesShown();
  const last = page.getByRole("button", { name: /^Play: / }).last();
  await expect.element(last).toBeEnabled();
  await last.click();
  await soundBegins(app.audio);
  await expect.element(last).toHaveAttribute("aria-pressed", "true");
  expect(linesShown()).toEqual(before);
  await last.click();
  await expect.element(last).toHaveAttribute("aria-pressed", "false");
});

test("lines whose sounds did not load say so, and Try again brings them", async () => {
  let isOnline = false;
  const loaded = new Set<string>();
  await mountPlaces(`${where.lines}?show=lately`, {
    learned: ["check-bill"],
    content: {
      ...wholeLibrary,
      getPhrase: async (id) => {
        if (!isOnline) throw new Error("no signal");
        const card = await wholeLibrary.getPhrase(id);
        loaded.add(id);
        return card;
      },
      peekPhrase: (id) => (loaded.has(id) ? wholeLibrary.peekPhrase(id) : undefined),
    },
  });
  await expect.element(page.getByText("Some sounds didn’t load", { exact: false })).toBeVisible();
  isOnline = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect.element(page.getByRole("button", { name: "Play: The bill, please." })).toBeEnabled();
  await expect.element(page.getByRole("button", { name: "Try again" })).not.toBeInTheDocument();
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

test("one place on the page says what was found, also nothing, and how dishes are found", async () => {
  await mountPlaces(where.phrases);
  const field = page.getByRole("searchbox");
  await field.click();
  const status = page.getByRole("status");
  await expect.element(status).toBeInTheDocument();
  const before = status.element();
  await field.fill("bill");
  await expect.poll(statusSays).toContain("2 answers");
  await field.fill("octopus");
  await expect.poll(statusSays).toContain("Nothing found for “octopus”");
  expect(statusSays()).toContain("Dishes are found by name");
  expect(status.element()).toBe(before);
});

test("after a payment that did not go through, Phrases says why things have a lock", async () => {
  await mountPlaces(where.phrases, {
    signedInAs: learner,
    serve: (server) => server.refusedAt(day0),
  });
  await expect
    .element(page.getByText("Your last payment did not go through", { exact: false }))
    .toBeVisible();
  await expect
    .element(page.getByRole("link", { name: "See what to do" }))
    .toHaveAttribute("href", "/settings/pass");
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

test.each([
  [where.today, "Your new colleague has a question."],
  [where.days, "My days"],
  [where.phrases, "What do you need?"],
  [where.place.replace("$id", "eat"), "Order a dish"],
  [where.place.replace("$id", "around"), "Get around"],
  [where.place.replace("$id", "help"), "Play it, or show it"],
  [where.place.replace("$id", "buy"), "Buy and pay"],
  [where.place.replace("$id", "first"), "First words"],
  [where.place.replace("$id", "people"), "People"],
  [where.place.replace("$id", "room"), "Your lines"],
  [where.place.replace("$id", "out"), "Days out"],
  [`${where.lines}?show=lately`, "Your lines"],
  [`${where.lines}?show=saved`, "Your lines"],
  [`${where.lines}?show=learned`, "Eat and drink"],
  [where.practise, "Build a sentence, word by word"],
])(
  "rule 20: %s says the same at 200 percent text, and nothing leaves the screen",
  async (address, name) => {
    const app = await mountPlaces(address, {
      learned: ["not-spicy", "how-much", "check-bill", "cant-sleep"],
      saved: ["not-spicy"],
    });
    await expect.element(title(name)).toBeVisible();
    await expect.poll(linesWithoutThai).toEqual([]);
    await expect.poll(() => app.router.options.context.saved.read().isLoaded).toBe(true);
    await expectSameWordsWhenLarge();
  },
);

test.each([
  ["bill", "answers"],
  ["spicy", "answers"],
  ["octopus", "Nothing found"],
])("rule 20: a search for %s says the same at 200 percent text", async (text, words) => {
  await mountPlaces(where.phrases);
  await page.getByRole("searchbox").fill(text);
  await expect.poll(statusSays).toContain(words);
  await expect.poll(rowsWithoutSounds).toEqual([]);
  await expectSameWordsWhenLarge();
});

async function expectSameWordsWhenLarge(): Promise<void> {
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
}

function statusSays(): string {
  return page.getByRole("status").element().textContent ?? "";
}

function roomRow(words: string) {
  return page.getByRole("link", { name: `Hotel and home, ${words}`, exact: true });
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

function rowsWithoutSounds(): readonly Element[] {
  return [
    ...document.querySelectorAll(
      ":is([data-slot=line-row], [data-slot=reply-row]) [data-practice]:disabled",
    ),
  ];
}

function linesWithoutThai(): readonly Element[] {
  return [
    ...document.querySelectorAll(
      "[data-slot=missing-line-row], [data-slot=line-row]:not(:has([aria-label^='Show in Thai']))",
    ),
  ];
}

test("what was looked for is gone after another place", async () => {
  await mountPlaces(where.phrases);
  const field = page.getByRole("searchbox");
  await field.fill("water");
  await expect.element(title("Search in Phrases")).toBeInTheDocument();
  await page.getByRole("button", { name: "Clear" }).click();
  await field.fill("water");
  await page.getByRole("link", { name: "My days" }).first().click();
  await page.getByRole("link", { name: "Phrases" }).first().click();
  await expect.element(field).toHaveValue("");
});

test.each([
  [320, 568],
  [740, 360],
])(
  "at %i x %i the longest lines of the library are whole, and so is their Thai",
  async (width, height) => {
    await page.viewport(width, height);
    const saved = [
      ...new Set([
        ...longest(({ meaning }) => meaning.length),
        ...longest(({ meaning }) => Math.max(...meaning.split(" ").map((word) => word.length))),
        ...longest(({ meaning }) => -meaning.length),
      ]),
    ];
    const app = await mountPlaces(`${where.lines}?show=saved`, {
      saved,
      signedInAs: learner,
      serve: (server) => server.passUntil(daysAfter(20)),
    });
    await expect.poll(() => linesShown().length).toBe(saved.length);
    await expect.poll(linesWithoutThai).toEqual([]);
    expectTextInside(document.body);
    expectTargets(document.body);
    for (const button of page
      .getByRole("button", { name: /^Show in Thai/ })
      .elements()
      .slice(0, 4)) {
      await pressButton(page.elementLocator(button));
      await expect.element(page.getByRole("dialog")).toBeVisible();
      const thai = document.querySelector<HTMLElement>("[data-slot=thai-to-hold-out]");
      await expect.poll(() => thai?.querySelectorAll("span.block").length ?? 0).toBeGreaterThan(0);
      thai?.querySelector("[data-slot=ruler]")?.setAttribute("style", "display: none");
      expectTextInside(page.getByRole("dialog").element());
      app.router.history.back();
      await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
    }
  },
);

function longest(
  length: (phrase: (typeof wholeLibrary.phrases)[number]) => number,
): readonly string[] {
  return wholeLibrary.phrases
    .toSorted((one, other) => length(other) - length(one))
    .slice(0, 4)
    .map(({ id }) => id);
}

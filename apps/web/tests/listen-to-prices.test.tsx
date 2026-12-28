import { beforeEach, describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { ClipPlaybackError } from "../src/audio/audio-player.ts";
import { mountApp, useAppPage, type AppSetup } from "./app-harness.tsx";
import { daysAfter, learner } from "./billing-harness.ts";
import { frozenPacks } from "./frozen-pack.ts";
import {
  boxOf,
  expectNoHorizontalOverflow,
  expectNoOverlap,
  expectReadable,
  expectInSightByTab,
  expectTargets,
  pressButton,
  settle,
} from "./screen-checks.ts";
import { catalogOf, wordSetPacks } from "./word-set-library.ts";
import { resetZoom, zoomText } from "./zoom-text.ts";

const packs = [
  ...wordSetPacks,
  ...frozenPacks.filter(({ id }) => id === "shopping" || id === "thin-slice"),
];
const content = catalogOf(packs);
/** One price, which the exercise asks bare and in its sentence. */
const onePrice = catalogOf(packs.map((pack) => ({ ...pack, prices: pack.prices.slice(0, 1) })));
const withPass: AppSetup = {
  signedInAs: learner,
  serve: (server) => server.passUntil(daysAfter(30)),
};
const answersName = "Listen to answers. Opens after six phrases";
const freeName = "Listen to prices. Free. Pick the price you hear";

useAppPage("listen-to-prices-test", [390, 640]);

beforeEach(async () => {
  await resetZoom();
});

describe("in Phrases", () => {
  test("Saved, Words and both listening exercises are one list above the Topics", async () => {
    await open("/phrases", { saved: ["change-for-thousand"] });
    await expect.element(link("Saved, 1 phrase")).toBeVisible();
    const row = link(freeName).element();
    const names = [...(row.closest("ul")?.querySelectorAll("a") ?? [])].map((one) =>
      one.getAttribute("aria-label"),
    );
    expect(names).toEqual(["Saved, 1 phrase", "Words. 4 sets, 1 free", freeName, answersName]);
    const free = page.getByRole("heading", { name: "Free", exact: true }).element();
    expect(row.compareDocumentPosition(free)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("with a Pass neither row speaks of what is free", async () => {
    await open("/phrases", withPass);
    await expect.element(link("Words. 4 sets")).toBeVisible();
    await expect.element(link("Listen to prices. Pick the price you hear")).toBeVisible();
  });

  test("while the access is unknown both rows say what is true for everybody", async () => {
    await open("/phrases", { signedInAs: learner, neverAnswers: true });
    await expect.element(link("Words. 4 sets, 1 free")).toBeVisible();
    await expect.element(link(freeName)).toBeVisible();
  });

  test("a build without prices shows Words alone", async () => {
    await open("/phrases", { content: catalogOf(wordSetPacks) });
    await expect.element(link("Words. 4 sets, 1 free")).toBeVisible();
    await expect.element(link(freeName)).not.toBeInTheDocument();
  });

  test("a build without sets shows Listen to prices alone", async () => {
    await open("/phrases", {
      content: catalogOf(frozenPacks.filter(({ id }) => id === "shopping" || id === "thin-slice")),
    });
    await expect.element(link(freeName)).toBeVisible();
    await expect.element(page.getByRole("link", { name: /^Words/ })).not.toBeInTheDocument();
  });
});

test("a keyboard finds the row of a Word Set over Play all", async () => {
  await page.viewport(640, 360);
  await open("/phrases/words/numbers");
  await expect.element(link(freeName)).toBeInTheDocument();
  await expectInSightByTab(link(freeName));
});

const waysIn = [
  { from: "/phrases", back: "/phrases" },
  { from: "/phrases/words/numbers", back: "/phrases/words/numbers" },
  {
    from: "/phrases/words/numbers?from=topic",
    back: "/phrases/words/numbers?from=topic",
  },
  { from: "/topics/shopping", back: "/topics/shopping" },
] as const;

describe.each(waysIn)("from $from", ({ from, back }) => {
  test("the cross leads back to the same place, and the row has the focus", async () => {
    await page.viewport(390, 420);
    const app = await open(from);
    const row = link(freeName);
    await expect.element(row).toBeInTheDocument();
    const top = row.element().getBoundingClientRect().top - 150;
    window.scrollTo({ top: Math.max(30, top), behavior: "instant" });
    await expect.poll(() => window.scrollY).toBeGreaterThan(20);
    const place = window.scrollY;
    await row.click();
    await expect.element(question()).toBeVisible();
    expect(app.router.state.location.pathname).toBe("/prices");
    await pressButton(link("Close"));
    await expect.poll(app.address).toBe(back);
    await expect.element(row).toHaveFocus();
    await expect.poll(() => Math.abs(window.scrollY - place)).toBeLessThan(2);
  });
});

test.each(["/prices", "/prices?set=gone", "/prices?topic=gone"])(
  "%s opened by itself leads to Phrases",
  async (address) => {
    const app = await open(address);
    await expect.element(question()).toBeVisible();
    await pressButton(link("Close"));
    await expect.poll(app.address).toBe("/phrases");
    await expect.element(title("Phrases")).toHaveFocus();
  },
);

describe("the way to Numbers before the first price", () => {
  test("opens the set, and does not come again", async () => {
    const app = await open("/prices");
    await numbersFirst().click();
    await expect.element(title("Numbers")).toBeVisible();
    expect(app.address()).toBe("/phrases/words/numbers");
    await link(freeName).click();
    await expect.element(question()).toBeVisible();
    await expect.element(numbersFirst()).not.toBeInTheDocument();
  });

  test("goes with the first answer, and the amounts keep their places", async () => {
    const app = await open("/prices");
    await expect.element(numbersFirst()).toBeVisible();
    await page.getByRole("button", { name: /^Play the price/ }).click();
    app.audio.finish();
    await expect.poll(() => document.querySelectorAll('[data-result="live"]').length).toBe(4);
    const before = amountPlaces();
    await page
      .getByRole("button", { name: /^\d+ baht$/ })
      .first()
      .click();
    await expect.element(numbersFirst()).not.toBeInTheDocument();
    expect(amountPlaces()).toEqual(before);
    await page.getByRole("button", { name: "Next" }).click();
    await expect.element(question()).toBeVisible();
    await expect.element(numbersFirst()).not.toBeInTheDocument();
    expect(app.router.options.context.numbersFirst.isOn()).toBe(false);
  });

  test("a build without the set does not offer it", async () => {
    await open("/prices", {
      content: catalogOf(frozenPacks.filter(({ id }) => id === "shopping" || id === "thin-slice")),
    });
    await expect.element(question()).toBeVisible();
    await expect.element(numbersFirst()).not.toBeInTheDocument();
  });
});

test("a page that was loaded again still knows its way back", async () => {
  const app = await open("/prices?set=numbers&from=topic");
  await expect.element(question()).toBeVisible();
  await pressButton(link("Close"));
  await expect.poll(app.address).toBe("/phrases/words/numbers?from=topic");
  await expect.element(title("Numbers")).toHaveFocus();
  await link("Back to Greetings and small talk").click();
  await expect.poll(app.address).toBe("/topics/greetings");
});

test("Escape on a desktop leaves the same way", async () => {
  await page.viewport(1280, 800);
  const app = await open("/prices?topic=shopping");
  await expect.element(question()).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/topics/shopping");
});

test("skipping every price on a phone leaves the same way, and only the first one waits for a tap", async () => {
  const app = await open("/prices?set=numbers", { content: onePrice });
  await expect.element(page.getByText("1 of 2")).toBeVisible();
  const play = page.getByRole("button", { name: /^Play the price/ });
  await play.click();
  app.audio.fail(new ClipPlaybackError("clip"));
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.element(page.getByText("1 of 1")).toBeVisible();
  await expect.element(play).toHaveAttribute("aria-pressed", "true");
  app.audio.fail(new ClipPlaybackError("clip"));
  await page.getByRole("button", { name: "Skip" }).click();
  await expect.poll(app.address).toBe("/phrases/words/numbers");
});

test("the first sentence after the bare numbers says so, and nothing moves for it", async () => {
  await page.viewport(360, 640);
  const app = await open("/prices", { content: onePrice });
  const line = page.getByText("Now the number is in a sentence.");
  const tile = page.getByRole("button", { name: /^\d+ baht/ }).first();
  const topOfTile = () => Math.round(boxOf(tile.element()).top);
  const hear = async () => {
    await pressButton(page.getByRole("button", { name: /^Play the price/ }));
    await expect
      .element(page.getByRole("button", { name: /^Play the price/ }))
      .toHaveAttribute("aria-pressed", "true");
    app.audio.finish();
    await expect.element(tile).toHaveAttribute("data-result", "live");
  };
  await hear();
  await expect.element(line).not.toBeInTheDocument();
  const top = topOfTile();
  await pressButton(tile);
  await pressButton(page.getByRole("button", { name: "Next" }));
  await expect.element(page.getByText("2 of 2")).toBeVisible();
  await expect.element(line).toBeVisible();
  expect(topOfTile()).toBe(top);
  await hear();
  await tile.click();
  await expect.element(line).not.toBeInTheDocument();
});

test("only Numbers and the Topic about paying lead to the exercise", async () => {
  const app = await open("/phrases/words/fruits", withPass);
  await expect.element(page.getByRole("link", { name: /in a phrase/ })).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: /^Listen to prices/ }))
    .not.toBeInTheDocument();
  await app.router.navigate({ to: "/topics/$id", params: { id: "fruit" } });
  await expect.element(page.getByRole("heading", { level: 1, name: "Fruit" })).toBeVisible();
  await expect
    .element(page.getByRole("link", { name: /^Listen to prices/ }))
    .not.toBeInTheDocument();
});

test("in the Topic the row stands between the story and the first Scene", async () => {
  await open("/topics/shopping");
  const row = link(freeName);
  await expect.element(row).toBeVisible();
  const [first] = document.querySelectorAll("main h2");
  if (first === undefined) throw new Error("the Topic has no Scene");
  expect(row.element().compareDocumentPosition(first)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test("after Numbers the row stands under the one that opens the phrase", async () => {
  await open("/phrases/words/numbers");
  const phrase = page.getByRole("link", { name: /in a phrase/ });
  await expect.element(phrase).toBeInTheDocument();
  expect(phrase.element().compareDocumentPosition(link(freeName).element())).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING,
  );
});

test.each([
  [640, "both rows"],
  [330, "the row that opens the phrase"],
] as const)("after Play all, %s px show %s above the button", async (height, _shown) => {
  await page.viewport(390, height);
  const { audio } = await open("/phrases/words/numbers");
  await page.getByRole("button", { name: "Play all words", exact: true }).click();
  while (audio.started.length < 14) {
    const heard = audio.started.length;
    audio.finish();
    await expect.poll(() => audio.started.length).toBeGreaterThan(heard);
  }
  audio.finish();
  const phrase = page.getByRole("link", { name: /in a phrase/ });
  const last = height === 640 ? link(freeName) : phrase;
  await expect.poll(() => boxOf(last.element()).bottom).toBeLessThanOrEqual(boxOf(foot()).top);
  expect(boxOf(phrase.element()).top).toBeGreaterThanOrEqual(0);
});

describe.each([
  ["/phrases", 360, 1],
  ["/phrases", 320, 2],
  ["/phrases/words/numbers", 320, 2],
  ["/topics/shopping", 320, 2],
] as const)("%s at %s px and zoom %s", (path, width, zoom) => {
  test("nothing is cut, and it can be read in both themes", async () => {
    await page.viewport(width, 640);
    await zoomText(zoom);
    await open(path);
    await expect.element(link(freeName)).toBeInTheDocument();
    const main = page.getByRole("main").element();
    await settle(main);
    expectNoHorizontalOverflow(main);
    expectTargets(main);
    expectReadable(main);
    document.documentElement.classList.add("dark");
    expectReadable(main);
  });
});

test.each([
  [195, 1],
  [390, 2],
])(
  "at %i px and zoom %i the way to the numbers stands clear of the line over it",
  async (...at) => {
    const [width, zoom] = at;
    await page.viewport(width, 640);
    await zoomText(zoom);
    await open("/prices");
    await expect.element(numbersFirst()).toBeVisible();
    await settle(page.getByRole("main").element());
    expectNoOverlap([
      page.getByText("AI voice", { exact: true }).element(),
      numbersFirst().element(),
    ]);
  },
);

async function open(path: string, setup: AppSetup = {}) {
  return mountApp(path, { content, ...setup });
}

function numbersFirst() {
  return link("Learn the numbers first");
}

function amountPlaces(): number[] {
  return [...document.querySelectorAll("[data-result]")].map((tile) => Math.round(boxOf(tile).top));
}

function link(name: string) {
  return page.getByRole("link", { name, exact: true });
}

function title(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

function question() {
  return page.getByRole("heading", { level: 1, name: "Which price did you hear?" });
}

/** The button that stays at the bottom. */
function foot(): Element {
  const footer = document.querySelector('[data-slot="screen-footer"]');
  if (footer === null) throw new Error("the screen has no button at its bottom");
  return footer;
}

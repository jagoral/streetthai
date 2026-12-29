import { describe, expect, test, onTestFinished } from "vitest";
import { page, userEvent } from "vitest/browser";
import { addressOf } from "../src/features/conversation/conversation-address.ts";
import { introductionCopy } from "../src/features/conversation/conversation-copy.ts";
import {
  conversationKey,
  placeKey,
  practiceKey,
  talkedKey,
} from "../src/features/conversation/conversation-store.ts";
import { parseMetDays } from "../src/features/old-lines/met-days.parse.ts";
import { metDaysKey } from "../src/features/old-lines/met-days.ts";
import { politeWordKey, startedKey } from "../src/db/learner-voice-store.ts";
import { asTitle } from "../src/lib/as-title.ts";
import { mountApp, useAppPage } from "./app-harness.tsx";
import { conversationCatalog as content, jobCatalog } from "./conversation-library.ts";
import { pressButton } from "./screen-checks.ts";

useAppPage("conversation-route");

const next = page.getByRole("button", { name: "Next line, without playing" });

test("without its recordings the conversation is not there, and the address leads to Home", async () => {
  const app = await mountApp("/hello");
  await expect.poll(app.address).toBe("/");
});

test("the address keeps the line, and Back on the first line goes where the Learner came from", async () => {
  const app = await mountApp("/hello", { content, before: ["/settings/help"] });
  await seen("Hello!");
  await next.click();
  await seen("My name’s Sam.");
  await expect.poll(app.address).toBe("/hello#2");
  await page.getByRole("button", { name: "Back" }).click();
  await seen("Hello!");
  await expect.poll(app.address).toBe("/hello");
  await page.getByRole("button", { name: "Back" }).click();
  await expect.poll(app.address).toBe("/settings/help");
});

test("Back of the browser goes one line back, in silence, and then to where the Learner came from", async () => {
  const app = await mountApp("/hello", { content, before: ["/settings/help"] });
  await seen("Hello!");
  await next.click();
  await seen("My name’s Sam.");
  await playerOpen();
  await next.click();
  await seen("My name’s …");
  await playerOpen();
  await page.getByRole("button", { name: "Next line", exact: true }).click();
  await seen("What’s your name?");
  app.router.history.back();
  await seen("My name’s …");
  await expect.poll(app.address).toBe("/hello#2");
  app.router.history.back();
  await seen("Hello!");
  expect(app.audio.started).toEqual([]);
  app.router.history.back();
  await expect.poll(app.address).toBe("/settings/help");
});

test("Back on the page and Back of the browser go through the same lines", async () => {
  const app = await mountApp("/hello#3", { content });
  await seen("What’s your name?");
  await next.click();
  await seen("My name’s Bee.");
  await playerOpen();
  await next.click();
  await seen("Where are you from?");
  await page.getByRole("button", { name: "Back" }).click();
  await seen("My name’s Bee.");
  app.router.history.back();
  await seen("What’s your name?");
  expect(app.router.history.canGoBack()).toBe(false);
});

test("Go to Learn after a few lines leaves no line behind Home", async () => {
  const app = await mountApp("/hello", { content, before: ["/settings/help"] });
  await seen("Hello!");
  await next.click();
  await seen("My name’s Sam.");
  await playerOpen();
  await next.click();
  await seen("My name’s …");
  await playerOpen();
  await page.getByRole("button", { name: "Next line", exact: true }).click();
  await seen("What’s your name?");
  await page.getByRole("button", { name: "Go to Learn" }).click();
  await expect.poll(app.address).toBe("/");
  app.router.history.back();
  await expect.poll(app.address).toBe("/settings/help");
});

test("whoever knows the app goes to Home, and skips no introduction", async () => {
  const app = await mountApp("/hello#4", { content });
  await seen("My name’s Bee.");
  await expect.element(page.getByText("Introduction, 4 of 10")).toBeVisible();
  await page.getByRole("button", { name: "Go to Learn" }).click();
  await expect.poll(app.address).toBe("/");
});

test("an address after a question that was not answered opens the question, in silence", async () => {
  const app = await mountApp("/hello#11", { content });
  await seen("Where are you from?");
  await expect.poll(app.address).toBe("/hello#5");
  expect(app.audio.started).toEqual([]);
});

test("what the Learner says about themselves stays on the device and is there next time", async () => {
  const local = new Map<string, string>();
  await mountApp("/hello#5", { content, local });
  await answersOpen();
  await page.getByRole("button", { name: "The UK" }).click();
  await playerOpen();
  await page.getByRole("button", { name: "Next line, without playing" }).click();
  await seen("What do you do?");
  await answersOpen();
  await page.getByRole("button", { name: "I’m studying." }).click();
  await seen("I’m studying.");
  expect(local.get(conversationKey)).toContain("studying");
});

test("after “None of these” Bee asks again in the lines, and opening them deletes no answer", async () => {
  const kept = JSON.stringify({
    name: "Jo",
    country: "from-uk",
    ownCountry: "",
    occupation: "none",
  });
  const local = new Map([[conversationKey, kept]]);
  const app = await mountApp("/hello#6", { content, local });
  await seen("I’m from the UK.");
  await playerOpen();
  await next.click();
  await seen("What do you do?");
  await expect.poll(app.address).toBe("/hello#7");
  expect(local.get(conversationKey)).toBe(kept);
});

test("the lines of the last time open with the kept answers, also on a desktop, where Esc leads to Home", async () => {
  await page.viewport(1440, 900);
  const kept = JSON.stringify({ name: "Jo", country: "from-uk", occupation: "retired" });
  const app = await mountApp("/hello#11", { content, local: new Map([[conversationKey, kept]]) });
  await seen("These are your lines.");
  await expect.element(page.getByText("My name’s Jo.")).toBeVisible();
  await expect.element(page.getByText("I’m retired.")).toBeVisible();
  expect(document.querySelector('nav[aria-label="Main"]'), "it fills the window").toBeNull();
  await page.getByRole("button", { name: "Talk with Bee" }).click();
  await seen("Hello!");
  await userEvent.keyboard("{Escape}");
  await expect.poll(app.address).toBe("/");
});

/** What the server writes into the page of somebody new. */
function hideTabBar(): void {
  document.documentElement.dataset["landing"] = "";
  onTestFinished(() => {
    delete document.documentElement.dataset["landing"];
  });
}

describe("the ways in", () => {
  const start = page.getByRole("button", { name: "Start", exact: true });
  const note = "You find the introduction under Phrases, in the Topic “Getting to know people”.";

  /** Somebody new who has chosen kráp, on the landing page. */
  async function landed() {
    const local = new Map([[politeWordKey, "krap"]]);
    const app = await mountApp("/", { content, local, isNew: true });
    await expect.element(start).toBeVisible();
    return { app, local };
  }

  test("somebody new with a direct link starts at the landing page, chooses their polite word once, and Skip leaves one Home", async () => {
    const local = new Map<string, string>();
    const app = await mountApp("/hello", { content, local, isNew: true });
    await expect.element(start).toBeVisible();
    expect([app.address(), app.router.history.canGoBack()]).toEqual(["/", false]);
    await start.click();
    await seen("Choose your polite “Hello!”");
    expect([app.address(), local.has(politeWordKey)]).toEqual(["/polite-word", false]);
    await page.getByRole("radio", { name: /^Women usually say/ }).click();
    expect(local.get(politeWordKey), "a reload finds the choice").toMatch(/^ka/);
    await page.getByRole("button", { name: "Go on" }).click();
    await seen("Hello!");
    expect([app.address(), local.has(startedKey)]).toEqual(["/hello", false]);
    app.router.history.back();
    await expect.element(page.getByRole("radio", { checked: true })).toHaveAccessibleName(/^Women/);
    await expect.element(page.getByRole("button", { name: "Go on" })).toHaveFocus();
    app.router.history.back();
    await pressButton(start);
    await seen("Hello!");
    expect(app.address(), "the word is not asked again").toBe("/hello");
    app.router.history.back();
    await expect.element(start).toHaveFocus();
    await app.router.navigate({ to: "/polite-word", state: { fromLanding: true } });
    await pressButton(page.getByRole("button", { name: "Go on" }));
    await seen("Hello!");
    await playerOpen();
    await next.click();
    await seen("My name’s Sam.");
    await expect.element(page.getByText("kâ", { exact: true }).first()).toBeVisible();
    await page.getByRole("button", { name: "Skip introduction" }).click();
    await seen("StreetThai");
    expect([app.address(), app.router.history.canGoBack()]).toEqual(["/", false]);
    await app.router.navigate({ to: "/polite-word" });
    await expect.poll(app.address, { message: "whoever has started is not asked" }).toBe("/");
  });

  test("somebody who has chosen a word stays in the talk with a direct link", async () => {
    const local = new Map([[politeWordKey, "ka"]]);
    const app = await mountApp("/hello", { content, local, isNew: true });
    await seen("Hello!");
    expect(app.address()).toBe("/hello");
  });

  test("Start opens the conversation, Back returns to the landing page, and Skip ends both", async () => {
    const { app, local } = await landed();
    expect(page.getByRole("link", { name: "How to read the sounds" }).elements()).toEqual([]);
    await expect.element(page.getByText(introductionCopy.title)).toBeVisible();
    await start.click();
    await seen("Hello!");
    await expect.element(page.getByText("Introduction, 1 of 10")).toBeVisible();
    await expect.poll(() => app.audio.started.length).toBe(1);
    expect([app.address(), local.has(startedKey)]).toEqual(["/hello", false]);
    await page.getByRole("button", { name: "Back" }).click();
    await expect.element(start).toHaveFocus();
    await start.click();
    await seen("Hello!");
    await playerOpen();
    await next.click();
    await seen("My name’s Sam.");
    await page.getByRole("button", { name: "Skip introduction" }).click();
    await seen("StreetThai");
    expect([app.address(), local.has(startedKey)]).toEqual(["/", true]);
    await expect.element(page.getByRole("heading", { level: 1 })).toHaveFocus();
    await expect.element(page.getByRole("status").filter({ hasText: note })).toBeInTheDocument();
    expect(app.router.history.canGoBack(), "Home is there once").toBe(false);
    await app.router.navigate({ to: "/phrases" });
    await app.router.navigate({ to: "/" });
    await seen("StreetThai");
    expect(page.getByText(note).elements(), "it is said once").toEqual([]);
  });

  test("on a desktop the note after Skip goes with the first phrase", async () => {
    await page.viewport(1280, 800);
    const [, second] = content.phrases;
    const { app } = await landed();
    await start.click();
    await seen("Hello!");
    await page.getByRole("button", { name: "Skip introduction" }).click();
    await expect.element(page.getByRole("status").filter({ hasText: note })).toBeInTheDocument();
    expect(app.address()).toBe("/");
    await page.getByRole("button", { name: /^Next phrase/ }).click();
    await expect
      .element(page.getByRole("heading", { name: asTitle(second?.meaning ?? "") }))
      .toBeVisible();
    expect(page.getByText(note).elements()).toEqual([]);
  });

  const known = page.getByText(/^You have already said the first lines to Bee\./);

  test("Go to Learn after the lines ends it too, and Home says that its first lines are known", async () => {
    const { app, local } = await landed();
    local.set(conversationKey, spoken);
    await app.router.navigate({ to: "/hello", hash: "11" });
    await seen("These are your lines.");
    await page.getByRole("button", { name: "Go to Learn" }).click();
    await seen("StreetThai");
    expect([local.has(startedKey), page.getByText(note).elements()]).toEqual([true, []]);
    await expect.element(known).toBeVisible();
    await expect
      .element(page.getByText("Introduction: your first conversation, done"))
      .toBeVisible();
  });

  test("a day later Home begins with the phrases from earlier days, and the note comes with the new phrase", async () => {
    const drawing = page.getByText(/^Each line is one phrase\./);
    const yesterday = { days: 1, last: "2026-01-25" };
    const lines = ["hello", "my-name-sam", "whats-your-name"].map((id) => [id, yesterday]);
    const local = new Map([
      [startedKey, "1"],
      [talkedKey, "done"],
      [conversationKey, spoken],
      [metDaysKey, JSON.stringify({ last: yesterday.last, lines })],
    ]);
    const app = await mountApp("/", { content, local });
    await expect.element(page.getByText("Repeat 3 phrases").first()).toBeVisible();
    expect(known.elements()).toEqual([]);
    await expect.element(drawing).toBeVisible();
    await page.getByRole("link", { name: "Repeat 3 phrases" }).click();
    await page.getByRole("button", { name: /new phrases$/i }).click();
    await expect.poll(app.address).toMatch(/^\/phrases\//);
    await app.router.navigate({ to: "/" });
    await expect.element(known).toBeVisible();
    await expect.element(drawing).toBeVisible();
  });

  test("the lines of the Learner count as met at the end of the talk", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "talk nice-too"],
      [conversationKey, spoken],
    ]);
    await mountApp("/", { content, local, isNew: true });
    await page.getByRole("button", { name: /^Go on with Bee/ }).click();
    await playerOpen();
    expect(local.has(metDaysKey)).toBe(false);
    await page.getByRole("button", { name: /^Next/ }).click();
    await seen("You can introduce yourself in Thai.");
    await expect
      .poll(() => [...(parseMetDays(local.get(metDaysKey) ?? null)?.lines.keys() ?? [])])
      .toEqual([
        "hello",
        "my-name-sam",
        "whats-your-name",
        "from-uk",
        "studying",
        "nice-to-meet-you",
      ]);
  });

  test("the last page of the talk opened again counts nothing", async () => {
    const local = new Map([[conversationKey, spoken]]);
    await mountApp(`/hello${lastPage}`, { content, local });
    await seen("You can introduce yourself in Thai.");
    expect(local.has(metDaysKey)).toBe(false);
  });

  test("the last page ends it, so the app opens with Home also when it was closed there", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "talk nice-too"],
      [conversationKey, spoken],
    ]);
    const app = await mountApp("/", { content, local, isNew: true });
    await page.getByRole("button", { name: /^Go on with Bee/ }).click();
    await playerOpen();
    expect(local.has(startedKey)).toBe(false);
    await page.getByRole("button", { name: /^Next/ }).click();
    await seen("You can introduce yourself in Thai.");
    await expect.poll(() => [local.has(startedKey), local.get(placeKey)]).toEqual([true, ""]);
    await page.getByRole("button", { name: "Go to Learn" }).click();
    await seen("StreetThai");
    expect([app.address(), app.router.history.canGoBack()]).toEqual(["/", false]);
    expect(page.getByText(note).elements()).toEqual([]);
    expect(local.has(talkedKey)).toBe(true);
  });

  test("Home says after the talk that its first lines are known", async () => {
    const local = new Map([[talkedKey, "done"]]);
    const { router } = await mountApp("/", { content, local });
    await expect.element(known).toBeVisible();
    await router.navigate({ to: "/phrases" });
    await expect.element(known).not.toBeInTheDocument();
    await router.navigate({ to: "/" });
    await expect.element(known, { message: "nothing is done yet" }).toBeVisible();
  });

  test("on a laptop they are known until the first one is done", async () => {
    await page.viewport(1280, 800);
    await mountApp("/", { content, local: new Map([[talkedKey, "done"]]) });
    await expect.element(known).toBeVisible();
    await page.getByRole("button", { name: "Next phrase" }).click();
    await expect.element(known).not.toBeInTheDocument();
  });

  test("a low window keeps the room for Start", async () => {
    await page.viewport(800, 360);
    await mountApp("/", { content, local: new Map([[talkedKey, "done"]]) });
    await expect.element(known).toBeInTheDocument();
    await expect.element(known).not.toBeVisible();
  });

  test("a practice goes on where it was left, and the way back to Bee stays", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "talk own-name"],
      [practiceKey, "learn name"],
      [conversationKey, spoken],
    ]);
    hideTabBar();
    const app = await mountApp("/", { content, local, isNew: true });
    await expect
      .element(page.getByRole("button", { name: "Go on with Bee, line 3" }))
      .toBeVisible();
    await page.getByRole("button", { name: "Go on practising, line 4" }).click();
    await seen("My name’s Bee.");
    await playerOpen();
    expect([app.address(), app.audio.started]).toEqual(["/hello#4", []]);
    await next.click();
    await seen("Where are you from?");
    await expect.poll(() => local.get(practiceKey)).toBe("learn ask-country");
    expect(local.get(placeKey)).toBe("talk own-name");
  });

  test("an answer that was taken back during a practice comes first, with one way to the first line", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "talk own-name"],
      [practiceKey, "learn nice"],
      [conversationKey, JSON.stringify({ name: "", country: "from-uk" })],
    ]);
    await mountApp("/", { content, local, isNew: true });
    await expect
      .element(page.getByRole("button", { name: "Go on with the introduction" }))
      .toBeVisible();
    await expect
      .element(page.getByRole("button", { name: "Start again from line 1" }))
      .toBeInTheDocument();
  });

  test.for([
    { at: "/topics/introducing-yourself", width: 390 },
    { at: "/topics/introducing-yourself", width: 1440 },
    { at: "/settings/help", width: 390 },
    { at: "/settings/help", width: 1440 },
  ])(
    "$at has a row for it at $width, which opens the lines once there are some",
    async ({ at, width }) => {
      await page.viewport(width, 900);
      const app = await mountApp(at, { content, local: new Map([[conversationKey, spoken]]) });
      const row = page.getByRole("link", { name: "Introduction: your first conversation" });
      await row.click();
      await seen("These are your lines.");
      await page.getByRole("button", { name: "Back" }).click();
      await expect.poll(app.address).toBe(at);
      await expect.element(row).toHaveFocus();
    },
  );

  test.for([390, 1440])(
    "at %s px the Topic with “Hello!” leads back to it too, once the Learner has had it",
    async (width) => {
      await page.viewport(width, 900);
      const local = new Map([[conversationKey, spoken]]);
      const app = await mountApp("/topics/greetings", { content, local });
      const row = page.getByRole("link", {
        name: "Introduction: your first conversation Talk with Bee, your neighbour, again",
      });
      await row.click();
      await seen("These are your lines.");
      await page.getByRole("button", { name: "Back" }).click();
      await expect.poll(app.address).toBe("/topics/greetings");
      await expect.element(row).toHaveFocus();
    },
  );

  test("the open line is kept for the next time the app opens", async () => {
    const { local } = await landed();
    await start.click();
    await seen("Hello!");
    await playerOpen();
    await next.click();
    await seen("My name’s Sam.");
    await expect.poll(() => local.get(placeKey)).toBe("learn own-name");
  });

  test("a conversation that was left goes on at its line in silence, and Back leads out of it", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "learn own-name"],
    ]);
    const app = await mountApp("/", { content, local, isNew: true });
    const goOn = page.getByRole("button", { name: "Go on with the introduction" });
    await expect.element(goOn).toBeVisible();
    expect(start.elements(), "Start has given way").toEqual([]);
    await goOn.click();
    await seen("My name’s Sam.");
    await playerOpen();
    expect([app.address(), app.audio.started]).toEqual(["/hello#2", []]);
    await page.getByRole("button", { name: "Back" }).click();
    await seen("Hello!");
    await page.getByRole("button", { name: "Back" }).click();
    await expect.element(goOn, { message: "the way back stays" }).toBeVisible();
  });

  test("the lines can be practised again, the way back to Bee stays, and Skip forgets it", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "talk own-name"],
      [conversationKey, JSON.stringify({ name: "Jo", country: "from-uk", occupation: "retired" })],
    ]);
    hideTabBar();
    const app = await mountApp("/", { content, local, isNew: true });
    const goOn = page.getByRole("button", { name: "Go on with Bee, line 3" });
    const again = page.getByRole("button", { name: "Practise the conversation again first" });
    await expect.element(goOn).toBeVisible();
    await again.click();
    await seen("Hello!");
    await expect.poll(() => app.audio.started.length).toBe(1);
    await page.getByRole("button", { name: "Back" }).click();
    await expect.element(goOn).toBeVisible();
    await again.click();
    await seen("Hello!");
    await expect.poll(() => app.audio.started.length).toBe(2);
    expect(app.address()).toBe("/hello");
    expect(local.get(conversationKey), "the name stays").toContain("Jo");
    await playerOpen();
    await next.click();
    await seen("My name’s Sam.");
    await page.getByRole("button", { name: "Skip introduction" }).click();
    await seen("StreetThai");
    expect([app.address(), local.get(placeKey)]).toEqual(["/", ""]);
  });

  test("after going on, Skip leads to a Home that is there once", async () => {
    const local = new Map([
      [politeWordKey, "krap"],
      [placeKey, "learn own-name"],
    ]);
    const app = await mountApp("/", { content, local, isNew: true });
    await page.getByRole("button", { name: "Go on with the introduction" }).click();
    await seen("My name’s Sam.");
    await playerOpen();
    await page.getByRole("button", { name: "Next line, without playing" }).click();
    await seen("My name’s …");
    await page.getByRole("button", { name: "Skip introduction" }).click();
    await seen("StreetThai");
    expect([app.address(), app.router.history.canGoBack()]).toEqual(["/", false]);
    expect([local.has(startedKey), local.get(placeKey)]).toEqual([true, ""]);
  });

  test.for([390, 1440])(
    "a job from the second list stands in the row of the Topic too, at %s px",
    async (width) => {
      await page.viewport(width, 900);
      const local = new Map([
        [
          conversationKey,
          JSON.stringify({ name: "", country: "from-uk", occupation: "im-a-nurse" }),
        ],
      ]);
      await mountApp("/topics/introducing-yourself", { content: jobCatalog, local });
      const row = page.getByRole("link", { name: "Introduction: your first conversation" });
      await expect.element(row).toHaveAccessibleDescription(/^I'm a nurse\s*rian mid tone/);
    },
  );

  test.for([
    { at: "/topics/introducing-yourself", width: 390 },
    { at: "/topics/introducing-yourself", width: 1440 },
  ])("$at shows what the Learner said about their work at $width", async ({ at, width }) => {
    await page.viewport(width, 900);
    await mountApp(at, { content, local: new Map([[conversationKey, spoken]]) });
    const row = page.getByRole("link", { name: "Introduction: your first conversation" });
    await expect.element(row).toHaveAccessibleDescription(/^I'm studying\s*rian mid tone/);
  });

  test.for([
    { title: "skipped the conversation", choices: undefined },
    {
      title: "took the question about work back",
      choices: { country: "from-uk", occupation: "none" },
    },
    { title: "chose a line that is gone", choices: { country: "from-uk", occupation: "gone" } },
  ])("the row has only its title for somebody who $title", async ({ choices }) => {
    const local = new Map<string, string>();
    if (choices !== undefined) {
      local.set(conversationKey, JSON.stringify({ name: "", ...choices }));
    }
    await mountApp("/topics/introducing-yourself", { content, local });
    const row = page.getByRole("link", {
      name: "Introduction: your first conversation",
      exact: true,
    });
    await expect.element(row).toBeVisible();
  });

  test("when the conversation cannot load, Start opens Home", async () => {
    const local = new Map([[politeWordKey, "krap"]]);
    const broken = { ...content, getFirstConversation: () => Promise.reject(new Error("offline")) };
    const app = await mountApp("/", { content: broken, local, isNew: true });
    await start.click();
    await seen("StreetThai");
    expect([app.address(), app.audio.silent]).toEqual(["/", undefined]);
  });

  test("a row that was drawn before another tab finished the conversation loses nothing", async () => {
    const local = new Map<string, string>();
    await mountApp("/settings/help", { content, local });
    const row = page.getByRole("link", { name: "Introduction: your first conversation" });
    await expect.element(row).toBeVisible();
    local.set(conversationKey, spoken);
    await row.click();
    await seen("Hello!");
    expect(local.get(conversationKey)).toBe(spoken);
  });

  test("the row opens the first line for somebody without lines, and other Topics have no row", async () => {
    const app = await mountApp("/topics/introducing-yourself", { content });
    await page.getByRole("link", { name: "Introduction: your first conversation" }).click();
    await seen("Hello!");
    await app.router.navigate({ to: "/topics/$id", params: { id: "greetings" } });
    await expect
      .poll(() =>
        page.getByRole("link", { name: "Introduction: your first conversation" }).elements(),
      )
      .toEqual([]);
  });
});

const lastPage = `#${addressOf({ part: "done" })}`;
const spoken = JSON.stringify({ name: "", country: "from-uk", occupation: "studying" });

async function seen(title: string): Promise<void> {
  await expect.element(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

/** The answers take no tap at first, so that a double tap on Next does not choose one. */
async function answersOpen(): Promise<void> {
  await expect
    .element(page.getByRole("group", { name: /^Choose your/ }))
    .toHaveAttribute("data-guarded", "false");
}

/** The player takes no tap right after a change of the line, so that a double tap skips none. */
async function playerOpen(): Promise<void> {
  await expect
    .poll(() =>
      document.querySelector('[data-slot="conversation-player"]')?.getAttribute("data-guarded"),
    )
    .toBe("false");
}

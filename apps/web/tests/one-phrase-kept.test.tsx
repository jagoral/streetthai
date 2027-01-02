import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { useAppPage } from "./app-harness.tsx";
import { where } from "../src/features/three-places/where.ts";
import { key, phrase } from "./one-phrase-page.ts";
import { mountPlaces, wholeLibrary, withPass } from "./places-device.ts";
import { refusing } from "./refusing-device.ts";
import { choosePoliteWord } from "./screen-checks.ts";

useAppPage("one-phrase-kept-test", [390, 844]);

const save = key("Save phrase");
const status = page.getByRole("status").first();

test("a phrase saved while the database still loads is there when the app opens again", async () => {
  const local = new Map<string, string>();
  const app = await mountPlaces(phrase("how-much"), {
    local,
    device: (own) => ({ ...own, open: () => new Promise(() => {}) }),
  });
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  expect(await app.stored()).toEqual([]);
  await app.close();
  const next = await mountPlaces(phrase("how-much"), { local });
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.poll(next.stored).toEqual(["how-much"]);
});

test("the first Save asks the browser once to keep the saves, and an error changes nothing", async () => {
  let asked = 0;
  const app = await mountPlaces(phrase("how-much"), {
    persist: () => {
      asked += 1;
      return Promise.reject(new TypeError("not here"));
    },
  });
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much"]);
  await save.click();
  await expect.poll(app.stored).toEqual([]);
  await save.click();
  await expect.poll(app.stored).toEqual(["how-much"]);
  expect(asked).toBe(1);
});

test("a device that refuses to save says so, and the same tap works later", async () => {
  const disk = { isFull: true };
  const app = await mountPlaces(phrase("how-much"), { device: (own) => refusing(own, disk) });
  const release = app.clock.hold();
  await save.click();
  await expect.element(status).toHaveTextContent("Couldn't save. Try again.");
  await expect.element(save).toHaveAttribute("aria-pressed", "false");
  release();
  disk.isFull = false;
  await save.click();
  await expect.element(save).toHaveAttribute("aria-pressed", "true");
  await expect.poll(app.stored).toEqual(["how-much"]);
});

test("the phone keeps that the meanings are off, also for an answer", async () => {
  const local = new Map<string, string>();
  const app = await mountPlaces(phrase("not-spicy"), { local });
  await key("More").click();
  await page.getByRole("switch", { name: "Word meanings" }).click();
  await app.close();
  await mountPlaces(phrase("not-spicy"), { local });
  await expect.element(heading("Not spicy, please.")).toBeVisible();
  expect(meanings()).toHaveLength(0);
  await key("Play: This dish isn't spicy.").click();
  await expect.element(heading("This dish isn't spicy.")).toBeVisible();
  expect(meanings()).toHaveLength(0);
});

test("the dots change the polite word for the whole app, also when it opens again", async () => {
  const local = new Map<string, string>();
  const app = await mountPlaces(phrase("not-spicy"), { local });
  await key("More").click();
  await choosePoliteWord("female");
  await expect.poll(lastSound).toBe("kâ");
  await app.router.navigate({ to: phrase("no-chili") });
  await expect.element(heading("No chili, please.")).toBeVisible();
  await expect.poll(lastSound).toBe("kâ");
  await app.close();
  await mountPlaces(where.place.replace("$id", "eat"), { local });
  await expect.element(page.getByText("kâ", { exact: false }).first()).toBeVisible();
});

test("in an answer of two sentences the second one starts a row", async () => {
  await mountPlaces(phrase("eaten-yet"), withPass);
  await key("Play: Not yet. Have you?").click();
  await expect.poll(rows).toEqual(["yang ləəi", "lɛ́ɛo pîi lâ kráp"]);
});

test("the call for help says that it is only for real danger", async () => {
  await mountPlaces(phrase("help-me"));
  await expect.element(page.getByText("Only for real danger")).toBeVisible();
});

test.each([where.today, where.phrases, where.topic.replace("$id", "health")])(
  "%s loads the sound of the free phrases that call for help, for a time without a signal",
  async (path) => {
    const { audio } = await mountPlaces(path);
    const wanted = await Promise.all(
      ["help-me", "call-an-ambulance", "to-hospital", "call-the-police"].map(
        async (id) => (await wholeLibrary.getPhrase(id))?.lines.male.clip?.url,
      ),
    );
    expect(wanted).not.toContain(undefined);
    await expect.poll(() => audio.loaded).toEqual(expect.arrayContaining(wanted));
  },
);

test("a phrase gives the focus to its own title, not to the one that waits beside it", async () => {
  const app = await mountPlaces(where.phrases);
  await page.getByRole("heading", { level: 1 }).click();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  await app.router.navigate({ to: phrase("not-spicy") });
  await expect.element(heading("Not spicy, please.")).toHaveFocus();
});

function meanings() {
  return document.querySelectorAll('main [data-slot="word-meaning"]');
}

function openWords(): readonly Element[] {
  return [
    ...document.querySelectorAll('[data-slot="large-words"] [data-slot="tone-syllable-text"]'),
  ].filter((word) => word.closest("[inert]") === null);
}

function lastSound(): string | null | undefined {
  return openWords().at(-1)?.textContent;
}

/** The words of the large line, by the rows in which they stand. */
function heading(name: string) {
  return page.getByRole("heading", { level: 1, name, exact: true });
}

/** The sounds of the open line, row by row. */
function rows(): readonly string[] {
  return [...document.querySelectorAll('[data-slot="talk-words"][data-ride] [data-row]')].map(
    (row) =>
      [...row.querySelectorAll('[data-slot="talk-word"]')]
        .map((word) =>
          [...word.querySelectorAll('[data-slot="tone-syllable-text"]')]
            .map(({ textContent }) => textContent)
            .join("-"),
        )
        .join(" "),
  );
}

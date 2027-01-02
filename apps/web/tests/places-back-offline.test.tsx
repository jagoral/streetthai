import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { useAppPage } from "./app-harness.tsx";
import { mountPlaces, wholeLibrary } from "./places-device.ts";

useAppPage("places-back-offline-test", [390, 844]);

const title = (name: string) => page.getByRole("heading", { level: 1, name });

test.each([
  { address: "/phrases", name: "Phrases" },
  { address: "/phrases/places/first", name: "First words" },
  { address: "/topics/greetings", name: "First words" },
  { address: "/food", name: "Dishes" },
  { address: "/food/pad-thai", name: "Pad Thai" },
])(
  "Back to $address loads nothing again, because a phone without a signal may lack it",
  async (the) => {
    let hasSignal = true;
    const ask =
      <Asked extends readonly unknown[], Answer>(load: (...asked: Asked) => Promise<Answer>) =>
      (...asked: Asked) =>
        hasSignal ? load(...asked) : Promise.reject(new Error("There is no signal."));
    const app = await mountPlaces(the.address, {
      content: {
        ...wholeLibrary,
        getPhrase: ask(wholeLibrary.getPhrase),
        listDishes: ask(wholeLibrary.listDishes),
        getDish: ask(wholeLibrary.getDish),
      },
    });
    await expect.element(title(the.name)).toBeVisible();
    const rests = () =>
      expect
        .poll(() => app.router.state.matches.every(({ isFetching }) => isFetching === false))
        .toBe(true);
    await rests();
    const loadedAt = app.router.state.matches.at(-1)?.updatedAt;
    await app.router.navigate({ to: "/days" });
    await expect.element(title("My days")).toBeVisible();
    hasSignal = false;
    app.router.history.back();
    await expect.element(title(the.name)).toBeVisible();
    await rests();
    await expect.element(title(the.name)).toBeVisible();
    expect(app.router.state.matches.at(-1)?.updatedAt).toBe(loadedAt);
  },
);

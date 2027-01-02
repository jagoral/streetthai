import { createContentCatalog, voices } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { expect, test } from "vitest";
import { lineOfOrder } from "../src/features/one-dish/dish-words-here.ts";
import { createLearnNext, learnNextKey } from "../src/features/lines/learn-next.ts";
import { mapStorage } from "./map-storage.ts";

function phone(local = new Map<string, string>()) {
  const open = () => createLearnNext(() => mapStorage(local));
  return { local, open };
}

test("rule 16: Learn it next puts a line before the lines of a Topic, and twice changes nothing", () => {
  const list = phone().open();
  list.takeAll(["hello", "thank-you", "how-much"]);
  list.take("how-much");
  expect(list.read().ids).toEqual(["how-much", "hello", "thank-you"]);

  const once = list.read();
  list.take("how-much");
  expect(list.read()).toBe(once);
});

test("rule 16: Undo restores the order before, also of a line that a Topic had brought", () => {
  const list = phone().open();
  list.takeAll(["hello", "thank-you", "how-much"]);
  list.take("check-bill");
  const before = list.read().ids;

  for (const id of ["thank-you", "not-spicy"]) {
    list.take(id);
    expect(list.read().ids).not.toEqual(before);
    list.undo(id);
    expect(list.read().ids).toEqual(before);
  }
});

test("several wait in the order in which they were taken, and only the first is for the next talk", () => {
  const list = phone().open();
  list.take("check-bill");
  list.take("not-spicy");
  expect(list.read().ids).toEqual(["check-bill", "not-spicy"]);
  expect(list.read().taken).toEqual(["check-bill", "not-spicy"]);
});

test("the lines of a Topic wait in their order behind all others, each once, and Undo takes them out again", () => {
  const list = phone().open();
  list.take("check-bill");
  list.takeAll(["hello", "check-bill", "thank-you"]);
  const once = list.read();
  expect(once.ids).toEqual(["check-bill", "hello", "thank-you"]);
  list.takeAll(["hello", "check-bill", "thank-you"]);
  expect(list.read()).toBe(once);

  list.undoAll(["hello", "check-bill", "thank-you"]);
  expect(list.read().ids).toEqual(["check-bill"]);
});

test("the list stays on the phone, and another tab hears of it", () => {
  const { local, open } = phone();
  const [one, other] = [open(), open()];
  let heard = 0;
  other.subscribe(() => (heard += 1));
  one.take("not-spicy");
  other.refresh();
  expect(heard).toBe(1);
  expect(other.read().ids).toEqual(["not-spicy"]);
  expect(open().read().ids).toEqual(["not-spicy"]);

  other.refresh();
  expect(heard).toBe(1);
  expect(local.has(learnNextKey)).toBe(true);
});

test("what cannot be read is no list, and a phrase that got a new id waits under it", () => {
  const { local, open } = phone();
  for (const broken of ["{", "7", `{"taken":"hello"}`, "null"]) {
    local.set(learnNextKey, broken);
    expect(open().read().ids).toEqual([]);
  }
  local.set(learnNextKey, `{"taken":["hello",7,"hello"],"behind":["thank-you"]}`);
  expect(open().read().ids).toEqual(["hello", "thank-you"]);
});

const full = mapStorage();
const blocked = {
  "blocks its storage": () => {
    throw new DOMException("no storage", "SecurityError");
  },
  "has no room left": () => ({
    ...full,
    setItem: () => {
      throw new DOMException("full", "QuotaExceededError");
    },
  }),
};

test.each(Object.entries(blocked))(
  "in a browser that %s the list lasts until the app closes",
  (_, open) => {
    const list = createLearnNext(open);
    list.take("not-spicy");
    list.take("hello");
    expect(list.read().ids).toEqual(["not-spicy", "hello"]);
    list.refresh();
    expect(list.read().ids).toEqual(["not-spicy", "hello"]);
    list.undo("not-spicy");
    expect(list.read().ids).toEqual(["hello"]);
  },
);

test("the order of each of the 30 dishes is a line that a talk can load, with every choice of what is in it", async () => {
  const library = createContentCatalog("internal", committedLibrary);
  const dishes = await library.listDishes();
  expect(dishes).toHaveLength(30);
  const ids = await Promise.all(
    dishes.map(async ({ slug }) => {
      const orders = (await library.getShortOrders(slug))?.orders ?? [undefined];
      return orders.map((order) => lineOfOrder(slug, order));
    }),
  );
  const { find } = await library.loadTalkLines(ids.flat());
  expect(ids.flat().filter((id) => voices.some((voice) => find(id, voice) === undefined))).toEqual(
    [],
  );
});

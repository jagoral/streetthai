import { expect, test } from "vitest";
import { committedLibrary } from "../committed.ts";
import { dishMeats, dishOrders } from "../dish-orders.ts";
import { createContentCatalog } from "../index.ts";

const catalog = createContentCatalog("internal", committedLibrary);
const dishes = Object.entries(dishOrders);
const orders = dishes.flatMap(([, dish]) => dish.orders);

test("short orders belong to a dish of the library, and each has its own id", async () => {
  const slugs = new Set((await catalog.loadLists()).dishes.map(({ slug }) => slug));
  expect(Object.keys(dishOrders).filter((slug) => !slugs.has(slug))).toEqual([]);
  expect(new Set(orders.map(({ id }) => id)).size).toBe(orders.length);
});

test("a dish has one short order, or two to five that differ in the meat and in the button", () => {
  const wrong = dishes.filter(([, { orders: own, description }]) => {
    const choices = own.flatMap(({ choice }) => choice ?? []);
    const wanted = own.length === 1 ? 0 : own.length;
    return (
      own.length > 5 ||
      new Set(choices.map(({ meat }) => meat)).size !== wanted ||
      new Set(choices.map(({ name }) => name)).size !== wanted ||
      (description === undefined) !== (wanted === 0)
    );
  });
  expect(wrong).toEqual([]);
});

test("every meat is a choice of some dish", () => {
  const chosen = new Set(orders.flatMap(({ choice }) => choice?.meat ?? []));
  expect(dishMeats.filter((meat) => !chosen.has(meat))).toEqual([]);
});

test("no text of a short order promises that something is missing, and plain pad thai names its dried shrimp", () => {
  const texts = [
    ...orders.flatMap(({ meaning, choice }) => [meaning, choice?.name ?? ""]),
    ...dishes.flatMap(([, { name, description, advice }]) => [name, description, advice ?? ""]),
  ].flatMap((text) => text ?? []);
  expect(
    texts.filter((text) => /\b(?:no|not|without|free|vegetarian|vegan)\b/iu.test(text)),
  ).toEqual([]);
  const plain = dishOrders["pad-thai"]?.orders.find(({ choice }) => choice?.meat === "plain");
  expect(plain?.meaning).toBe("Plain pad thai, usually with dried shrimp");
  expect(plain?.choice?.name).toBe("Plain, usually with dried shrimp");
});

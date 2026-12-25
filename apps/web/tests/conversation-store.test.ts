import { expect, test } from "vitest";
import {
  conversationKey,
  createConversationStore,
} from "../src/features/conversation/conversation-store.ts";
import { noChoices } from "../src/features/conversation/conversation-steps.ts";

const choices = { name: "Jo", country: "from-poland", occupation: undefined };

test("the choices are there after a reload", () => {
  const local = storage();
  const store = createConversationStore(() => local);
  expect(store.read()).toEqual(noChoices);
  store.keep(choices);
  expect(createConversationStore(() => local).read()).toEqual(choices);
});

test("without storage the choices last until the app is closed", () => {
  const store = createConversationStore(() => {
    throw new Error("blocked");
  });
  expect(store.read()).toEqual(noChoices);
  store.keep(choices);
  expect(store.read()).toEqual(choices);
});

test("something else under the key counts as nothing", () => {
  expect([read("not json"), read('{"name":3}')]).toEqual([noChoices, noChoices]);
});

function read(kept: string) {
  return createConversationStore(() => storage(kept)).read();
}

function storage(kept?: string) {
  const values = new Map(kept === undefined ? [] : [[conversationKey, kept]]);
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
  };
}

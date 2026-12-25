import { expect, test } from "vitest";
import { storeBundles, type Bundle } from "../src/service-worker/store-bundles.ts";

const origin = "https://streetthai.test";
const code: Bundle = {
  address: "/assets/precache-0-code.json",
  keys: ["assets/a-1.js", "assets/b-1.js", "assets/c-1.js", "assets/d-1.js"],
};
const pages: Bundle = {
  address: "/assets/precache-1-pages.json",
  keys: ["/?__WB_REVISION__=1", "food?__WB_REVISION__=1", "saved?__WB_REVISION__=1"],
};

test("a first install loads the bundles alone and stores each file with its type", async () => {
  const phone = createPhone();
  await phone.install([code, pages]);
  expect(phone.asked).toEqual([code.address, pages.address]);
  expect(phone.keys()).toEqual([...code.keys, ...pages.keys].toSorted());
  expect(await phone.read("food?__WB_REVISION__=1")).toEqual(["text/html", "food"]);
});

test("an update loads one changed code file and not its bundle, and the pages in one bundle", async () => {
  const phone = createPhone([...code.keys, ...pages.keys]);
  const newCode = { address: "/assets/x.json", keys: [...code.keys.slice(1), "assets/a-2.js"] };
  const newPages = { address: "/assets/y.json", keys: ["/?__WB_REVISION__=2", ...pages.keys] };
  await phone.install([newCode, newPages]);
  expect(phone.asked).toEqual(["/assets/a-2.js", newPages.address]);
  expect(phone.keys()).toEqual(expect.arrayContaining(["assets/a-2.js", "/?__WB_REVISION__=2"]));
});

test.each([
  ["is missing on the server", () => new Response("", { status: 404 }), "StoreError"],
  ["leads to a page", redirectedTo, "StoreError"],
  ["is a page", () => new Response("<!doctype html>"), "SyntaxError"],
  ["arrives half", () => new Response('{"assets/a-1.js":{"type":"text/java'), "SyntaxError"],
  ["lacks a file", () => Response.json({ "assets/a-1.js": fileOf("a") }), "StoreError"],
  ["never arrives", () => Promise.reject(new TypeError("no signal")), "TypeError"],
])(
  "an install fails when a bundle %s, and the next one completes it",
  async (_name, answer, name) => {
    const phone = createPhone();
    phone.answerInstead(code.address, answer);
    await expect(phone.install([code, pages])).rejects.toThrow(expect.objectContaining({ name }));
    phone.answerInstead();
    await phone.install([code, pages]);
    expect(phone.keys()).toEqual([...code.keys, ...pages.keys].toSorted());
  },
);

test("an install fails when another version cleans the cache meanwhile", async () => {
  const phone = createPhone(code.keys);
  phone.answerInstead(pages.address, (address) => {
    phone.forget(code.keys[0]);
    return answerWhole(address);
  });
  await expect(phone.install([code, pages])).rejects.toThrow(
    "assets/a-1.js is gone from the cache",
  );
});

type Answer = (address: string) => Response | Promise<Response>;

interface BrokenBundle {
  readonly address: string;
  readonly answer: Answer;
}

function createPhone(stored: readonly string[] = []) {
  const files = new Map(stored.map((key) => [new URL(key, origin).href, new Response("old")]));
  const asked: string[] = [];
  let broken: BrokenBundle | undefined;
  return {
    asked,
    answerInstead: (address?: string, answer?: Answer) => {
      broken = address && answer ? { address, answer } : undefined;
    },
    forget: (key = "") => files.delete(new URL(key, origin).href),
    install: (bundles: readonly Bundle[]) =>
      storeBundles({
        bundles,
        origin,
        cache: {
          keys: async () => [...files.keys()].map((url) => new Request(url)),
          put: async (url, response) => {
            files.set(String(url), response);
          },
        },
        fetch: async (address) => {
          asked.push(address);
          return broken?.address === address ? broken.answer(address) : answerWhole(address);
        },
      }),
    keys: () =>
      [...files.keys()].map((url) => url.replace(`${origin}/`, "").replace(/^\?/, "/?")).toSorted(),
    read: async (key: string) => {
      const response = files.get(new URL(key, origin).href);
      return [response?.headers.get("content-type"), await response?.text()];
    },
  };
}

function answerWhole(address: string): Response {
  const keys = [code, pages].find((bundle) => bundle.address === address)?.keys ?? [
    "/?__WB_REVISION__=2",
  ];
  return address.endsWith(".json")
    ? Response.json(Object.fromEntries(keys.map((key) => [key, fileOf(key)])))
    : new Response("the file");
}

function fileOf(key: string) {
  return { type: "text/html", text: key.replace(/\?.*/, "") };
}

function redirectedTo(address: string): Response {
  return Object.defineProperty(new Response(address), "redirected", { value: true });
}

import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { expect, test } from "vitest";
import { routeTree } from "../src/routeTree.gen.ts";
import { routerContext } from "./router-context.ts";

const content = createContentCatalog("internal", committedLibrary);
const phrase = first(content.phrases);
const topic = first(content.topics);
const set = first(content.wordSets);
const buildUp = first(
  content.topics.flatMap(({ scenes }) => scenes).flatMap(({ buildUps }) => buildUps),
);
const dish = first(await content.listDishes());

/** Every page of the app, with an address of it and its name. A new page needs a line here and a title. */
const pages: Readonly<Record<string, readonly [address: string, name: string]>> = {
  "/settings/": ["/settings", "Settings"],
  "/phrases/build/$id": [
    `/phrases/build/${buildUp.id}`,
    `Build a sentence with “${buildUp.meaning}”`,
  ],
  "/phrases/build/$id/replies": [
    `/phrases/build/${buildUp.id}/replies`,
    `Build a sentence with “${buildUp.meaning}”`,
  ],
  "/phrases/words/": ["/phrases/words", "Words"],
  "/phrases/words/$id": [`/phrases/words/${set.id}`, set.title],
  "/prices": ["/prices", "Listen to prices"],
  "/answers": ["/answers", "Listen to answers"],
  "/sounds": ["/sounds", "How to read the sounds"],
  "/stall": ["/stall", "Talk at the drinks stall"],
  "/plans": ["/plans", "Thailand Pass"],
  "/settings/account": ["/settings/account", "Account"],
  "/settings/help": ["/settings/help", "Help and legal"],
  "/settings/pass": ["/settings/pass", "Thailand Pass"],
  "/settings/polite": ["/settings/polite", "Polite word"],
  "/days/": ["/days", "My days"],
  "/days/told": ["/days/told", "One day"],
  "/days/hear": ["/days/hear", "Hear a month"],
  "/days/held": ["/days/held", "A whole talk"],
  "/days/people": ["/days/people", "Real people you heard"],
  "/start": ["/start", "Your first talk"],
  "/talk": ["/talk", "Daily talk"],
  "/phrases/": ["/phrases", "Phrases"],
  "/phrases/places/$id": ["/phrases/places/help", "Help"],
  "/phrases/practise": ["/phrases/practise", "Listen and practise"],
  "/phrases/lines": ["/phrases/lines", "Your lines"],
  "/phrases/$id": [`/phrases/${phrase.id}`, phrase.meaning.replace(/\.$/, "")],
  "/phrases/$id/replies": [`/phrases/${phrase.id}/replies`, phrase.meaning.replace(/\.$/, "")],
  "/food/": ["/food", "Dishes"],
  "/food/$slug": [`/food/${dish.slug}`, dish.name],
  "/topics/$id": [`/topics/${topic.id}`, topic.title],
  "/privacy": ["/privacy", "Privacy Policy"],
  "/refund": ["/refund", "Refund Policy"],
  "/terms": ["/terms", "Terms of Service"],
};

/** *Today* is also the landing page, whose link people send to a friend, so it has only the name of the app. */
const homeAndLanding = "/";

const frames = ["__root__", "/_places"];

/** Addresses that show no page: the API, the frame that leads to the real address, and the addresses of before, which lead on. */
const withoutPage = [
  "/api/$",
  "/phrases/app-shell",
  "/hello",
  "/earlier",
  "/polite-word",
  "/saved",
  "/new/$",
];

test("every page has an address and a name here", () => {
  const { routesById } = createRouter({ routeTree, context: routerContext(content) });
  const paths = Object.values(routesById)
    .filter(({ id, fullPath }) => !frames.includes(id) && fullPath !== undefined)
    .map(({ fullPath }) => String(fullPath));
  expect(paths.toSorted()).toEqual(
    [...Object.keys(pages), homeAndLanding, ...withoutPage].toSorted(),
  );
});

test.each(Object.entries(pages))("%s has its own title", async (_path, [address, name]) => {
  expect(await titleAt(address)).toBe(`${name} · StreetThai`);
});

test("Today has only the name of the app", async () => {
  expect(await titleAt(homeAndLanding)).toBe("StreetThai");
});

test("no title shows Thai, also not of something locked", async () => {
  const addresses = [
    ...content.phrases.map(({ id }) => `/phrases/${id}`),
    ...content.topics.map(({ id }) => `/topics/${id}`),
    ...content.wordSets.map(({ id }) => `/phrases/words/${id}`),
    ...(await content.listDishes()).map(({ slug }) => `/food/${slug}`),
  ];
  const titles = await Promise.all(addresses.map(titleAt));
  expect(
    titles.filter((title) => title === "StreetThai" || /\p{Script=Thai}/u.test(title)),
  ).toEqual([]);
});

async function titleAt(address: string): Promise<string> {
  const router = createRouter({
    routeTree,
    context: routerContext(content),
    history: createMemoryHistory({ initialEntries: [address] }),
  });
  await router.load();
  const titles = router.state.matches
    .flatMap(({ meta }) => meta ?? [])
    .flatMap((tag) => (tag !== undefined && "title" in tag ? [String(tag.title)] : []));
  return titles.at(-1) ?? "";
}

function first<T>(items: readonly T[]): T {
  const [item] = items;
  if (item === undefined) throw new Error("the library is empty");
  return item;
}

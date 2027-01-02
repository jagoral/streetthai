import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { mergeConfig, resolveConfig, type InlineConfig, type PluginOption } from "vite";
import { expect, test } from "vitest";
import { where } from "../src/features/three-places/where.ts";
import { BUILD_MODE } from "../src/build-mode.ts";
import { loadBuildContent } from "../src/build-content.ts";
import viteConfig, {
  indexingRules,
  placesRule,
  nitroOptions,
  picturesWithoutHash,
  prerenderedRoutes,
  pwaOptions,
  tanstackStartOptions,
} from "../vite.config.ts";

const webDir = new URL("../", import.meta.url);
/**
 * What Vite makes of the config file and the options of a command. The file is loaded once, above: Vite would
 * bundle it and run it again, with the whole library, for each question. The plugin that writes `routeTree.gen.ts`
 * is left out: it only reads the finished options, and a test must not write into `src`.
 */
const webConfig: InlineConfig = {
  ...viteConfig,
  plugins: (await pluginsIn(viteConfig.plugins)).filter(
    (plugin) => !(plugin && "name" in plugin && plugin.name === "tanstack:router-generator"),
  ),
  configFile: false,
  root: fileURLToPath(webDir),
};

async function pluginsIn(option: PluginOption): Promise<PluginOption[]> {
  const plugin = await option;
  return Array.isArray(plugin) ? (await Promise.all(plugin.map(pluginsIn))).flat() : [plugin];
}

interface RootManifest {
  workspaces: { catalog: Record<string, string> };
}

interface WorkspaceManifest {
  dependencies: Record<string, string>;
  devDependencies: Record<string, string>;
}

test("vite-plugin-pwa builds and workbox-window ships, both pinned exactly in the catalog", () => {
  const rootManifest: RootManifest = JSON.parse(
    readFileSync(new URL("../../package.json", webDir), "utf8"),
  );
  const { catalog } = rootManifest.workspaces;
  expect(catalog).toMatchObject({ "vite-plugin-pwa": "2.0.0", "workbox-window": "7.4.1" });
  expect(catalog).not.toHaveProperty("@vite-pwa/tanstack");

  const manifest: WorkspaceManifest = JSON.parse(
    readFileSync(new URL("package.json", webDir), "utf8"),
  );
  expect(manifest.devDependencies).toMatchObject({ "vite-plugin-pwa": "catalog:" });
  expect(manifest.dependencies).toMatchObject({ "workbox-window": "catalog:" });
});

test("a build writes its pages from a free port of its own, and never moves aside to another address", async () => {
  const { preview } = await resolveConfig(
    mergeConfig(webConfig, { preview: { port: 0 } }),
    "serve",
    "production",
    "production",
    true,
  );
  expect(preview).toMatchObject({ host: "127.0.0.1", port: 0 });
});

test("a dev server stands at one exact address, unless somebody opens it to a phone", async () => {
  const { server } = await resolveConfig(webConfig, "serve");
  expect(server.host).toBe("127.0.0.1");
  const { server: open } = await resolveConfig(
    mergeConfig(webConfig, { server: { host: true } }),
    "serve",
  );
  expect(open.host).toBe(true);
});

test("the PWA plugin generates a claiming Workbox service worker without manifest icons", () => {
  const names = (viteConfig.plugins ?? [])
    .flat()
    .map((plugin) => (plugin && "name" in plugin ? plugin.name : undefined));
  expect(names).toContain("vite-plugin-pwa");
  expect(pwaOptions).toMatchObject({
    strategies: "generateSW",
    registerType: "autoUpdate",
    includeManifestIcons: false,
    workbox: { clientsClaim: true, skipWaiting: true, navigateFallback: "phrases/app-shell" },
  });
  const ignored = pwaOptions.workbox.ignoreURLParametersMatching;
  const isIgnored = (name: string) => ignored.some((pattern) => pattern.test(name));
  expect(["list", "set", "from", "show", "utm_source", "phrase"].map(isIgnored)).toEqual([
    true,
    true,
    true,
    true,
    true,
    false,
  ]);
});

test("the page that stands in answers for the phrases of this version, and leaves the rest to the server", () => {
  const { navigateFallbackAllowlist } = pwaOptions.workbox;
  const standsIn = (path: string) => navigateFallbackAllowlist.some((one) => one.test(path));
  const known = prerenderedRoutes.filter((route) => route.startsWith("/phrases/"));
  expect(known.length).toBeGreaterThan(1);
  for (const suffix of ["", "/", "?list=saved"]) {
    expect(known.filter((route) => !standsIn(`${route}${suffix}`))).toEqual([]);
  }
  const { phrases, topics } = createContentCatalog(BUILD_MODE, committedLibrary);
  const buildUps = topics.flatMap(({ scenes }) => scenes.flatMap((scene) => scene.buildUps));
  const withReplies = [
    ...phrases.filter(({ replies }) => replies > 0).map(({ id }) => `/phrases/${id}`),
    ...buildUps.filter(({ phrase }) => phrase.replies > 0).map(({ id }) => `/phrases/build/${id}`),
  ];
  expect(withReplies.length).toBeGreaterThan(1);
  for (const suffix of ["/replies", "/replies/", "/replies?list=saved", "/replies?set=numbers"]) {
    expect(withReplies.filter((route) => !standsIn(`${route}${suffix}`))).toEqual([]);
  }
  const others = ["/", "/phrases", "/phrases/", "/topics/shopping", "/api/v1/health", "/plans"];
  const addedLater = ["/phrases/added-later", ...known.map((route) => `${route}-too`)];
  expect([...others, ...addedLater].filter(standsIn)).toEqual([]);
});

test("the pages behind Phrases under /new open from the page that stands in, and the phone stores none of them", async () => {
  const { phrases, topics, listDishes } = createContentCatalog(BUILD_MODE, committedLibrary);
  const known = [
    where.dishes,
    ...phrases.map(({ id }) => where.phrase.replace("$id", id)),
    ...phrases
      .filter(({ replies }) => replies > 0)
      .map(({ id }) => where.replies.replace("$id", id)),
    ...topics.map(({ id }) => where.topic.replace("$id", id)),
    ...(await listDishes()).map(({ slug }) => where.dish.replace("$slug", slug)),
  ];
  const { navigateFallbackAllowlist } = pwaOptions.workbox;
  const standsIn = (path: string) => navigateFallbackAllowlist.some((one) => one.test(path));
  for (const suffix of ["", "/", "?list=learned", "?place=eat"])
    expect(known.filter((route) => !standsIn(`${route}${suffix}`))).toEqual([]);
  const { filter } = tanstackStartOptions.prerender;
  expect(known.filter((path) => filter({ path }))).toEqual([]);
  expect(known.filter((path) => prerenderedRoutes.includes(path))).toEqual([]);
  const others = [where.today, where.days, where.phrases, where.lines, where.practise];
  const addedLater = known.map((route) => `${route}-too`);
  expect([...others, ...addedLater].filter(standsIn)).toEqual([]);
  expect(others.filter((path) => !filter({ path }))).toEqual([]);
});

test("the nested index.html workaround keys index.html by route (/ and a/b) under a PLATFORM comment", async () => {
  const [transform] = pwaOptions.workbox.manifestTransforms;
  assert.ok(transform, "a manifest transform is configured");
  const entries = ["index.html", "settings/index.html", "a/b/index.html", "assets/x.js"].map(
    (url) => ({ url, revision: null, size: 0 }),
  );

  const result = await transform(entries);

  expect(result.manifest.map(({ url }) => url)).toEqual(["/", "settings", "a/b", "assets/x.js"]);
  expect(readFileSync(new URL("vite.config.ts", webDir), "utf8")).toMatch(
    /\/\/ PLATFORM: workbox-build@7\.4\.1 .*\n.*\n\s+manifestTransforms:/,
  );
});

test("Nitro builds the standalone bun server and hooks the service worker build into vite:compile:before", () => {
  expect(nitroOptions.preset).toBe("bun");
  expect(Object.keys(nitroOptions.hooks)).toEqual(["vite:compile:before"]);
});

test("every picture whose name has no hash is kept for a day", () => {
  const files = readdirSync(new URL("public/", webDir)).map((file) => `/${file}`);
  expect([...picturesWithoutHash].toSorted()).toEqual(files.toSorted());
});

test("only a live build may be listed by search engines", () => {
  const hidden = { "/**": { headers: { "x-robots-tag": "noindex, nofollow" } } };
  expect(indexingRules("live")).toEqual({});
  expect(indexingRules("user-testing")).toEqual(hidden);
  expect(indexingRules("internal")).toEqual(hidden);
  expect(nitroOptions.routeRules).toMatchObject(indexingRules(BUILD_MODE));
});

test("no build lets a search engine list the three places, which nothing links to yet", () => {
  expect(placesRule).toEqual({ "/new/**": { headers: { "x-robots-tag": "noindex, nofollow" } } });
  const open = prerenderedRoutes.filter((route) => /^\/new\b/.test(route));
  expect(open).toHaveLength(19);
  expect(nitroOptions.routeRules).toMatchObject(placesRule);
});

test("the service worker build fails loudly when Nitro has not set its public output folder", () => {
  const resolved = { filename: "sw.js", workbox: { globDirectory: "", swDest: "" } };

  expect(() =>
    // SAFETY: beforeBuildServiceWorker reads only filename and workbox from the resolved options.
    pwaOptions.integration.beforeBuildServiceWorker(resolved as never),
  ).toThrow(expect.objectContaining({ name: "ServiceWorkerBuildError" }));
});

test("a live build stops until a native speaker has checked the sound, and other builds load the committed packs", async () => {
  await expect(loadBuildContent("live")).rejects.toThrow(
    "The pack introducing-yourself cannot go live: no native speaker has checked its sound.",
  );
  for (const mode of ["internal", "user-testing"] as const) {
    const content = await loadBuildContent(mode);
    expect(content.phrases.length).toBeGreaterThan(0);
  }
});

test("a build stops when the index and the packs differ, and names the command that writes it", async () => {
  const [first, ...rest] = committedLibrary.index;
  if (first === undefined) throw new Error("the index is empty");
  const stale = { ...committedLibrary, index: [{ ...first, isWhole: !first.isWhole }, ...rest] };
  await expect(loadBuildContent("internal", stale)).rejects.toThrow("Run bun run content:topics.");
});

test("a build stops when a published pack is not in packs.ts, and says where to add it", async () => {
  const lacking = { ...committedLibrary, entries: committedLibrary.entries.slice(1) };
  const all = committedLibrary.index.map(({ id }) => id).join(", ");
  await expect(loadBuildContent("internal", lacking)).rejects.toThrow(
    `packages/content/lib/packs.ts must list these packs in this order: ${all}. It lists `,
  );
});

test("the app runs in the build mode whose content was checked, whatever an env file says", () => {
  expect(viteConfig.define).toEqual({
    "import.meta.env.VITE_CONTENT_BUILD_MODE": `"${BUILD_MODE}"`,
  });
});

test("the four root tabs, the page that stands in for others, the Settings screens, every Topic page, loaded Phrase Card, Build-up, Word Set and dish page, the complete Sound Spelling intro and First Conversation, the price drill and the legal pages are prerendered through both Nitro routeRules and tanstackStart pages", async () => {
  const catalog = createContentCatalog(BUILD_MODE, committedLibrary);
  const topicPages = catalog.topics.map(({ id }) => `/topics/${id}`);
  const phraseCards = catalog.phrases.map(({ id }) => `/phrases/${id}`);
  const buildUps = catalog.topics.flatMap(({ scenes }) =>
    scenes.flatMap((scene) => scene.buildUps),
  );
  const dishPages = (await catalog.listDishes()).map(({ slug }) => `/food/${slug}`);
  for (const pages of [topicPages, phraseCards, dishPages]) {
    expect(pages.length).toBeGreaterThan(0);
  }
  const routes = [
    "/",
    "/phrases",
    "/phrases/app-shell",
    ...topicPages,
    ...phraseCards,
    ...buildUps.map(({ id }) => `/phrases/build/${id}`),
    ...(catalog.wordSets.length === 0 ? [] : ["/phrases/words"]),
    ...catalog.wordSets.map(({ id }) => `/phrases/words/${id}`),
    ...(catalog.hasSoundIntro ? ["/sounds"] : []),
    "/polite-word",
    ...(catalog.hasFirstConversation ? ["/hello"] : []),
    ...(catalog.hasStallTalk ? ["/stall"] : []),
    "/saved",
    "/food",
    ...dishPages,
    "/settings",
    "/settings/account",
    "/settings/pass",
    "/settings/polite",
    "/settings/help",
    "/prices",
    "/answers",
    "/earlier",
    "/new",
    "/new/talk",
    "/new/start",
    "/new/days",
    "/new/days/told",
    "/new/days/hear",
    "/new/days/held",
    "/new/days/people",
    "/new/phrases",
    "/new/phrases/places/eat",
    "/new/phrases/places/around",
    "/new/phrases/places/help",
    "/new/phrases/places/buy",
    "/new/phrases/places/first",
    "/new/phrases/places/people",
    "/new/phrases/places/room",
    "/new/phrases/places/out",
    "/new/phrases/practise",
    "/new/phrases/lines",
    "/privacy",
    "/terms",
    "/refund",
  ];
  expect(prerenderedRoutes).toEqual(routes);
  expect(tanstackStartOptions).toEqual({
    prerender: { enabled: true, crawlLinks: false, filter: expect.any(Function) },
    pages: routes.map((path) => ({ path })),
  });
  const { filter } = tanstackStartOptions.prerender;
  expect(filter({ path: "/sounds" })).toBe(catalog.hasSoundIntro);
  expect(filter({ path: "/phrases/words/" })).toBe(catalog.wordSets.length > 0);
  expect(filter({ path: "/hello" })).toBe(catalog.hasFirstConversation);
  expect(filter({ path: "/stall" })).toBe(catalog.hasStallTalk);
  expect(filter({ path: "/plans" })).toBe(true);
  expect(nitroOptions.routeRules).toEqual({
    ...indexingRules(BUILD_MODE),
    ...placesRule,
    ...Object.fromEntries(routes.map((path) => [path, { prerender: true }])),
    ...Object.fromEntries(
      picturesWithoutHash.map((path) => [
        path,
        { headers: { "cache-control": "public, max-age=86400" } },
      ]),
    ),
  });
});

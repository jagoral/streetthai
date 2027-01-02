import type { BuildMode } from "@streetthai/content";
import { phrasePlaces } from "@streetthai/content/phrase-places";
import { designTokens } from "@streetthai/ui";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { join } from "node:path";
import { nitro } from "nitro/vite";
import { defineConfig, type Plugin } from "vite";
import { VitePWA, type VitePWAOptions, type VitePluginPWAAPI } from "vite-plugin-pwa";
import { APP_TAGLINE } from "./src/app-tagline.ts";
import { loadBuildContent } from "./src/build-content.ts";
import { BUILD_MODE } from "./src/build-mode.ts";
import { startFiles } from "./src/code-files.ts";
import { writePlatesInPage } from "./src/features/food/plates-in-page.ts";
import { where } from "./src/features/three-places/where.ts";
import { preloadLanding } from "./src/preload-landing.ts";
import { preloadToday } from "./src/preload-today.ts";
import { keepAddresses } from "./src/keep-addresses.ts";
import { noServerFunctions } from "./src/no-server-functions.ts";
import { writePrecacheBundles } from "./src/service-worker/write-bundles.ts";
import { sharedLinks, sharePicture, writeSharedLinks } from "./src/shared-links.ts";
import { shortenPages } from "./src/shorter-pages.ts";
import { tokensInStylesheet } from "./src/tokens-in-stylesheet.ts";

const catalog = await loadBuildContent(BUILD_MODE);
const { phrases, topics, wordSets } = catalog;
const buildUps = topics.flatMap(({ scenes }) => scenes.flatMap((scene) => scene.buildUps));
const dishes = await catalog.listDishes();

/** The page that stands in for every page that the phone does not store. */
const appShell = "phrases/app-shell";

/**
 * Routes prerendered to static HTML, which the service worker precaches except for `pagesLeftOut`:
 * the root tabs, the Settings screens, one page per Topic, one Phrase Card per phrase, one page per
 * Build-up, the list of Word Sets and one page per set, the Sound
 * Spelling intro, the choice of the polite word, and the First Conversation when they are complete, Saved, and one dish page per dish this
 * build loads, the price drill, the phrases from earlier days, the three places with the daily talk, the first
 * visit and one page per Phrase Place, and the legal pages.
 */
export const prerenderedRoutes: readonly string[] = [
  "/",
  "/phrases",
  `/${appShell}`,
  ...topics.map(({ id }) => `/topics/${id}`),
  ...phrases.map(({ id }) => `/phrases/${id}`),
  ...buildUps.map(({ id }) => `/phrases/build/${id}`),
  ...(wordSets.length === 0 ? [] : ["/phrases/words"]),
  ...wordSets.map(({ id }) => `/phrases/words/${id}`),
  ...(catalog.hasSoundIntro ? ["/sounds"] : []),
  "/polite-word",
  ...(catalog.hasFirstConversation ? ["/hello"] : []),
  ...(catalog.hasStallTalk ? ["/stall"] : []),
  "/saved",
  "/food",
  ...dishes.map(({ slug }) => `/food/${slug}`),
  "/settings",
  "/settings/account",
  "/settings/pass",
  "/settings/polite",
  "/settings/help",
  "/prices",
  "/answers",
  "/earlier",
  where.today,
  where.talk,
  where.start,
  where.days,
  where.day,
  where.month,
  where.held,
  where.people,
  where.phrases,
  ...phrasePlaces
    .filter(({ id }) => id !== "words")
    .map(({ id }) => where.place.replace("$id", id)),
  where.practise,
  where.lines,
  "/privacy",
  "/terms",
  "/refund",
];

/**
 * The pages of Pass phrases and Pass Word Sets, which the phone does not store: they are most of a large library, and their
 * card data, which it does store, is far smaller.
 */
const pagesLeftOut: ReadonlySet<string> = new Set([
  ...phrases.filter(({ access }) => access === "pass").map(({ id }) => `phrases/${id}`),
  ...buildUps.filter(({ access }) => access === "pass").map(({ id }) => `phrases/build/${id}`),
  ...wordSets.filter(({ access }) => access === "pass").map(({ id }) => `phrases/words/${id}`),
]);

/** The addresses that open a phrase or a Build-up with its first reply large. They have no page of their own. */
const replyAddresses = [
  ...phrases.filter(({ replies }) => replies > 0).map(({ id }) => `/phrases/${id}/replies`),
  ...buildUps
    .filter(({ phrase }) => phrase.replies > 0)
    .map(({ id }) => `/phrases/build/${id}/replies`),
];

/**
 * The addresses `appShell` may stand in for: the phrase pages of this version. An installed app that is
 * older than a phrase does not know it, so that address goes to the server.
 */
const phrasePages = new RegExp(
  `^(?:${[...prerenderedRoutes, ...replyAddresses].filter((route) => /^\/phrases\/./.test(route)).join("|")})/?(?:\\?|$)`,
);

/**
 * The pages behind Phrases under `/new`, which have no HTML of their own until they take the place of those of today. So
 * the phone stores none for them, and `appShell` stands in for each that this version knows.
 */
const pagesBehindPhrases = new RegExp(
  `^(?:${where.dishes}|${[
    [
      where.phrase,
      phrases.flatMap(({ id, replies }) => (replies > 0 ? [id, `${id}/replies`] : [id])),
    ] as const,
    [where.dish, dishes.map(({ slug }) => slug)] as const,
    [where.topic, topics.map(({ id }) => id)] as const,
  ]
    .map(([route, ids]) => `${route.replace(/\$\w+$/, "")}(?:${ids.join("|")})`)
    .join("|")})/?(?:\\?|$)`,
);

/**
 * Gives the app the mode whose content was checked above. Vite also reads env files, which this config
 * does not, so without this the bundle could run in another mode.
 */
const buildModeDefine = {
  "import.meta.env.VITE_CONTENT_BUILD_MODE": JSON.stringify(BUILD_MODE),
};

/**
 * TanStack Start options: prerenders exactly the declared routes, without crawling links.
 */
export const tanstackStartOptions = {
  prerender: {
    enabled: true,
    crawlLinks: false,
    /** The build finds every address without a parameter, also those that lead elsewhere without their words. */
    filter: ({ path }) =>
      (path !== "/sounds" || catalog.hasSoundIntro) &&
      (path !== "/hello" || catalog.hasFirstConversation) &&
      (path !== "/stall" || catalog.hasStallTalk) &&
      !pagesBehindPhrases.test(path) &&
      (!/^\/phrases\/words\/?$/.test(path) || wordSets.length > 0),
  },
  pages: prerenderedRoutes.map((path) => ({ path })),
} satisfies Parameters<typeof tanstackStart>[0];

/**
 * Options for `vite-plugin-pwa`: the web app manifest and the Workbox `generateSW` precache,
 * globbed from Nitro's public output folder once Nitro has prerendered the HTML.
 */
export const pwaOptions = {
  strategies: "generateSW",
  registerType: "autoUpdate",
  injectRegister: false,
  includeManifestIcons: false,
  manifest: {
    name: "StreetThai",
    short_name: "StreetThai",
    description: APP_TAGLINE,
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: designTokens.light.color.background,
    background_color: designTokens.light.color.background,
    icons: [
      { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/maskable-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  },
  workbox: {
    globPatterns: ["**/*.{js,css,html,png,svg,woff2,mp3}"],
    globIgnores: [sharePicture.file],
    navigateFallback: appShell,
    navigateFallbackAllowlist: [phrasePages, pagesBehindPhrases],
    ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^list$/, /^set$/, /^from$/, /^show$/],
    clientsClaim: true,
    skipWaiting: true,
    // PLATFORM: workbox-build@7.4.1 precaches a/b/index.html as `a/b/index.html` and only resolves
    // it for `a/b/`, so an offline `/a/b` navigation misses; key each index.html by its route.
    manifestTransforms: [
      async (entries) => ({
        manifest: entries
          .map((entry) => ({ ...entry, url: routeOf(entry.url) }))
          .filter(({ url }) => !pagesLeftOut.has(url)),
        warnings: [],
      }),
    ],
  },
  integration: {
    beforeBuildServiceWorker(resolved) {
      if (nitroPublicDir === undefined) throw new ServiceWorkerBuildError("NITRO_OUTPUT_UNKNOWN");
      resolved.workbox.globDirectory = nitroPublicDir;
      resolved.workbox.swDest = join(nitroPublicDir, resolved.filename);
    },
  },
} satisfies Partial<VitePWAOptions>;

function routeOf(file: string): string {
  return file === "index.html" ? "/" : file.replace(/^(.+)\/index\.html$/, "$1");
}

/**
 * Tells search engines to list no page, file or API answer of a build that is not live, because staging
 * and the PR previews show Thai that no native speaker has checked. A header works where robots.txt does
 * not: an address that robots.txt blocks can still be listed.
 */
export function indexingRules(mode: BuildMode) {
  return mode === "live" ? {} : { "/**": { headers: { "x-robots-tag": "noindex, nofollow" } } };
}

/** The three places are in no list of a search engine, also of a live build, until they take over the addresses of today. */
export const placesRule = {
  [`${where.today}/**`]: { headers: { "x-robots-tag": "noindex, nofollow" } },
};

/** Files whose address stays the same when they change. The other answers are in `cache-answers.ts`. */
export const picturesWithoutHash: readonly string[] = [
  "/apple-touch-icon.png",
  "/favicon-16x16.png",
  "/favicon-32x32.png",
  "/maskable-512x512.png",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  `/${sharePicture.file}`,
];

const keptForADay = { headers: { "cache-control": "public, max-age=86400" } };

/**
 * Nitro options: the standalone `bun` server preset; every prerendered route is also a Nitro
 * prerender route rule; the service worker is generated after the prerender, before the server
 * bundle, so the server serves `sw.js` as a static file. `cache-answers.ts` makes browsers ask for it each time.
 */
export const nitroOptions = {
  preset: "bun",
  routeRules: {
    ...indexingRules(BUILD_MODE),
    ...placesRule,
    ...Object.fromEntries(prerenderedRoutes.map((path) => [path, { prerender: true }])),
    ...Object.fromEntries(picturesWithoutHash.map((path) => [path, keptForADay])),
  },
  plugins: [join(import.meta.dirname, "src/server/cache-answers.ts")],
  hooks: {
    "vite:compile:before": async (app) => {
      nitroPublicDir = app.options.output.publicDir;
      if (dishes.length > 0) writePlatesInPage(nitroPublicDir);
      writeSharedLinks(nitroPublicDir, sharedLinks(catalog), BUILD_MODE);
      shortenPages(nitroPublicDir);
      preloadLanding(nitroPublicDir);
      preloadToday(nitroPublicDir);
      keepAddresses(nitroPublicDir);
      await pwaApi.generateSW();
      await writePrecacheBundles(nitroPublicDir);
    },
  },
} satisfies Parameters<typeof nitro>[0];

let nitroPublicDir: string | undefined;

const serviceWorkerBuildErrors = {
  NITRO_OUTPUT_UNKNOWN: "The service worker build ran before Nitro set its public output folder",
  PWA_API_MISSING: "vite-plugin-pwa exposes no API on its plugin named vite-plugin-pwa",
} as const;

class ServiceWorkerBuildError extends Error {
  constructor(reason: keyof typeof serviceWorkerBuildErrors) {
    super(serviceWorkerBuildErrors[reason]);
    this.name = "ServiceWorkerBuildError";
  }
}

const pwaPlugins = VitePWA(pwaOptions).map(withoutCloseBundleServiceWorker);

const pwaApi = findPwaApi(pwaPlugins);

/**
 * A page names dozens of files, so a piece of code that screens share has no other name than
 * its hash. A screen, a file of content, the code of the database, the landing page, the parts for the old phrases and what
 * *Today* asks for early keep their names, because a page asks for few of them. Every page starts with the names of all files, and a hash does not
 * compress, so it has 7 characters in place of 8.
 */
function shortName({ facadeModuleId }: ChunkPlace): string {
  return /\/src\/(?:content|routes)\/|\/packages\/db\/|\/storage-dexie\/|\/old-lines\/(?:day-on-home|old-phrase-stage)\.|\/landing\/landing-here\.|\/today\/today-open\.|\/talk-page\/daily-talk\.|\/content\/lib\/talk-lines\./.test(
    facadeModuleId ?? "",
  )
    ? "assets/[name]-[hash:7].js"
    : "assets/[hash:7].js";
}

interface ChunkPlace {
  readonly facadeModuleId?: string | null;
}

export default defineConfig({
  define: buildModeDefine,
  environments: {
    client: {
      build: {
        rolldownOptions: {
          output: { chunkFileNames: shortName, codeSplitting: { groups: startFiles() } },
        },
      },
    },
  },
  resolve: { tsconfigPaths: true },
  plugins: [
    tokensInStylesheet(),
    tailwindcss(),
    noServerFunctions(),
    tanstackStart(tanstackStartOptions),
    nitro(nitroOptions),
    viteReact(),
    ...pwaPlugins,
    ownAddress(),
  ],
});

/**
 * Gives each build a server of its own to write the pages from: a build whose port is taken fails at once.
 * A dev server whose port is taken goes on to the next one. `--host` still opens it to a phone.
 */
function ownAddress(): Plugin {
  const host = "127.0.0.1";
  return {
    name: "own-address",
    enforce: "post",
    // PLATFORM: nitro@3.0.261103-rc turns port 0, any free one, into 3000, and Bun gives a second
    // server on `localhost` the same port at 127.0.0.1. Two worktrees then read each other's pages.
    config: ({ server }, { isPreview }) =>
      isPreview === true
        ? { preview: { host, port: 0 } }
        : { server: { host: server?.host ?? host } },
  };
}

function withoutCloseBundleServiceWorker(plugin: Plugin): Plugin {
  // PLATFORM: vite-plugin-pwa@2.0.0 builds the worker in `vite-plugin-pwa:build` closeBundle,
  // before Nitro prerenders; the Nitro `vite:compile:before` hook builds it instead.
  if (plugin.name !== "vite-plugin-pwa:build") return plugin;
  const { closeBundle: _closeBundle, ...rest } = plugin;
  return rest;
}

function findPwaApi(plugins: Plugin[]): VitePluginPWAAPI {
  // PLATFORM: vite-plugin-pwa@2.0.0 exposes its API on the plugin named `vite-plugin-pwa`.
  const api: VitePluginPWAAPI | undefined = plugins.find(
    (plugin) => plugin.name === "vite-plugin-pwa",
  )?.api;
  if (api === undefined) throw new ServiceWorkerBuildError("PWA_API_MISSING");
  return api;
}

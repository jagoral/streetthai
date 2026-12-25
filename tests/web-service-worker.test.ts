import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createContentCatalog } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { fileURLToPath } from "node:url";
import { brotliDecompressSync } from "node:zlib";
import { test } from "vitest";
import { startWorker } from "./fake-worker.ts";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(repoRoot, "apps/web/.output/public");

test("the built service worker precaches the root tabs, the client chunks and the icons", () => {
  const precached = precacheUrls();

  for (const url of ["/", "settings", "manifest.webmanifest", "apple-touch-icon.png"]) {
    assert.ok(precached.includes(url), `sw.js should precache ${url}`);
  }
  assert.ok(existsSync(join(publicDir, "index.html")), "/ should be prerendered");
  assert.ok(existsSync(join(publicDir, "settings/index.html")), "/settings should be prerendered");
  assert.ok(
    precached.some((url) => /^assets\/.+\.js$/.test(url)),
    "sw.js should precache the client chunks",
  );
  assert.deepEqual(
    precached.filter((url) => url.endsWith(".html")),
    [],
    "precached HTML is keyed by its route",
  );
});

test("the phone stores the card data of every pack, and the pages of free phrases alone", () => {
  const precached = new Set(precacheUrls());
  const { phrases, topics, wordSets } = createContentCatalog("internal", committedLibrary);
  const wrong = phrases.filter(
    ({ id, access }) =>
      precached.has(`phrases/${id}`) !== (access === "free") ||
      !existsSync(join(publicDir, "phrases", id, "index.html")),
  );
  assert.deepEqual(wrong, [], "every phrase has a page on the server");
  const buildUps = topics.flatMap(({ scenes }) => scenes.flatMap((scene) => scene.buildUps));
  const paid = [
    ...phrases.filter(({ access }) => access === "pass").map(({ id }) => `phrases/${id}`),
    ...buildUps.filter(({ access }) => access === "pass").map(({ id }) => `phrases/build/${id}`),
    ...wordSets.filter(({ access }) => access === "pass").map(({ id }) => `phrases/words/${id}`),
  ];
  assert.deepEqual(
    paid.filter((route) => precached.has(route)),
    [],
    "no page of paid content is stored",
  );
  assert.ok(precached.has("phrases/app-shell"), "one page stands in for those left out");

  const packs = globSync("*.json", { cwd: join(repoRoot, "src/content/packs") });
  assert.ok(packs.length > 0);
  for (const pack of packs) {
    const chunk = new RegExp(`^assets/${pack.replace(/\.json$/, "")}-[\\w-]+\\.js$`);
    assert.ok(
      [...precached].some((url) => chunk.test(url)),
      `sw.js should precache the pack ${pack}`,
    );
  }
});

test("every precached address is a file of the build, because one that is missing stops the install", () => {
  const missing = precacheUrls().filter(
    (url) => !existsSync(join(publicDir, /\.\w+$/.test(url) ? url : join(url, "index.html"))),
  );
  assert.deepEqual(missing, []);
});

test("the built service worker precaches the self-hosted Schibsted Grotesk, Noto Sans and Noto Sans Thai Looped fonts", () => {
  const fonts = precacheUrls().filter((url) => url.endsWith(".woff2"));

  for (const family of ["schibsted-grotesk", "noto-sans-latin", "noto-sans-thai-looped-thai"]) {
    assert.ok(
      fonts.some((url) => url.includes(family)),
      `sw.js should precache a ${family} woff2 file`,
    );
  }
  const css = globSync("assets/*.css", { cwd: publicDir })
    .map((file) => readFileSync(join(publicDir, file), "utf8"))
    .join("\n");
  assert.match(css, /font-family:\s*"?Noto Sans Thai Looped/, "the global CSS declares the fonts");
  assert.doesNotMatch(css, /fonts\.(googleapis|gstatic)\.com/, "fonts never load from a CDN");
});

test("the built service worker precaches the click sounds, and no Audio Clip", () => {
  const recordings = precacheUrls()
    .filter((url) => url.endsWith(".mp3"))
    .map((url) => url.replace(/^assets\/(low-thumps|uhk-soft)-.+$/, "$1"));
  assert.deepEqual(recordings.toSorted(), ["low-thumps", "uhk-soft"]);
});

test("the built service worker precaches no /api URL", () => {
  assert.deepEqual(
    precacheUrls().filter((url) => /^\/?api(\/|$)/.test(url)),
    [],
    "API responses are never precached",
  );
});

test("a phone stores the whole app with a few requests, however many files the app has", async () => {
  const worker = startWorker(publicDir);
  await worker.install();
  assert.equal(worker.stored.size, precacheUrls().length);
  assert.ok(
    worker.asked.length <= 15,
    `the install needs ${worker.asked.length} requests, and a browser may send only 3 at a time`,
  );
});

test("every bundle has a Brotli file of the same content, and the pages take a tenth of their size", () => {
  const bundles = globSync("assets/precache-*.json", { cwd: publicDir });
  assert.ok(bundles.length > 0);
  let pages = 0;
  let compressed = 0;
  for (const bundle of bundles) {
    const file = readFileSync(join(publicDir, bundle));
    const brotli = readFileSync(join(publicDir, `${bundle}.br`));
    assert.ok(brotliDecompressSync(brotli).equals(file), `${bundle}.br differs from its bundle`);
    if (!file.includes('"type":"text/html')) continue;
    pages += file.length;
    compressed += brotli.length;
  }
  assert.ok(compressed * 10 <= pages, `${compressed} bytes of ${pages}`);
});

test("the built service worker answers every address it stores without a signal, with the file of the build", async () => {
  const worker = startWorker(publicDir);
  await worker.install();
  worker.answerWith(() => Response.error());
  worker.asked.length = 0;
  const wrong = await Promise.all(
    precacheUrls().map(async (url) => {
      const response = await worker.open(`/${url.replace(/^\//, "")}`);
      const body = response && Buffer.from(await response.arrayBuffer());
      const file = readFileSync(join(publicDir, /\.\w+$/.test(url) ? url : `${url}/index.html`));
      return body?.equals(file) && response?.headers.get("content-type") ? [] : [url];
    }),
  );
  assert.deepEqual(wrong.flat(), []);
  assert.deepEqual(worker.asked, [], "nothing goes to the network");
});

test("an install that loses the signal fails, and the next one asks only for what is missing", async () => {
  const first = startWorker(publicDir);
  const bundles = globSync("assets/precache-*.json", { cwd: publicDir }).map((file) => `/${file}`);
  const [kept, ...lost] = bundles.toSorted();
  assert.ok(kept !== undefined && lost.length > 0);
  first.answerWith((path) =>
    path === kept ? new Response(readFileSync(join(publicDir, path))) : Response.error(),
  );
  await assert.rejects(first.install(), { name: "StoreError" });

  const second = startWorker(publicDir, new Map(await filesOf(kept)));
  await second.install();
  assert.deepEqual(second.asked.toSorted(), lost);
  assert.equal(second.stored.size, precacheUrls().length);
});

/** What a phone has when only this bundle arrived. */
async function filesOf(bundle: string): Promise<[string, Response][]> {
  const files: Record<string, unknown> = JSON.parse(readFileSync(join(publicDir, bundle), "utf8"));
  return Object.keys(files).map((key) => [
    new URL(key, "https://streetthai.test").href,
    new Response(),
  ]);
}

function precacheUrls(): string[] {
  return [...readServiceWorker().matchAll(/url:\s*[`"']([^`"']+)[`"']/g)].map(
    (match) => match[1] ?? "",
  );
}

function readServiceWorker(): string {
  const path = join(publicDir, "sw.js");
  assert.ok(
    existsSync(path),
    "apps/web/.output/public/sw.js is missing; run this test through turbo (bun run check), which builds apps/web first",
  );
  return readFileSync(path, "utf8");
}

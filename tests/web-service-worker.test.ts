import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "vitest";

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = join(repoRoot, "apps/web/.output/public");

test("the built service worker precaches every prerendered route, its client chunks and the icons", () => {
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

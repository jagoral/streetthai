import { createContentCatalog, type PhraseAccess } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, test } from "vitest";

const publicDir = join(import.meta.dirname, "../.output/public");

/**
 * What one install may download, in bytes. Each phrase may add its two pages and its part of a pack, and
 * everything else is fixed, so the ceiling does not move when the library grows. The numbers are 5% over
 * the build of 24 December 2026, with 49 phrases and with all 223 of the library map. The whole map may
 * take 37 MB, or 6.6 MB compressed. A new kind of page gets an allowance of its own, such as one per
 * Topic; `fixed` stays.
 */
const ceiling = {
  raw: { fixed: 6_800_000, free: 205_000, pass: 120_000 },
  compressed: { fixed: 1_600_000, free: 28_000, pass: 21_000 },
} as const;

/** The largest page of a phrase, in bytes. The page of a free phrase also holds its phone layout. */
const largestPage: Readonly<Record<PhraseAccess, number>> = { free: 103_000, pass: 60_500 };

/** The largest page of a Topic, in bytes. That of a free Topic holds the strokes of all its phrases. */
const largestTopicPage: Readonly<Record<PhraseAccess, number>> = { free: 1, pass: 1 };

/** An id in an address, or in the data that the page hands to the app. */
const idInPage = /(?:phrases\/|phrase=|\bid:")([a-z0-9-]+)/g;

const { phrases, topics } = createContentCatalog("internal", committedLibrary);
const pages = phrases.flatMap(({ id, access, replies }) =>
  [`phrases/${id}`, ...(replies > 0 ? [`phrases/${id}/replies`] : [])].map((route) => ({
    id,
    access,
    route,
    html: builtFile(route).toString("utf8"),
  })),
);

test("a phrase page names no phrase outside its own Topic", () => {
  const topicOf = new Map(phrases.map(({ id, topicId }) => [id, topicId]));
  const problems = pages.flatMap(({ id, route, html }) => {
    const named = new Set([...html.matchAll(idInPage)].map(([, name]) => name));
    const extra = phrases.filter(
      (other) => named.has(other.id) && other.topicId !== topicOf.get(id),
    );
    return extra.length === 0 ? [] : [`${route}: ${extra.map((other) => other.id)}`];
  });
  expect(problems).toEqual([]);
});

test("the page of a paid Topic has its text and no Sound Spelling, and no Topic page is too large", () => {
  const problems = topics.flatMap(({ id, access, title }) => {
    const html = builtFile(`topics/${id}`).toString("utf8");
    const size = Buffer.byteLength(html);
    const tells = access === "pass" && /soundSpelling|data-slot="tone-syllable/.test(html);
    return html.includes(title) && !tells && size <= largestTopicPage[access]
      ? []
      : [`${id}: ${size} bytes`];
  });
  expect(problems).toEqual([]);
});

test("no phrase page is larger than its ceiling, however many phrases there are", () => {
  const tooLarge = pages
    .filter(({ access, html }) => Buffer.byteLength(html) > largestPage[access])
    .map(({ route, html }) => `${route}: ${Buffer.byteLength(html)}`);
  expect(tooLarge).toEqual([]);
});

test("the app a Learner installs stays under its ceiling", () => {
  const files = precachedUrls().map(builtFile);
  const free = phrases.filter(({ access }) => access === "free").length;
  const pass = phrases.length - free;
  const allowed = ({ fixed, free: perFree, pass: perPass }: Allowance) =>
    fixed + free * perFree + pass * perPass;
  const size = {
    raw: total(files.map((file) => file.length)),
    compressed: total(files.map((file) => gzipSync(file).length)),
  };
  console.log(
    `Precache of ${phrases.length} phrases: ${files.length} files, ${size.raw} bytes of ${allowed(ceiling.raw)}, compressed ${size.compressed} of ${allowed(ceiling.compressed)}.`,
  );
  expect(size.raw).toBeLessThanOrEqual(allowed(ceiling.raw));
  expect(size.compressed).toBeLessThanOrEqual(allowed(ceiling.compressed));
});

interface Allowance {
  readonly fixed: number;
  readonly free: number;
  readonly pass: number;
}

function precachedUrls(): readonly string[] {
  const serviceWorker = builtFile("sw.js").toString("utf8");
  const urls = [...serviceWorker.matchAll(/url:\s*[`"']([^`"']+)[`"']/g)];
  return urls.flatMap(([, url]) => (url === undefined ? [] : [url]));
}

/** A file of the built app, or the HTML of a route. */
function builtFile(url: string): Buffer {
  const path = [join(publicDir, url), join(publicDir, url, "index.html")].find(
    (candidate) => /\.[a-z0-9]+$/.test(candidate) && existsSync(candidate),
  );
  if (path === undefined) {
    throw new Error(
      `apps/web/.output/public lacks ${url}; run bun run check, which builds it first`,
    );
  }
  return readFileSync(path);
}

function total(sizes: readonly number[]): number {
  return sizes.reduce((sum, size) => sum + size, 0);
}

import { createContentCatalog, type PhraseAccess, type VendorLine } from "@streetthai/content";
import { committedLibrary } from "@streetthai/content/committed";
import { linesInTips } from "@streetthai/content/phrase-pages";
import { placeFinder, phrasePlaces, type PhrasePlaceId } from "@streetthai/content/phrase-places";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { Script } from "node:vm";
import { gzipSync } from "node:zlib";
import { expect, test } from "vitest";
import { legalTitles } from "../src/legal/legal-document.ts";
import { privacyPolicy } from "../src/legal/privacy.ts";
import { refundPolicy } from "../src/legal/refund.ts";
import { termsOfService } from "../src/legal/terms.ts";

const publicDir = join(import.meta.dirname, "../.output/public");
const pictureDir = join(import.meta.dirname, "../src/features/topics/pictures");
const dishPictureDir = join(import.meta.dirname, "../src/features/food/pictures");
const streetPictureDir = join(import.meta.dirname, "../src/features/street-pictures/pictures");

/**
 * What one install may download, in bytes. Each phrase may add its part of a pack and its row in the page
 * of its Topic, and a free one its two pages too, because the phone does not store the pages of a Pass
 * phrase. Each Topic may add its page without the rows, and everything else is fixed, so the ceiling does
 * not move when the library grows. The numbers are up to 7% over the builds of 25 December 2026 with 49,
 * 265 and 624 phrases, which take 7.7, 14.3 and 17.1 MB, or 1.9, 3.1 and 3.5 MB compressed. A new kind of
 * page gets an allowance of its own, as a Build-up has for its two pages and its row in the lists of its
 * Topic; `fixed` stays. The Sound Spelling intro and Listen to answers each have one for their page and
 * their code, and the three places have one for their 17 pages, their code and the English of the replies.
 * A Word Set has one for its page, its pack and its row, and `wordList` is for their list and their code.
 * Each picture of a Topic or a Word Set has one too, because the pictures come one batch at a time, and
 * none may be larger than it. A picture of a dish has one for the average, and `largestDishPicture` is for
 * each. A picture of the street has both too.
 */
const ceiling = {
  raw: {
    fixed: 5_710_000,
    phrase: { free: 122_000, pass: 4_700 },
    topic: { free: 62_000, pass: 57_000 },
    buildUp: { free: 168_000, pass: 6_000 },
    wordSet: { free: 72_000, pass: 17_000 },
    wordList: 52_000,
    soundIntro: 170_000,
    answers: 44_500,
    places: 1_300_000,
    picture: 12_500,
    dishPicture: 21_000,
    streetPicture: 10_200,
  },
  compressed: {
    fixed: 1_500_000,
    phrase: { free: 24_200, pass: 700 },
    topic: { free: 11_000, pass: 9_000 },
    buildUp: { free: 31_000, pass: 900 },
    wordSet: { free: 10_800, pass: 2_500 },
    wordList: 12_000,
    soundIntro: 19_000,
    answers: 13_800,
    places: 212_000,
    picture: 2_600,
    dishPicture: 3_800,
    streetPicture: 2_360,
  },
} as const;

/** The largest picture of a dish, in bytes: it shows each piece of the food, in two drawings. */
const largestDishPicture = { raw: 35_000, compressed: 7_400 } as const;

/** The largest picture of the street, in bytes: the gecko large on his wall. */
const largestStreetPicture = { raw: 47_500, compressed: 7_050 } as const;

/** The largest page of a phrase, in bytes. The page of a free phrase also holds its phone layout. */
const largestPage: Readonly<Record<PhraseAccess, number>> = {
  free: 66_000,
  pass: 34_500,
};

/** With less room than this, in bytes, the next small change can be too much. */
const littleRoom = 500;

/** The largest page of a Topic, in bytes. A free one has room for 40 phrases. */
const largestTopicPage: Readonly<Record<PhraseAccess, number>> = {
  free: 205_000,
  pass: 62_000,
};

/**
 * The most code that a page may ask for before it can be used, compressed, in bytes: 12 kB over the
 * builds of 26 December 2026. On a line of 1.6 Mbit/s each 20 kB take 0.1 s. Code that a page
 * needs only later belongs in a dynamic import, which this does not count.
 */
const mostCodeBeforeUse = {
  "/": 286_000,
  phrases: 290_500,
  "phrases/hello": 353_500,
  "topics/greetings": 292_000,
  food: 250_500,
  prices: 346_000,
  answers: 349_500,
} as const;

/** The most code that somebody new loads on top of that for the landing page, compressed, in bytes. */
const mostLandingCode = 12_500;

/** What a red run says. The list of all phrases is part of this code, so a content PR can be the one. */
const codeCeilingHelp =
  "Raise the number in mostCodeBeforeUse in this PR and give the reason in its text, as for new phrases, or let the page load less code.";

/** The address of a script that a page starts, or asks for ahead of time. */
const scriptInPage = /<(?:script|link)\b[^>]*?\b(?:src|href)="\/(assets\/[^"]+\.js)"/g;

/** An error text that only `zod` brings, and `zod/mini` does not. */
const textOfLargeZod = "Invalid input: expected";

/** An id in an address, or in the data that the page hands to the app. */
const idInPage = /(?:phrases\/|phrase=|\bid:")([a-z0-9-]+)/g;

/** The row of a phrase, which stands once for a phone and once for a desktop. */
const phraseInTopicPage = /<li data-slot="line-row".*?<\/li>/gs;

/** The lines that the page hands to the app. */
const cardsInTopicPage = /brought:(?:\$R\[\d+\]=)?\[.*?(?=<\/script>)/gs;

const { phrases, topics, wordSets, hasSoundIntro, fullerVersion, getPhrase, loadLists } =
  createContentCatalog("internal", committedLibrary);
const { wordSets: wholeSets } = await loadLists();
const placeOf = placeFinder({ phrases, wordSets: wholeSets });
const buildUps = topics.flatMap(({ scenes }) => scenes.flatMap((scene) => scene.buildUps));
const pages = phrases.map(({ id, access }) => {
  const route = `phrases/${id}`;
  return { id, access, route, html: builtFile(route).toString("utf8") };
});

test("a phrase page names no phrase outside its own Topic and its own place, except its simpler and fuller version and its tip", () => {
  const topicOf = new Map(phrases.map(({ id, topicId }) => [id, topicId]));
  const problems = pages.flatMap(({ id, route, html }) => {
    const named = new Set([...html.matchAll(idInPage)].map(([, name]) => name));
    const own = new Set([
      id,
      fullerVersion(id)?.id,
      linesInTips[id],
      ...simpleOf(id),
      ...besideIn(placeOf(id)),
    ]);
    const extra = phrases.filter(
      (other) => named.has(other.id) && other.topicId !== topicOf.get(id) && !own.has(other.id),
    );
    return extra.length === 0 ? [] : [`${route}: ${extra.map((other) => other.id)}`];
  });
  expect(problems).toEqual([]);
});

test("the page of a free simple phrase has the English of its fuller version, and no page has anything of its Thai when it needs the Pass", async () => {
  const pairs = pages.flatMap(({ id, access, route, html }) => {
    const fuller = fullerVersion(id);
    return fuller === undefined ? [] : [{ id, access, route, html, fuller }];
  });
  expect(pairs.filter(({ fuller }) => fuller.access === "pass")).not.toEqual([]);
  const problems = await Promise.all(
    pairs.map(async ({ id, access, route, html, fuller }) => {
      const inTip = linesInTips[id];
      const shown = [id, ...(inTip === undefined ? [] : [inTip])];
      const own = new Set((await Promise.all(shown.map(linesOf))).flat().flatMap(thaiOf));
      const secrets = fuller.access === "pass" ? (await linesOf(fuller.id)).flatMap(thaiOf) : [];
      const told = secrets.filter((secret) => !own.has(secret) && html.includes(secret));
      return [
        ...(access === "pass" || html.includes(asInHtml(fuller.meaning))
          ? []
          : [`${route}: no "${fuller.meaning}"`]),
        ...told.map((secret) => `${route}: tells ${secret}`),
      ];
    }),
  );
  expect(problems.flat()).toEqual([]);
});

test("the page of a paid Topic has its text and no Sound Spelling, and no Topic page is too large", () => {
  const paid = topics.filter(({ access }) => access === "pass").map(({ id }) => `topics/${id}`);
  noteLargest(
    "Largest Topic page with the Pass",
    paid.map((route) => ({ route, bytes: builtFile(route).length })),
    largestTopicPage.pass,
  );
  const problems = topics.flatMap(({ id, access, title }) => {
    const html = builtFile(`topics/${id}`).toString("utf8");
    const size = Buffer.byteLength(html);
    const tells = access === "pass" && /soundSpelling|data-slot="tone-syllable|\.mp3/.test(html);
    return [
      ...(html.includes(asInHtml(title)) ? [] : [`${id}: no title "${title}"`]),
      ...(tells ? [`${id}: tells the Sound Spelling or a clip`] : []),
      ...(size <= largestTopicPage[access] ? [] : [`${id}: ${size} bytes`]),
    ];
  });
  expect(problems).toEqual([]);
});

test("the page of a paid Word Set has its English words and no Sound Spelling", () => {
  const problems = wholeSets
    .filter(({ access }) => access === "pass")
    .filter(({ id, words }) => {
      const html = builtFile(`phrases/words/${id}`).toString("utf8").replaceAll("&#x27;", "'");
      const tells = /soundSpelling|data-slot="tone-syllable|\.mp3/.test(html);
      return tells || !words.every(({ meaning }) => html.includes(meaning));
    });
  expect(problems.map(({ id }) => id)).toEqual([]);
});

test("the page of a free Topic stays under its ceiling with 40 phrases", () => {
  const tooSmall = topics
    .filter(({ access }) => access === "free")
    .flatMap(({ id, scenes }) => {
      const html = builtFile(`topics/${id}`).toString("utf8");
      const count = total(scenes.map((scene) => scene.phrases.length));
      const ofPhrases = [...html.matchAll(phraseInTopicPage), ...html.matchAll(cardsInTopicPage)];
      const each = total(ofPhrases.map(([part]) => Buffer.byteLength(part))) / count;
      const withForty = Buffer.byteLength(html) + (40 - count) * each;
      expect(ofPhrases).toHaveLength(2 * count + 1);
      console.log(
        `The page of ${id} takes ${Math.round(each)} bytes a phrase, ${Math.round(withForty)} with 40 phrases.`,
      );
      return withForty <= largestTopicPage.free ? [] : [`${id}: ${Math.round(withForty)} bytes`];
    });
  expect(tooSmall).toEqual([]);
});

test("no phrase page is larger than its ceiling, however many phrases there are", () => {
  const sizes = pages.map(({ access, route, html }) => ({
    access,
    route,
    bytes: Buffer.byteLength(html),
  }));
  noteLargest(
    "Largest free phrase page",
    sizes.filter(({ access }) => access === "free"),
    largestPage.free,
  );
  const tooLarge = sizes
    .filter(({ access, bytes }) => bytes > largestPage[access])
    .map(({ route, bytes }) => `${route}: ${bytes}`);
  expect(tooLarge).toEqual([]);
});

test("the data of the router in every phrase page and every stored page runs, and names no code file again", () => {
  const stored = precachedUrls().filter((url) => !/\.\w+$/.test(url));
  const names = [...new Set([...stored, ...pages.map(({ route }) => route)])];
  expect(names.length).toBeGreaterThan(phrases.length + topics.length);
  const problems = names.flatMap((name) => {
    const html = builtFile(name).toString("utf8");
    const parts = [...html.matchAll(/<script data-tsr-stream-part="">(.*?)<\/script>/gs)];
    const data = parts.map(([, part]) => part).join(";");
    return [
      ...(data.includes("preloads:[]") ? [] : [`${name}: no empty list of code files`]),
      ...(/preloads:[^,}]*\/assets\//.test(data) ? [`${name}: names its code files twice`] : []),
      ...(isCode(data) ? [] : [`${name}: the data does not run`]),
    ];
  });
  expect(problems).toEqual([]);
});

test("no page asks for more code than its ceiling before it can be used", () => {
  const tooLarge = Object.entries(mostCodeBeforeUse).flatMap(([route, most]) => {
    const html = builtFile(route).toString("utf8");
    const scripts = new Set([...html.matchAll(scriptInPage)].flatMap(([, url]) => url ?? []));
    const bytes = total([...scripts].map((url) => compressedSize(url)));
    expect(scripts.size).toBeGreaterThan(1);
    noteLargest(`Code before ${route} can be used`, [{ route, bytes }], most);
    return bytes <= most ? [] : [`${route}: ${bytes} bytes of ${most}. ${codeCeilingHelp}`];
  });
  expect(tooLarge).toEqual([]);
});

test("only the landing page asks for its own code, which stays under its ceiling", () => {
  const html = builtFile("/").toString("utf8");
  const named = [...html.matchAll(scriptInPage)].flatMap(([, url]) => url ?? []);
  const [, list = ""] = html.match(/<script>if\("landing" in [^[]*\[([^\]]*)\]/) ?? [];
  const asked = [...list.matchAll(/"([^"]+)"/g)].map(([, file]) => `assets/${file}`);
  expect(asked[0]).toMatch(/^assets\/landing-here-/);
  expect(named.filter((url) => asked.includes(url))).toEqual([]);
  const bytes = total(asked.map((url) => compressedSize(url)));
  noteLargest("Code that only the landing page needs", [{ route: "/", bytes }], mostLandingCode);
  expect(bytes).toBeLessThanOrEqual(mostLandingCode);
});

test("The first page loads the small edition of Zod, because the other one is 17 kB larger", () => {
  const html = builtFile("/").toString("utf8");
  const scripts = new Set([...html.matchAll(scriptInPage)].flatMap(([, url]) => url ?? []));
  const large = [...scripts].filter((url) => builtFile(url).includes(textOfLargeZod));
  expect(large).toEqual([]);
});

test("The first page has the titles of the legal pages, and not their texts, before it can be used", () => {
  const html = builtFile("/").toString("utf8");
  const scripts = new Set([...html.matchAll(scriptInPage)].flatMap(([, url]) => url ?? []));
  const code = [...scripts].map((url) => builtFile(url).toString("utf8")).join("");
  const texts = [privacyPolicy, termsOfService, refundPolicy].map(({ sections }) => sections[0]);
  expect(code).toContain(legalTitles.privacy);
  expect(texts.filter((text) => text === undefined || code.includes(text.title))).toEqual([]);
});

test("each plate of the first kind of dish has its drawing in the page of Food", () => {
  const html = builtFile("food").toString("utf8");
  const [section = ""] = html.match(/<section data-kind=".*?<\/section>/s) ?? [];
  const plates = [...section.matchAll(/data-plate="([^"]+)".*?<use href="#([^"]+)"/gs)];
  expect(plates).toHaveLength(section.match(/data-slot="dish-picture"/g)?.length ?? 0);
  expect(plates.length).toBeGreaterThan(1);
  for (const [, slug = "", id = ""] of plates) {
    const file = readFileSync(join(dishPictureDir, `${slug}.svg`), "utf8");
    expect(drawingOf(file, "large")).toBeDefined();
    expect(drawingOf(html, id)).toBe(drawingOf(file, "large"));
  }
});

test("the design tokens stand once, in the stylesheet, and in no page", () => {
  const declaration = "--st-color-background:";
  const files = readdirSync(publicDir, { recursive: true, encoding: "utf8" });
  const having = (extension: string) =>
    files.filter(
      (file) =>
        file.endsWith(extension) &&
        readFileSync(join(publicDir, file), "utf8").includes(declaration),
    );
  expect(having(".css")).toHaveLength(1);
  expect(having(".html")).toEqual([]);
});

test("every picture is stored on the phone, and none is larger than its ceiling", () => {
  const { topicPictures, dishPictures, streetPictures } = precachedPictures();
  expect(topicPictures).toHaveLength(readdirSync(pictureDir).filter(isPicture).length);
  expect(dishPictures).toHaveLength(readdirSync(dishPictureDir).filter(isPicture).length);
  const topicCeiling = { raw: ceiling.raw.picture, compressed: ceiling.compressed.picture };
  expect(topicPictures.filter(largerThan(topicCeiling))).toEqual([]);
  expect(dishPictures.filter(largerThan(largestDishPicture))).toEqual([]);
  expect(streetPictures.filter(largerThan(largestStreetPicture))).toEqual([]);
});

test("the pictures of the street are stored all together, or not at all while no screen shows one", () => {
  const names = readdirSync(streetPictureDir).filter(isPicture);
  const distinctDrawings = new Set(
    names.map((name) => readFileSync(join(streetPictureDir, name), "utf8")),
  );
  // SHORTCUT: no screen shows a picture of the street yet; the first one that does takes the 0 out.
  expect([0, distinctDrawings.size]).toContain(precachedPictures().streetPictures.length);
});

test("the app a Learner installs stays under its ceiling", () => {
  const urls = precachedUrls();
  const files = urls.map(builtFile);
  const { topicPictures, dishPictures, streetPictures } = precachedPictures();
  const allowed = ({
    fixed,
    phrase,
    topic,
    buildUp,
    wordSet,
    wordList,
    soundIntro,
    answers,
    places,
    picture,
    dishPicture,
    streetPicture,
  }: Allowance) =>
    fixed +
    (hasSoundIntro ? soundIntro : 0) +
    answers +
    places +
    topicPictures.length * picture +
    dishPictures.length * dishPicture +
    streetPictures.length * streetPicture +
    total(phrases.map(({ access }) => phrase[access])) +
    total(topics.map(({ access }) => topic[access])) +
    total(buildUps.map(({ access }) => buildUp[access])) +
    (wordSets.length > 0 ? wordList : 0) +
    total(wordSets.map(({ access }) => wordSet[access]));
  const size = {
    raw: total(files.map((file) => file.length)),
    compressed: total(urls.map(compressedSize)),
  };
  console.log(
    `Precache of ${phrases.length} phrases: ${files.length} files, ${size.raw} bytes of ${allowed(ceiling.raw)}, compressed ${size.compressed} of ${allowed(ceiling.compressed)}.`,
  );
  expect(size.raw).toBeLessThanOrEqual(allowed(ceiling.raw));
  expect(size.compressed).toBeLessThanOrEqual(allowed(ceiling.compressed));
});

test("no page has a script in its head, where it would hold back the code files until the styles are there", () => {
  const names = precachedUrls().filter((url) => !/\.\w+$/.test(url));
  expect(names.length).toBeGreaterThan(topics.length);
  const heads = names.map((name) => {
    const [head = ""] = builtFile(name).toString("utf8").split("<body");
    return { name, scripts: head.match(/<script/g)?.length ?? 0 };
  });
  expect(heads.filter(({ scripts }) => scripts > 0)).toEqual([]);
});

test("The first page loads no window for signing in, and none of the code of dialogs, before it can be used", () => {
  const html = builtFile("/").toString("utf8");
  const scripts = new Set([...html.matchAll(scriptInPage)].flatMap(([, url]) => url ?? []));
  const code = [...scripts].map((url) => builtFile(url).toString("utf8")).join("");
  expect(["Check your inbox", "data-base-ui-inert"].filter((text) => code.includes(text))).toEqual(
    [],
  );
});

function isCode(text: string): boolean {
  try {
    return new Script(text) instanceof Script;
  } catch {
    return false;
  }
}

/** The drawing with this id in a picture file or a page. */
function drawingOf(text: string, id: string): string | undefined {
  return text.match(new RegExp(`<symbol id="${id}"([^>]*>.*?)</symbol>`, "s"))?.[1];
}

interface PageSize {
  readonly route: string;
  readonly bytes: number;
}

/**
 * Shows the room under the ceiling as a note on the CI run, which `gh run view` prints too. Two PRs that
 * both fit alone can be too large together, so compare it with the note of the last run on main. With little
 * room it is a warning.
 */
function noteLargest(title: string, sizes: readonly PageSize[], limit: number): void {
  const [largest] = sizes.toSorted((one, other) => other.bytes - one.bytes);
  if (largest === undefined) return;
  const { route, bytes } = largest;
  const room = limit - bytes;
  const [level, advice] =
    room < littleRoom
      ? ["warning", " Merge the PRs that touch it one after the other, each on the newest main."]
      : ["notice", ""];
  console.log(
    `::${level} title=${title}::${route} has ${bytes} bytes of ${limit}, room for ${room} more.${advice}`,
  );
}

/** The phrases that this one is the fuller version of. */
function simpleOf(id: string): readonly string[] {
  return phrases.filter((other) => fullerVersion(other.id)?.id === id).map((other) => other.id);
}

/** The lines that stand beside a phrase of this place: those of its list, and all that have their home there. */
function besideIn(place: PhrasePlaceId | undefined): readonly string[] {
  const listed = phrasePlaces.find(({ id }) => id === place)?.groups ?? [];
  const atHome = phrases.filter(({ id }) => placeOf(id) === place);
  return [...listed.flatMap((group) => group.phrases), ...atHome.map(({ id }) => id)];
}

/** Every line of a phrase, with those of its replies. */
async function linesOf(id: string): Promise<readonly VendorLine[]> {
  const card = await getPhrase(id);
  if (card === undefined) throw new Error(`the library has no ${id}`);
  return [card, ...card.replyVariants].flatMap(({ lines }) => Object.values(lines));
}

/** What a page would have of a line: its Thai, its clip and its Sound Spelling, as data and as text. */
function thaiOf({ thai, clip, syllables }: VendorLine): readonly string[] {
  return [
    thai,
    ...(clip === undefined ? [] : [clip.url]),
    ...syllables.flatMap(({ soundSpelling }) => [
      `soundSpelling:"${soundSpelling}"`,
      `>${soundSpelling}<`,
    ]),
  ];
}

interface Allowance {
  readonly fixed: number;
  readonly phrase: Readonly<Record<PhraseAccess, number>>;
  readonly topic: Readonly<Record<PhraseAccess, number>>;
  readonly buildUp: Readonly<Record<PhraseAccess, number>>;
  readonly wordSet: Readonly<Record<PhraseAccess, number>>;
  readonly wordList: number;
  readonly soundIntro: number;
  readonly answers: number;
  readonly places: number;
  readonly picture: number;
  readonly dishPicture: number;
  readonly streetPicture: number;
}

interface FileSize {
  readonly raw: number;
  readonly compressed: number;
}

function largerThan(largest: FileSize): (url: string) => boolean {
  return (url) => {
    const file = builtFile(url);
    return file.length > largest.raw || compressedSize(url) > largest.compressed;
  };
}

function isPicture(url: string): boolean {
  return url.endsWith(".svg");
}

/** The built name of a picture is its own name and a hash of eight characters. */
function precachedPictures() {
  const isIn = (directory: string) => {
    const names = new Set(readdirSync(directory).filter(isPicture));
    return (url: string) => names.has(basename(url).replace(/-.{8}\.svg$/, ".svg"));
  };
  const [isDish, isStreet] = [isIn(dishPictureDir), isIn(streetPictureDir)];
  const pictures = precachedUrls().filter(isPicture);
  return {
    topicPictures: pictures.filter((url) => !isDish(url) && !isStreet(url)),
    dishPictures: pictures.filter(isDish),
    streetPictures: pictures.filter(isStreet),
  };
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

const compressedSizes = new Map<string, number>();

/** The size of a built file as it is sent. Several tests ask for the same files. */
function compressedSize(url: string): number {
  const size = compressedSizes.get(url) ?? gzipSync(builtFile(url)).length;
  compressedSizes.set(url, size);
  return size;
}

function total(sizes: readonly number[]): number {
  return sizes.reduce((sum, size) => sum + size, 0);
}

/** React writes these characters of a text as character references. */
function asInHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("'", "&#x27;");
}

import { parseStudioPack, type StudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import {
  aiApprovals,
  ApprovedLibrary,
  createR2Uploader,
  PublishError,
  publishPack,
  recordSpotCheck,
  type ManifestItem,
} from "../index.ts";
import { generatedDish, generatedPack, textPack } from "./builders.ts";
import { approvedOf, libraryOf, listed, read, reviewed, settled } from "./library-builders.ts";

const baseUrl = "https://audio.streetthai.test";

const approved = approvedOf(parseStudioPack(textPack()));

function publishing(files: Readonly<Record<string, string>> = {}, library = approved) {
  const uploads = new Map<string, Uint8Array>();
  return {
    uploads,
    publish: (draft: StudioPack) =>
      publishPack(
        { library, draft, publicBaseUrl: baseUrl },
        {
          readClip: async (path) => new TextEncoder().encode(files[path] ?? path),
          upload: async (key, mp3) => {
            uploads.set(key, mp3);
          },
        },
      ),
  };
}

test("uploads every clip once and points each line at its public URL", async () => {
  const { publish, uploads } = publishing();
  const pack = parseStudioPack(generatedPack());
  const published = await publish(pack);

  const urls = clipUrls(published);
  expect(urls).toHaveLength(12);
  expect(new Set(urls)).toEqual(new Set([...uploads.keys()].map((key) => `${baseUrl}/${key}`)));
  expect(urls[0]).toMatch(
    /^https:\/\/audio\.streetthai\.test\/preview\/draft\/stop-here-male-[0-9a-f]{12}\.mp3$/,
  );
  expect(parseStudioPack(published)).toEqual(published);
  expect({ ...published, phrases: [], prices: [], dishes: [], words: [] }).toEqual({
    ...pack,
    phrases: [],
    prices: [],
    dishes: [],
    words: [],
  });
});

test("gives a re-rendered clip a new address and leaves the others where they are", async () => {
  const pack = parseStudioPack(generatedPack());
  const before = clipUrls(await publishing().publish(pack));
  const after = clipUrls(
    await publishing({ "clips/stop-here-male.mp3": "a new take" }).publish(pack),
  );
  expect(after[0]).not.toBe(before[0]);
  expect(after.slice(1)).toEqual(before.slice(1));
});

test("leaves clips that are already public alone, so a pack can mix old and new items", async () => {
  const published = await publishing().publish(parseStudioPack(generatedPack()));
  const again = publishing();
  expect(await again.publish(published)).toEqual(published);
  expect(again.uploads.size).toBe(0);
});

test("refuses a pack that did not pass its checks, before uploading anything", async () => {
  const { publish, uploads } = publishing();
  const failed = parseStudioPack(generatedPack({ automatedChecksPassed: false }));
  await expect(publish(failed)).rejects.toBeInstanceOf(PublishError);
  expect(uploads.size).toBe(0);
});

test("refuses a pack with a line that has no clip", async () => {
  const { publish, uploads } = publishing();
  const pack = parseStudioPack(generatedPack());
  const [price] = pack.prices;
  if (price?.lines.male === undefined) throw new TypeError("the fixture has no male price");
  const { clip: _clip, ...silent } = price.lines.male;
  const prices = [{ ...price, lines: { ...price.lines, male: silent } }];
  await expect(publish({ ...pack, prices })).rejects.toBeInstanceOf(PublishError);
  expect(uploads.size).toBe(0);
});

test("refuses a draft with a text nobody approved, and names it", async () => {
  const { publish, uploads } = publishing();
  const pack = parseStudioPack(generatedPack());
  const [dish] = pack.dishes;
  if (dish === undefined) throw new TypeError("the fixture has no dish");
  const male = { ...dish.sentences.male, thai: "นะครับ" };
  const dishes = [{ ...dish, sentences: { ...dish.sentences, male } }];
  await expect(publish({ ...pack, dishes })).rejects.toThrow(/joke has a text nobody approved/);
  expect(uploads.size).toBe(0);
});

test("refuses a draft that would take an item from Learners", async () => {
  const { publish, uploads } = publishing();
  const draft = parseStudioPack(generatedPack());
  await expect(publish({ ...draft, words: [] })).rejects.toThrow(/politely is missing/);
  expect(uploads.size).toBe(0);
});

test("a draft recorded before a label changed gets the label the library has now", async () => {
  const draft = parseStudioPack(generatedPack());
  if (draft.topic === undefined) throw new TypeError("the fixture has no Topic");
  const old = { ...draft, isWhole: false, topic: { ...draft.topic, access: "pass" as const } };
  const published = await publishing().publish(old);
  expect(published.topic?.access).toBe("free");
  expect(published.isWhole).toBe(true);
});

test("refuses to publish a pack without a phrase that moved to another Topic", async () => {
  const start = libraryOf(parseStudioPack(textPack()));
  const [topic] = start.manifest.topics;
  if (topic === undefined) throw new TypeError("the fixture has no Topic");
  const topics = [
    { ...topic, items: topic.items.filter((item) => !isDish(item)) },
    { ...topic, id: "food", items: topic.items.filter(isDish) },
  ];
  const library = ApprovedLibrary.open(settled({ ...start, manifest: { topics } }));
  const { publish } = publishing({}, library);
  const draft = parseStudioPack(generatedPack({ dishes: [] }));
  await expect(publish(draft)).rejects.toThrow(/joke is in the published pack/);
});

test("refuses a Topic that is recorded for tests only", async () => {
  const library = libraryOf(parseStudioPack(textPack()));
  const topics = library.manifest.topics.map((topic) => ({ ...topic, isTestOnly: true }));
  const testOnly = ApprovedLibrary.open(settled({ ...library, manifest: { topics } }));
  const { publish, uploads } = publishing({}, testOnly);
  await expect(publish(parseStudioPack(generatedPack()))).rejects.toBeInstanceOf(PublishError);
  expect(uploads.size).toBe(0);
});

test("a spot-check stays while the pack does, and is cleared when a clip changes", async () => {
  const draft = parseStudioPack(generatedPack());
  const heard = await publishing().publish(draft);
  const result = { passed: true, reviewer: "AB", date: "2027-02-01" };
  const ready = settled(libraryOf(parseStudioPack(textPack())));
  const library = ApprovedLibrary.open({
    ...ready,
    spotChecks: { draft: recordSpotCheck(heard, ready, result) },
  });
  const again = await publishing({}, library).publish(draft);
  expect(again.spotCheck).toEqual(result);
  const retaken = { "clips/joke-male.mp3": "a new take" };
  expect((await publishing(retaken, library).publish(draft)).spotCheck).toBeNull();
});

test("a corrected card replaces the one the native speaker refused, in one publish", async () => {
  const start = libraryOf(parseStudioPack(generatedPack()));
  const refused = read(listed(reviewed(start)), { refused: ["joke"] });
  const texts = new Map([["joke", generatedDish()]]);
  const corrected = reviewed({ ...refused, texts });
  const library = ApprovedLibrary.open({
    ...corrected,
    aiApprovals: aiApprovals(corrected, "2027-02-01"),
  });
  const draft = parseStudioPack({
    ...library.packOf("draft"),
    dishes: library.packOf("draft").dishes.map((dish) => ({
      ...dish,
      sentences: Object.fromEntries(
        Object.entries(dish.sentences).map(([voice, line]) => [
          voice,
          { ...line, clip: { url: `clips/joke-${voice}.mp3`, source: "preview" } },
        ]),
      ),
    })),
  });
  const { publish } = publishing({}, library);
  expect((await publish(draft)).dishes.map(({ slug }) => slug)).toEqual(["joke"]);
});

test("puts a clip in the EU bucket as an immutable MP3", async () => {
  const requests: Request[] = [];
  const upload = createR2Uploader({
    accountId: "account",
    bucket: "bucket",
    jurisdiction: "eu",
    apiToken: "token",
    fetch: Object.assign(
      async (input: string | URL | Request, init?: RequestInit) => {
        requests.push(new Request(input, init));
        return Response.json({ success: true });
      },
      { preconnect: () => {} },
    ),
  });
  await upload("preview/draft/a-1.mp3", new Uint8Array([1]));
  const [request] = requests;
  expect(request?.method).toBe("PUT");
  expect(request?.url).toBe(
    "https://api.cloudflare.com/client/v4/accounts/account/r2/buckets/bucket/objects/preview/draft/a-1.mp3",
  );
  expect(Object.fromEntries(request?.headers ?? [])).toMatchObject({
    authorization: "Bearer token",
    "cf-r2-jurisdiction": "eu",
    "content-type": "audio/mpeg",
    "cache-control": "public, max-age=31536000, immutable",
  });
});

test("surfaces a refused upload", async () => {
  const upload = createR2Uploader({
    accountId: "account",
    bucket: "bucket",
    jurisdiction: "eu",
    apiToken: "token",
    fetch: Object.assign(async () => new Response("no", { status: 403 }), {
      preconnect: () => {},
    }),
  });
  await expect(upload("a.mp3", new Uint8Array([1]))).rejects.toBeInstanceOf(PublishError);
});

function isDish({ id }: ManifestItem): boolean {
  return id === "joke";
}

function clipUrls(pack: StudioPack): (string | undefined)[] {
  return [
    ...pack.phrases.flatMap((card) => [
      card.lines.male,
      card.lines.female,
      ...card.replyVariants.flatMap(({ lines }) => [lines.male, lines.female]),
    ]),
    ...pack.prices.flatMap(({ lines }) => [lines.male, lines.female]),
    ...pack.dishes.flatMap(({ sentences }) => [sentences.male, sentences.female]),
    ...pack.words.flatMap(({ lines }) => [lines.male, lines.female]),
  ].map((line) => line?.clip?.url);
}

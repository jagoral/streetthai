import { parseStudioPack, type StudioPack } from "@streetthai/content";
import { expect, test } from "vitest";
import { createR2Uploader, itemsToKeep, PublishError, publishPack } from "../index.ts";
import { generatedPack } from "./builders.ts";

const baseUrl = "https://audio.streetthai.test";

function publishing(files: Readonly<Record<string, string>> = {}) {
  const uploads = new Map<string, Uint8Array>();
  return {
    uploads,
    publish: (pack: StudioPack) =>
      publishPack(pack, baseUrl, {
        readClip: async (path) => new TextEncoder().encode(files[path] ?? path),
        upload: async (key, mp3) => {
          uploads.set(key, mp3);
        },
      }),
  };
}

test("uploads every clip once and points each line at its public URL", async () => {
  const { publish, uploads } = publishing();
  const pack = parseStudioPack(generatedPack());
  const published = await publish(pack);

  const urls = clipUrls(published);
  expect(urls).toHaveLength(10);
  expect(new Set(urls)).toEqual(new Set([...uploads.keys()].map((key) => `${baseUrl}/${key}`)));
  expect(urls[0]).toMatch(
    /^https:\/\/audio\.streetthai\.test\/preview\/draft\/stop-here-male-[0-9a-f]{12}\.mp3$/,
  );
  expect(parseStudioPack(published)).toEqual(published);
  expect({ ...published, phrases: [], prices: [], dishes: [] }).toEqual({
    ...pack,
    phrases: [],
    prices: [],
    dishes: [],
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

test("a draft item replaces the committed one, and every other committed item is kept", () => {
  const committed = parseStudioPack(generatedPack());
  const [price] = committed.prices;
  if (price === undefined) throw new TypeError("the fixture has no price");
  const draft = { ...committed, phrases: [], dishes: [], prices: [{ ...price, amount: 41 }] };
  const kept = itemsToKeep([draft, committed], []);
  expect(kept?.prices).toEqual([{ ...price, amount: 41 }]);
  expect(kept?.phrases).toEqual(committed.phrases);
  expect(itemsToKeep([draft, committed], ["baht-40", "joke"])).toMatchObject({
    prices: [],
    dishes: [],
    phrases: [{ id: "stop-here" }],
  });
  expect(itemsToKeep([], [])).toBeUndefined();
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

function clipUrls(pack: StudioPack): (string | undefined)[] {
  return [
    ...pack.phrases.flatMap((card) => [
      card.lines.male,
      card.lines.female,
      ...card.replyVariants.flatMap(({ lines }) => [lines.male, lines.female]),
    ]),
    ...pack.prices.flatMap(({ lines }) => [lines.male, lines.female]),
    ...pack.dishes.flatMap(({ sentences }) => [sentences.male, sentences.female]),
  ].map((line) => line?.clip?.url);
}

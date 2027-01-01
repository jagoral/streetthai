import type { TalkLine, Voice } from "@streetthai/content";
import type { LocalDay } from "../old-lines/met-days.ts";
import { copyHtml, spokenIn, type CopyParts } from "./copy-html.ts";
import type { DiaryEntry } from "./diary-entry.ts";
import type { LastCopy } from "./diary.parse.ts";

/** Everything that a copy of *My Days* is made of. */
export interface CopySource {
  readonly entries: readonly DiaryEntry[];
  readonly today: LocalDay;
  readonly now: Date;
  /** The voice of the Learner. */
  readonly voice: Voice;
  /** A line in a voice, or `undefined` when it is not there any more. It must not throw for an id that it does not know. */
  readonly lineOf: (id: string, voice: Voice) => TalkLine | undefined;
  /** The text of the file of a picture: `loadDayPicture`. */
  readonly loadPicture: (name: string) => Promise<string | undefined>;
  /** The style sheet with the colours of the pictures: `dayPictureColours`. */
  readonly pictureColours: string;
  /** A clip by its URL. The file says which ones could not be loaded. */
  readonly loadClip: (url: string) => Promise<Blob | undefined>;
  /** 10 MB without it. */
  readonly mostBytes?: number;
}

/** The file, for `new File([html], name, { type: "text/html" })`. `keptCopy` takes it once it was shared. */
export interface DiaryCopy extends LastCopy {
  readonly name: string;
  readonly html: string;
}

/**
 * Makes the one file of "Keep a copy". It reads like *My Days* and needs no app and no network: it forbids itself every
 * request and every script. When it would be too large, the oldest sounds are left out. It can take some seconds, and a
 * browser opens the share sheet only right after a tap. So make the file first, and share it with the next tap.
 */
export async function makeCopy(source: CopySource): Promise<DiaryCopy> {
  const { entries, today, now, mostBytes = tenMegabytes } = source;
  const copy = { day: today, at: now.getTime() };
  const parts: CopyParts = {
    ...source,
    copy,
    pictures: await picturesOf(source),
    sounds: new Map(),
  };
  const lines = entries.flatMap((entry) => spokenIn(entry, parts));
  const room = mostBytes - bytesOf(copyHtml(parts)) - lines.length * mostBytesAroundSound;
  const sounds = await soundsThatFit(
    new Set(lines.map(({ spoken }) => spoken.clip.url)),
    source,
    room,
  );
  return { ...copy, name: `my-days-${today}.html`, html: copyHtml({ ...parts, sounds }) };
}

async function soundsThatFit(
  urls: ReadonlySet<string>,
  { loadClip }: CopySource,
  room: number,
): Promise<CopyParts["sounds"]> {
  const sounds = new Map<string, string | undefined>();
  const waiting = [...urls];
  let left = room;
  while (waiting.length > 0) {
    const loaded = await Promise.all(
      waiting.splice(0, clipsAtOnce).map(async (url) => {
        const clip = await loadClip(url).catch(() => undefined);
        return [url, clip && (await dataUrlOf(clip))] as const;
      }),
    );
    for (const [url, sound] of loaded) {
      left -= sound?.length ?? 0;
      if (left < 0) return sounds;
      sounds.set(url, sound);
    }
  }
  return sounds;
}

async function dataUrlOf(clip: Blob): Promise<string> {
  const bytes = new Uint8Array(await clip.arrayBuffer());
  let text = "";
  for (let start = 0; start < bytes.length; start += bytesAtOnce)
    text += String.fromCharCode(...bytes.subarray(start, start + bytesAtOnce));
  return `data:${clip.type === "" ? "audio/mpeg" : clip.type};base64,${btoa(text)}`;
}

async function picturesOf({
  entries,
  loadPicture,
}: CopySource): Promise<ReadonlyMap<string, string>> {
  const names = new Set(entries.flatMap((entry) => (entry.kind === "real" ? [] : entry.picture)));
  const files = await Promise.all(
    [...names].map(async (name) => [name, await loadPicture(name).catch(() => undefined)] as const),
  );
  return new Map(files.flatMap(([name, file]) => (file === undefined ? [] : [[name, file]])));
}

function bytesOf(text: string): number {
  return new TextEncoder().encode(text).length;
}

const tenMegabytes = 10_000_000;

const mostBytesAroundSound = 200;

const clipsAtOnce = 6;
const bytesAtOnce = 0x80_00;

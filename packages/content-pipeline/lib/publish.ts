import { createHash } from "node:crypto";
import type { StudioPack } from "@streetthai/content";
import { mapPackLines } from "./map-lines.ts";

/** Thrown when a draft cannot be published, or R2 refuses a clip. */
export class PublishError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublishError";
  }
}

/** Stores one clip under `key` in the public audio bucket. */
export type UploadClip = (key: string, mp3: Uint8Array) => Promise<void>;

export interface PublishAdapters {
  /** Reads a clip by the relative path the draft gives it. */
  readonly readClip: (path: string) => Promise<Uint8Array>;
  readonly upload: UploadClip;
}

/**
 * Uploads every clip of an approved draft and returns the pack with public clip URLs. A clip's
 * address holds a hash of its bytes, so a new take never replaces one a shipped build plays.
 */
export async function publishPack(
  pack: StudioPack,
  publicBaseUrl: string,
  adapters: PublishAdapters,
): Promise<StudioPack> {
  if (!pack.automatedChecksPassed) {
    throw new PublishError(`${pack.id} has items that did not pass their checks.`);
  }
  const uploads = new Map<string, Uint8Array>();

  for (const { id, lines } of pack.prices) {
    if (lines.male === undefined || lines.female === undefined) {
      throw new PublishError(`${id} lacks a voice.`);
    }
  }
  const published = await mapPackLines(pack, async (line, { name }) => {
    if (line.clip === undefined) throw new PublishError(`${name} has no clip.`);
    if (line.clip.url.startsWith(`${publicBaseUrl}/`)) return line;
    const mp3 = await adapters.readClip(line.clip.url);
    const hash = createHash("sha256").update(mp3).digest("hex").slice(0, 12);
    const key = `preview/${pack.id}/${name}-${hash}.mp3`;
    uploads.set(key, mp3);
    return { ...line, clip: { ...line.clip, url: `${publicBaseUrl}/${key}` } };
  });
  await Promise.all([...uploads].map(([key, mp3]) => adapters.upload(key, mp3)));
  return published;
}

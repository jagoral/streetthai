import { createHash } from "node:crypto";
import type { Clip, StudioPack, Voice } from "@streetthai/content";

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

  async function address<Line extends VoicedLine>(where: string, line: Line): Promise<Line> {
    if (line.clip === undefined) throw new PublishError(`${where} has no clip.`);
    if (line.clip.url.startsWith(`${publicBaseUrl}/`)) return line;
    const mp3 = await adapters.readClip(line.clip.url);
    const hash = createHash("sha256").update(mp3).digest("hex").slice(0, 12);
    const key = `preview/${pack.id}/${where}-${hash}.mp3`;
    uploads.set(key, mp3);
    return { ...line, clip: { ...line.clip, url: `${publicBaseUrl}/${key}` } };
  }

  async function addressBoth<Line extends VoicedLine>(
    where: string,
    lines: Partial<Record<Voice, Line>>,
  ): Promise<Record<Voice, Line>> {
    if (lines.male === undefined || lines.female === undefined) {
      throw new PublishError(`${where} lacks a voice.`);
    }
    const [male, female] = await Promise.all([
      address(`${where}-male`, lines.male),
      address(`${where}-female`, lines.female),
    ]);
    return { male, female };
  }

  const published: StudioPack = {
    ...pack,
    phrases: await Promise.all(
      pack.phrases.map(async (card) => ({
        ...card,
        lines: await addressBoth(card.id, card.lines),
        replyVariants: await Promise.all(
          card.replyVariants.map(async (reply, index) => ({
            ...reply,
            lines: await addressBoth(`${card.id}-reply-${index + 1}`, reply.lines),
          })),
        ),
      })),
    ),
    prices: await Promise.all(
      pack.prices.map(async (item) => ({ ...item, lines: await addressBoth(item.id, item.lines) })),
    ),
    dishes: await Promise.all(
      pack.dishes.map(async (dish) => ({
        ...dish,
        sentences: await addressBoth(dish.slug, dish.sentences),
      })),
    ),
  };
  await Promise.all([...uploads].map(([key, mp3]) => adapters.upload(key, mp3)));
  return published;
}

interface VoicedLine {
  readonly clip?: Clip | undefined;
}

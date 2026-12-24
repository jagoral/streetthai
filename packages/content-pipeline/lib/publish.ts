import { createHash } from "node:crypto";
import type { StudioPack } from "@streetthai/content";
import { mapPackLines } from "./map-lines.ts";
import type { ApprovedLibrary } from "./recording-gate.ts";

/** Thrown when a draft cannot be published, or R2 refuses a clip. */
export class PublishError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PublishError";
  }
}

/** Stores one clip under `key` in the public audio bucket. */
export type UploadClip = (key: string, mp3: Uint8Array) => Promise<void>;

interface PublishRequest {
  readonly library: ApprovedLibrary;
  /** The recorded pack. */
  readonly draft: StudioPack;
  readonly publicBaseUrl: string;
}

export interface PublishAdapters {
  /** Reads a clip by the relative path the draft gives it. */
  readonly readClip: (path: string) => Promise<Uint8Array>;
  readonly upload: UploadClip;
}

/**
 * Checks that every text of a draft was approved, uploads its clips and returns the pack with public
 * clip URLs. A clip's address holds a hash of its bytes, so a new take never replaces one a shipped
 * build plays. What the Topic says about itself comes from the library, never from the draft, so an old
 * draft cannot bring back an old label. The pack keeps its spot-check while a native speaker has heard every
 * card in it as it is now.
 */
export async function publishPack(
  { library, draft: pack, publicBaseUrl }: PublishRequest,
  adapters: PublishAdapters,
): Promise<StudioPack> {
  if (library.topic(pack.id).isTestOnly) {
    throw new PublishError(`${pack.id} is recorded for tests only.`);
  }
  if (!pack.automatedChecksPassed) {
    throw new PublishError(`${pack.id} has items that did not pass their checks.`);
  }
  const problems = library.draftProblems(pack);
  if (problems.length > 0) {
    throw new PublishError(`The draft is not the approved library: ${problems.join(" ")}`);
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
  return library.packWith(published);
}

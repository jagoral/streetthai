import { join } from "node:path";
import type { StudioPack } from "@streetthai/content";
import { createDraftAligner } from "./draft-aligner.ts";
import { draftDir } from "./draft.ts";
import { createElevenLabsAligner, type ElevenLabsOptions } from "./elevenlabs.ts";
import { limited } from "./limit.ts";
import { clipReader } from "./read-clip.ts";
import { timeClips } from "./timing.ts";

export interface ClipTimerOptions extends ElevenLabsOptions {
  /** The draft folder, which holds the draft clips and every alignment already paid for. */
  readonly folder?: string;
}

/**
 * `timeClips` with ElevenLabs forced alignment. Every command times clips through this, so they all
 * share one folder of paid alignments.
 */
export function createClipTimer({
  apiKey,
  fetch,
  folder = draftDir,
}: ClipTimerOptions): (pack: StudioPack) => Promise<StudioPack> {
  const readClip = limited(6, clipReader(folder, fetch));
  const align = createDraftAligner(
    join(folder, "alignments"),
    limited(6, createElevenLabsAligner({ apiKey, fetch })),
  );
  return (pack) => timeClips(pack, { readClip, align });
}

import type { StudioPack } from "@streetthai/content";
import { cardsOf } from "./library-item.ts";
import { cardLines, mapPackLines } from "./map-lines.ts";
import { RecordingRefusedError, type ApprovedLibrary } from "./recording-gate.ts";
import { reuseClips } from "./reuse-clips.ts";

/** The most clips one run takes again, so that nobody records a whole Topic twice. */
export const mostRetakes = 5;

/**
 * The approved pack of a Topic with every published clip that still fits. The clips named in `retakes`
 * are left out, so that only they are recorded again; Learners keep the published ones until the draft
 * is published. A name without a published clip, a held item, and a Topic with another line that has
 * no clip yet throw `RecordingRefusedError`.
 */
export async function packToRecord(
  library: ApprovedLibrary,
  topicId: string,
  retakes: readonly string[] = [],
): Promise<StudioPack> {
  const pack = await reuseClips(library.packOf(topicId), library.published);
  if (retakes.length === 0) return pack;
  const problems = retakeProblems(pack, library, retakes);
  if (problems.length > 0) throw new RecordingRefusedError(problems);
  return mapPackLines(pack, async (line, { name }) =>
    retakes.includes(name) ? { ...line, clip: undefined } : line,
  );
}

function retakeProblems(
  pack: StudioPack,
  library: ApprovedLibrary,
  retakes: readonly string[],
): readonly string[] {
  if (retakes.length > mostRetakes)
    return [`At most ${mostRetakes} clips are taken again at once.`];
  const lines = cardsOf(pack).flatMap(([id, card]) =>
    cardLines(card).map(({ name, line }) => ({ id, name, hasClip: line.clip !== undefined })),
  );
  return [
    ...retakes
      .filter((name) => !lines.some((line) => line.name === name && line.hasClip))
      .map((name) => `${name} has no published clip in ${pack.id}.`),
    ...lines
      .filter(({ name }) => retakes.includes(name))
      .flatMap(({ id, name }) =>
        library.held
          .filter((item) => item.id === id)
          .map(({ reasons }) => `${name}: ${reasons.join(" ")}`),
      ),
    ...lines
      .filter(({ name, hasClip }) => !hasClip && !retakes.includes(name))
      .map(({ name }) => `${name} has no clip yet. Record the Topic first.`),
  ];
}

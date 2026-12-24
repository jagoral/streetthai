import { type Clip, type StudioPack, type Syllable, type Voice } from "@streetthai/content";
import { mapPackLines } from "./map-lines.ts";

/**
 * Gives a line the published clip in which the same voice says the same Thai, wherever that clip is
 * published. Nothing else counts: an item that keeps its id but not its words gets no old sound. The
 * times stay only while the syllables are the same, so a changed Sound Spelling is timed again.
 */
export async function reuseClips(
  pack: StudioPack,
  published: readonly StudioPack[],
): Promise<StudioPack> {
  const spoken = new Map<string, SpokenClip>();
  for (const earlier of published) {
    await mapPackLines(earlier, async (line, { voice }) => {
      const key = saidBy(voice, line.thai);
      if (line.clip !== undefined && !spoken.has(key)) {
        spoken.set(key, { clip: line.clip, syllables: line.syllables });
      }
      return line;
    });
  }
  return mapPackLines(pack, async (line, { voice }) => {
    const earlier = spoken.get(saidBy(voice, line.thai));
    if (line.clip !== undefined || earlier === undefined) return line;
    const { url, source } = earlier.clip;
    const isSameSound = spelled(line.syllables) === spelled(earlier.syllables);
    return { ...line, clip: isSameSound ? earlier.clip : { url, source } };
  });
}

interface SpokenClip {
  readonly clip: Clip;
  readonly syllables: readonly Syllable[];
}

function saidBy(voice: Voice, thai: string): string {
  return `${voice} ${thai}`;
}

function spelled(syllables: readonly Syllable[]): string {
  return syllables.map(({ soundSpelling }) => soundSpelling).join(" ");
}

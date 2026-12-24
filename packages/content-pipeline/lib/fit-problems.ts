import { SyllableSplitError, thaiSyllables } from "@streetthai/content";
import { lineFaults, stageFaults, stageWindows } from "@streetthai/ui";
import type { VoicedLine } from "./map-lines.ts";

/**
 * What would fail only after audio was bought, or only on screen: Thai that cannot be divided into its
 * syllables, a letter without a width, and a word wider than a phone row.
 */
export function fitProblems(where: string, line: VoicedLine): readonly string[] {
  return [...splitProblems(line), ...lineFaults(line.syllables)].map(
    (problem) => `${where}: ${problem}`,
  );
}

/** `fitProblems`, and whether the line fits the desktop stage, where every line but a price is read. */
export function stageFitProblems(where: string, line: VoicedLine): readonly string[] {
  const tooLong = stageWindows.flatMap((stage) =>
    stageFaults(line.syllables, stage).map((fault) => `${fault} at ${stage.name}`),
  );
  return [
    ...fitProblems(where, line),
    ...(tooLong.length === 0
      ? []
      : [
          `${where}: the line does not fit the stage (${tooLong.join(", ")}). Write a shorter one.`,
        ]),
  ];
}

function splitProblems({ thai, syllables }: VoicedLine): readonly string[] {
  try {
    thaiSyllables(thai, syllables);
    return [];
  } catch (error) {
    if (error instanceof SyllableSplitError) return [error.message];
    throw error;
  }
}

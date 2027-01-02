import type { PhraseSummary, TopicSummary } from "@streetthai/content";

/** The lines of a Topic, each of them once. */
export interface LinesOfTopic {
  /** What stands on top, under "Yours already". */
  readonly yours: readonly string[];
  /** The others, under the names of their Scenes. A Scene without any is left out, unless it has a Build-up. */
  readonly groups: readonly GroupOfTopic[];
}

export interface GroupOfTopic extends Pick<TopicSummary["scenes"][number], "title" | "buildUps"> {
  readonly phrases: readonly PhraseSummary[];
}

/** The name of the part with the lines that the Learner has already. */
export const yoursAlready = "Yours already";

export function linesOfTopic(
  { scenes }: Pick<TopicSummary, "scenes">,
  isYours: (id: string) => boolean,
): LinesOfTopic {
  const groups = scenes.map(({ title, buildUps, phrases }) => ({
    title,
    buildUps,
    phrases: phrases.filter(({ id }) => !isYours(id)),
  }));
  return {
    yours: scenes.flatMap(({ phrases }) => phrases.map(({ id }) => id).filter(isYours)),
    groups: groups.filter(({ buildUps, phrases }) => buildUps.length + phrases.length > 0),
  };
}

/** "21 more lines to hear and to show" */
export function moreLines(count: number): string {
  return `${count} more ${count === 1 ? "line" : "lines"} to hear and to show`;
}

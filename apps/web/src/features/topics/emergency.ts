import type { PhraseSummary, TopicSummary } from "@streetthai/content";

/** The Topic where a Learner looks for help. Its own phrases need the Thailand Pass. */
export const helpTopic = "health";

/** What the part with these phrases is called. */
export const emergencyTitle = "Call for help";

/** Said to a Learner who sees locks around them. */
export const emergencyNote = "These phrases are free.";

/**
 * The free phrases that call for help. They belong to "First days", and stand at the top of the Topic about
 * help too, because in an emergency everybody looks there. A phrase that is not free here is left out.
 */
export function emergencyPhrases(
  { id }: Pick<TopicSummary, "id">,
  phrases: readonly PhraseSummary[],
): readonly PhraseSummary[] {
  if (id !== helpTopic) return [];
  return emergencyIds.flatMap((wanted) =>
    phrases.filter((phrase) => phrase.id === wanted && phrase.access === "free"),
  );
}

const emergencyIds = ["help-me", "call-an-ambulance", "to-hospital", "call-the-police"];

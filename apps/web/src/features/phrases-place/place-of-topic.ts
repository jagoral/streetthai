import { phrasePlaces, type PhrasePlace } from "@streetthai/content/phrase-places";

/** The place whose door leads to the Topic. The three free Topics have none, because their lines stand in the places. */
export function placeOfTopic(topicId: string | undefined): PhrasePlace | undefined {
  return phrasePlaces.find(({ topics }) => topicId !== undefined && topics.includes(topicId));
}

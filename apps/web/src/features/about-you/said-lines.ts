import { conversationPhrases } from "@streetthai/content";
import { keysOf, type Choices, type StepKey } from "./conversation-places.ts";
import type { ConversationStore } from "./conversation-store.ts";

/**
 * The ids of the phrases and words that the Learner has said once the talk is over. A country without a line is
 * not among them, because the page showed another one in its place.
 */
export function saidIds(choices: Choices): readonly string[] {
  return idsAt(keysOf("learn", choices), choices);
}

/**
 * The same for somebody who may have left the conversation halfway: the lines before the one where they stopped. It
 * only reads, because the app notes the lines as met at the end of the conversation alone.
 */
export function saidSoFar(
  store: Pick<ConversationStore, "read" | "readPlace" | "hasSaidLines">,
): readonly string[] {
  const choices = store.read();
  const place = store.readPlace();
  if (store.hasSaidLines() || (place !== undefined && place.part !== "learn"))
    return saidIds(choices);
  if (place === undefined) return [];
  const keys = keysOf("learn", { occupation: undefined });
  return idsAt(keys.slice(0, keys.indexOf(place.key)), choices);
}

function idsAt(keys: readonly StepKey[], { country, occupation }: Choices): readonly string[] {
  const { hello, myName, askName, niceToMeetYou } = conversationPhrases;
  const ids: Partial<Record<StepKey, string | undefined>> = {
    hello,
    "own-name": myName,
    "ask-name": askName,
    "own-country": country === "another" ? undefined : country,
    "own-work": occupation === "none" ? undefined : occupation,
    nice: niceToMeetYou,
  };
  return keys.flatMap((key) => ids[key] ?? []);
}

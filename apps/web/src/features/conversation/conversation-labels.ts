import { keysOf, type Choices, type Place } from "../about-you/conversation-places.ts";

/**
 * The button that leads back to the place where the conversation was left. It names the conversation, because
 * whoever comes back on another day does not know what a line number belongs to.
 */
export function goOnLabel(place: Place, choices: Pick<Choices, "occupation">): string {
  if (!("key" in place)) return "Go on to your lines";
  if (place.part === "learn") return "Go on with the introduction";
  const line = keysOf(place.part, choices).indexOf(place.key) + 1;
  return line === 0 ? "Go on with Bee" : `Go on with Bee, line ${line}`;
}

/**
 * The quiet button under it, which opens the first line, or the line where a practice was left. After the page of
 * lines it names the whole conversation, because that page lists only the lines of the Learner. "Again" says that
 * the Learner knows them, and "first" that the talk still comes after them.
 */
export function startAgainLabel(
  place: Place,
  choices: Pick<Choices, "occupation">,
  practice?: Place,
): string {
  const lines = keysOf("learn", choices);
  if (practice !== undefined && "key" in practice) {
    const line = lines.indexOf(practice.key) + 1;
    return line === 0 ? "Go on practising" : `Go on practising, line ${line}`;
  }
  return place.part === "learn"
    ? "Start again from line 1"
    : "Practise the conversation again first";
}

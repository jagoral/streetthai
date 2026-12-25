import { isSamePlace, places, type Place } from "./conversation-run.ts";
import type { Choices } from "./conversation-steps.ts";

/** The hash of a place in the address `/hello`. The first line has none. */
export function addressOf(place: Place): string {
  const step = places.findIndex((one) => isSamePlace(one, place));
  return step <= 0 ? "" : `${step + 1}`;
}

/** The hash of the page with the Learner's lines. */
export const linesAddress = addressOf({ part: "lines" });

/** The place that an address opens: the question that is not answered yet, when a place after it was asked for. */
export function openPlace(place: Place, { country, occupation }: Choices): Place {
  const isAfter = (key: "ask-country" | "ask-work") =>
    !("key" in place) ||
    place.part === "talk" ||
    places.findIndex((one) => isSamePlace(one, place)) >
      places.findIndex((one) => isSamePlace(one, { part: "learn", key }));
  if (country === undefined && isAfter("ask-country")) return { part: "learn", key: "ask-country" };
  if (occupation === undefined && isAfter("ask-work")) return { part: "learn", key: "ask-work" };
  return place;
}

/** Whether the Learner has answered Bee, so that there are lines of their own. */
export function hasSpoken({ country, occupation }: Choices): boolean {
  return country !== undefined && occupation !== undefined;
}

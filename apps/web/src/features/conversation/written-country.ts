import type { ConversationCard, FirstConversation } from "@streetthai/content";
import { countryName } from "./conversation-copy.ts";

/** The country with a line that the Learner wrote, so that somebody who writes "Spain" hears it. */
export function writtenCountry(
  { countries, moreCountries }: Pick<FirstConversation, "countries" | "moreCountries">,
  text: string,
): ConversationCard | undefined {
  const written = plain(text);
  const name = otherNames[written] ?? written;
  return [...countries, ...moreCountries].find(
    ({ meaning }) => plain(countryName(meaning)) === name,
  );
}

function plain(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{M} ]/gu, "")
    .trim()
    .replace(/ +/g, " ")
    .replace(/^the /, "");
}

const otherNames: Readonly<Record<string, string>> = {
  america: "us",
  "united states": "us",
  "united states of america": "us",
  usa: "us",
  britain: "uk",
  england: "uk",
  "great britain": "uk",
  "united kingdom": "uk",
  holland: "netherlands",
  "south korea": "korea",
};

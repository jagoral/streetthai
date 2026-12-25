import { spokenVariants } from "./data/thai-rules.ts";

/** Whether a transcript says the card's Thai, ignoring spaces, punctuation and spoken spellings. */
export function saysTheSame(thai: string, transcript: string): boolean {
  return comparable(thai) === comparable(transcript);
}

/** Whether a transcript says the card's Thai twice and nothing else, as the voices do with short words. */
export function saysItTwice(thai: string, transcript: string): boolean {
  return comparable(thai).repeat(2) === comparable(transcript);
}

function comparable(text: string): string {
  let result = text.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  for (const [heard, written] of spokenVariants) result = result.replaceAll(heard, written);
  return result;
}

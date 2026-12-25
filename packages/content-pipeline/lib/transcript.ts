import { spokenVariants } from "./data/thai-rules.ts";

/** Whether a transcript says the card's Thai, ignoring spaces, punctuation and spoken spellings. */
export function saysTheSame(thai: string, transcript: string): boolean {
  return comparable(thai) === comparable(transcript);
}

function comparable(text: string): string {
  let result = text.normalize("NFC").replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  for (const [heard, written] of spokenVariants) result = result.replaceAll(heard, written);
  return result;
}

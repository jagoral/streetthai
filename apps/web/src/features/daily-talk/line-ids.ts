import { currentPhraseId } from "@streetthai/content";

/** The phrase that a line belongs to. The one of `eaten-yet#2`, its second Reply Variant, is `eaten-yet`. */
export function phraseOfLine(id: string): string {
  return id.split("#")[0] ?? id;
}

/** The id that a line has today. A Reply Variant moves with its phrase. */
export function currentLineId(id: string): string {
  const phrase = phraseOfLine(id);
  return `${currentPhraseId(phrase)}${id.slice(phrase.length)}`;
}

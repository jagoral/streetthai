/** Keeps a word with a hyphen, such as 7-Eleven or grung-têep, and a number and its word such as 74 million, on one line. */
export function inWholeNames(text: string): string {
  return text
    .replace(/(?<=[\d\p{L}\p{M}]-)(?=\p{L})/gu, "\u2060")
    .replace(/(?<=\d) (?=\p{Ll})/gu, "\u00A0");
}

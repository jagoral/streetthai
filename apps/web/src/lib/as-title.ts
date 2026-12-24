/** A sentence as a title: without its full stop. A question or an exclamation mark stays. */
export function asTitle(sentence: string): string {
  return sentence.replace(/\.$/, "");
}

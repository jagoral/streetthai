import { retiredPhrases } from "./data/retired-phrases.ts";

/**
 * The id a phrase has today: the phrase that replaced it, also when that one was replaced in turn, or
 * the same id for a phrase that was never retired.
 */
export function currentPhraseId(
  id: string,
  retired: ReadonlyMap<string, string> = retiredPhrases,
): string {
  if (!retired.has(id)) return id;
  const passed = new Set<string>();
  let current = id;
  while (!passed.has(current)) {
    passed.add(current);
    current = retired.get(current) ?? current;
  }
  return current;
}

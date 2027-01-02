/** The ids that are there more than once, each once. */
export function repeated(ids: readonly string[]): readonly string[] {
  const met = new Set<string>();
  const again = new Set<string>();
  for (const id of ids) {
    if (met.has(id)) again.add(id);
    met.add(id);
  }
  return [...again];
}

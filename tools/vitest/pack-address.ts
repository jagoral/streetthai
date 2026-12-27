/**
 * Whether the whole library map takes the place of this file (`tools/library-size/fill-library.ts`), by its path
 * from the root of the repository.
 */
export function isPackPath(path: string): boolean {
  return (
    path === "packages/content/lib/packs.ts" ||
    (path.startsWith("src/content/") && !path.startsWith("src/content/fixtures/"))
  );
}

/** The same for the address that the browser loaded it from. */
export function isPackAddress(address: string): boolean {
  const { pathname } = new URL(address);
  return (
    /(?:packages\/content\/lib\/packs\.ts|src\/content\/.*)$/.exec(pathname)?.some(isPackPath) ??
    false
  );
}

import type { Rolldown } from "vite";

type ReadModule = (id: string) => ModuleLinks | null;

/** What the bundler knows of a module, as far as the split needs it. */
export interface ModuleLinks {
  readonly isEntry: boolean;
  readonly importers: readonly string[];
  readonly dynamicImporters: readonly string[];
  readonly importedIds: readonly string[];
  readonly dynamicallyImportedIds: readonly string[];
}

/**
 * How the code that every page starts with is split into files. The bundler alone makes dozens of small ones,
 * and each compresses alone. The name of a file has the hash of what is in it, so a file that changes also
 * changes every file that names it, and the phone loads all of them again after a release. That decides
 * the split:
 *
 * - `libraries` changes only with a new version of one.
 * - `shared` has what the files of single pages need too. A change in it changes nearly all of them.
 * - `routes` has the routes that their own pages name. It changes when any of these pages does.
 * - `content` is the list of all phrases, which changes with every content release.
 * - The rest stays in the start file, which no other file names.
 *
 * Two files hold code that comes later, because the bundler cuts it into more files with each page that needs a part
 * of it, and every page that needs all of it gets heavier:
 *
 * - `sound` has the sound of a line and the ball that rides on it, which nearly every page with a phrase has.
 * - `phrases` has the pages of the new *Phrases*, which are small and lead to each other.
 */
export function startFiles(): Rolldown.CodeSplittingGroup[] {
  let shared: ReadonlySet<string> | undefined;
  const nameOf: Rolldown.CodeSplittingNameFunction = (id, bundler) => {
    shared ??= neededLater(id, (one) => bundler.getModuleInfo(one));
    if (!shared.has(id) || isLibrary(id) || id.startsWith("\0")) return null;
    return id.includes("/apps/web/src/routes/") ? "routes" : "shared";
  };
  return [
    { name: "content", test: /\/src\/content\/index\.json$/ },
    { name: "libraries", test: isLibrary, ...ofTheStart },
    { name: nameOf, debugName: "shared and routes", ...ofTheStart },
    { name: "sound", test: soundAndBall, includeDependenciesRecursively: false },
    { name: "phrases", test: pagesOfPhrases, includeDependenciesRecursively: false },
  ];
}

/** The modules of the start that a file needs which comes later. `some` is any module of the app. */
export function neededLater(some: string, read: ReadModule): ReadonlySet<string> {
  const reach = (from: readonly string[], linksOf: (links: ModuleLinks) => readonly string[]) => {
    const found = new Set<string>();
    const waiting = [...from];
    for (let id = waiting.pop(); id !== undefined; id = waiting.pop()) {
      const links = found.has(id) ? null : read(id);
      if (links === null) continue;
      found.add(id);
      waiting.push(...linksOf(links));
    }
    return found;
  };
  const all = reach([some], (links) => [
    ...links.importers,
    ...links.dynamicImporters,
    ...links.importedIds,
    ...links.dynamicallyImportedIds,
  ]);
  const start = reach(
    [...all].filter((id) => read(id)?.isEntry),
    importsOf,
  );
  const needed = reach(
    [...all].filter((id) => !start.has(id)),
    importsOf,
  );
  return new Set([...start].filter((id) => needed.has(id)));
}

const soundAndBall =
  /\/src\/(?:ride\/(?:ball-|ride-view|use-|voice-)|audio\/use-clip-playback|components\/(?:tone-syllables|play-button))/;
const pagesOfPhrases = /\/src\/(?:features\/phrases-place\/|routes\/new\.phrases\.[^?]*\?)/;

const ofTheStart = {
  tags: ["$initial"],
  includeDependenciesRecursively: false,
} satisfies Partial<Rolldown.CodeSplittingGroup>;

function importsOf({ importedIds }: ModuleLinks): readonly string[] {
  return importedIds;
}

/** TanStack Start is left out, because it imports the app. */
function isLibrary(id: string): boolean {
  return id.includes("/node_modules/") && !/\/@tanstack\/(?:react-)?start-?/.test(id);
}

import type { MapTopic } from "./data/library-map/types.ts";

/** The field of a Topic that names its fuller versions, or no field when the map gives it none. */
export function fullerVersionsOf({ scenes }: Pick<MapTopic, "scenes">): FullerVersions {
  const pairs = scenes.flatMap(({ phrases }) =>
    phrases.flatMap(({ id, fullerVersionOf }) =>
      fullerVersionOf === undefined ? [] : [[id, fullerVersionOf] as const],
    ),
  );
  return pairs.length === 0 ? {} : { fullerVersions: Object.fromEntries(pairs) };
}

interface FullerVersions {
  readonly fullerVersions?: Record<string, string>;
}

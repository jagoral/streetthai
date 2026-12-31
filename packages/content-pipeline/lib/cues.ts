import type { MapTopic } from "./data/library-map/types.ts";

/**
 * The field of a Topic that holds the Cues of its phrases with replies, or no field when it has none. A
 * reaction carries its own on the card.
 */
export function cuesOf({ scenes }: Pick<MapTopic, "scenes">): CuesOfTopic {
  const cues = scenes.flatMap(({ phrases }) =>
    phrases.flatMap(({ id, cue, replies }) =>
      cue === undefined || replies.length === 0 ? [] : [[id, cue] as const],
    ),
  );
  return cues.length === 0 ? {} : { cues: Object.fromEntries(cues) };
}

interface CuesOfTopic {
  readonly cues?: Record<string, string>;
}

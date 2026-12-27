import type { PhraseSummary, SceneSummary, TopicSummary } from "@streetthai/content";
import type { TrailSize } from "../steps/trail.ts";

/** Where a phrase stands in its Scene, and what comes after that Scene in the Topic. */
export interface ScenePlace {
  readonly scene: SceneSummary;
  readonly at: number;
  /** The Scene that Next phrase leads into, from the last phrase of this one. */
  readonly after: SceneSummary | undefined;
}

/** The place of a phrase in the Scenes of its Topic. */
export function scenePlaceOf(
  { scenes }: Pick<TopicSummary, "scenes">,
  { id }: Pick<PhraseSummary, "id">,
): ScenePlace | undefined {
  const index = scenes.findIndex(({ phrases }) => phrases.some((phrase) => phrase.id === id));
  const scene = scenes[index];
  if (scene === undefined) return undefined;
  const at = scene.phrases.findIndex((phrase) => phrase.id === id);
  return { scene, at, after: scenes[index + 1] };
}

export interface SceneNews {
  /** What begins or ends with the phrase, as a full sentence. */
  readonly text: string;
  /** The name of the Scene that follows, in quotation marks. */
  readonly next: string | undefined;
}

/** What Next leads to where it passes over what is done. */
export interface WayOn {
  /** The next new phrase of the Topic, or `undefined` when none is left. */
  readonly nextId: string | undefined;
}

/**
 * What the first and the last phrase of a Scene say about it. The last phrase of a Topic names the Topic. With
 * a `way` the last one is that after which Next leaves the Scene.
 */
export function sceneNews(
  topic: Pick<TopicSummary, "title" | "scenes">,
  card: Pick<PhraseSummary, "id">,
  way?: WayOn,
): SceneNews | undefined {
  const place = scenePlaceOf(topic, card);
  if (place === undefined) return undefined;
  const { scene, at } = place;
  const following = way?.nextId === undefined ? undefined : scenePlaceOf(topic, { id: way.nextId });
  const after = way === undefined ? place.after : following?.scene;
  const isLast = way === undefined ? at === scene.phrases.length - 1 : after?.id !== scene.id;
  if (isLast) {
    const ended = after === undefined ? topic : scene;
    return { text: `“${ended.title}” ends here.`, next: after && `“${after.title}”` };
  }
  return at === 0 ? { text: `“${scene.title}” begins here.`, next: undefined } : undefined;
}

/** Seven phrases fit between Back and Save on the narrowest phone. Larger text takes the place of the line. */
export const sceneTrail: TrailSize = { stroke: 16, gap: 6, high: 10 };

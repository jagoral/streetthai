import type { PhraseSummary, SceneSummary, TopicSummary } from "@streetthai/content";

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

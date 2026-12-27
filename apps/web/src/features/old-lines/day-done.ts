import type { SceneSummary, TopicSummary } from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import { offerToday } from "./offer.ts";
import { firstLeft, phrasesOf, type EndOfDaySource } from "./end-of-day.ts";

/** A day on which nothing is left to do, until the Learner goes on. */
export interface DoneDay {
  readonly topic: TopicSummary;
  /** The Scene that the day began with. All its phrases are done. */
  readonly scene: SceneSummary;
  /** The first phrase of what follows, and the name of its Scene or of its Topic. */
  readonly next: { readonly id: string; readonly name: string };
}

/**
 * Whether the Learner has done all of today: the phrases from earlier days, and the Scene that the day began
 * with. It is worked out from what the device keeps anyway, so it is true again after a reload. The first day has
 * no phrases from earlier days, so it never ends. It is over once the Learner has opened what follows.
 */
export function doneDay({
  content,
  metDays,
  places,
  hasPaidAccess,
}: EndOfDaySource): DoneDay | undefined {
  const offer = offerToday(metDays);
  if (offer?.until === undefined) return undefined;
  const isMetToday = (id: string) => metDays.isToday(metDays.read().get(id)?.last ?? "");
  const old = phrasesOf(content, offer.lines, hasPaidAccess);
  if (!isMetToday(offer.until) || firstLeft(metDays, old, 0) !== undefined) return undefined;
  const { until } = offer;
  const topic = content.topics.find(({ scenes }) => scenes.some((scene) => holds(scene, until)));
  const scene = topic?.scenes.find((one) => holds(one, until));
  const next = nextOnHome(content.topics, places, hasPaidAccess === true);
  if (topic === undefined || scene === undefined) return undefined;
  if (next === undefined || next.isRepeat || next.scene === scene) return undefined;
  const hasGoneOn =
    places.opened.includes(next.phrase.id) ||
    next.scene.phrases.some(({ id }) => isMetToday(id) && !offer.lines.includes(id));
  if (hasGoneOn) return undefined;
  const name = next.topic === topic ? next.scene.title : next.topic.title;
  return { topic, scene, next: { id: next.phrase.id, name } };
}

function holds({ phrases }: SceneSummary, id: string): boolean {
  return phrases.some((phrase) => phrase.id === id);
}

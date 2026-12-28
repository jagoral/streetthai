import type { SceneSummary, TopicSummary } from "@streetthai/content";
import { nextOnHome } from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { placesAfter, type Places } from "../topics/places.ts";
import { hasGoneOn, placeOf } from "./day-steps.ts";
import type { DayEnd } from "./met-days.ts";
import { offerToday, oldLinesBefore } from "./offer.ts";
import { firstLeft, isOpenWith, phrasesOf, type EndOfDaySource } from "./end-of-day.ts";

/** A day on which nothing is left to do, until the Learner goes on. */
export interface DoneDay {
  readonly topic: TopicSummary;
  /** The Scene that the day ends with. All its phrases are done. */
  readonly scene: SceneSummary;
  /** The first phrase of what follows, and the name of its Scene or of its Topic. */
  readonly next: {
    readonly id: string;
    readonly name: string;
    /** Whether another Topic follows, as after the end of one, or because the Learner chose it. */
    readonly isNewTopic: boolean;
  };
}

/**
 * Whether the Learner has done all of today: the phrases from earlier days, and the Scene that the day ends
 * with. It is worked out from what the device keeps anyway, so it is true again after a reload. It is over once the
 * Learner has opened what follows.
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
  return dayAfter({ content, metDays, places, hasPaidAccess }, offer.until);
}

/**
 * What ends the day after the last phrase of its Scene: the old phrases that are left for it, or nothing more.
 * Nothing where Home would not say that the day is done.
 */
export function endOfDay(source: EndOfDaySource): DayEnd | undefined {
  const { content, metDays, places, hasPaidAccess } = source;
  const offer = offerToday(metDays);
  if (offer?.until === undefined) return undefined;
  const { until } = offer;
  const old = phrasesOf(content, offer.lines.slice(oldLinesBefore), hasPaidAccess);
  const left = old.filter((_, at) => firstLeft(metDays, old, at) === at).length;
  if (left > 0) return { until, left };
  const next = nextOnHome(content.topics, places, hasPaidAccess === true);
  const last = placeOf(content.topics, until)?.scene;
  const isLeft = next !== undefined && !isDone(places, until);
  const rest = isLeft ? [...next.scene.phrases, ...(last?.phrases ?? [])] : [];
  const walked = rest.reduce(placesAfter, places);
  return dayAfter({ ...source, places: walked }, until) && { until, left };
}

/** The day whose Scene ends with `until`, once that Scene is done and until the Learner has opened what follows. */
function dayAfter(
  { content, metDays, places, hasPaidAccess }: EndOfDaySource,
  until: string,
): DoneDay | undefined {
  const place = placeOf(content.topics, until);
  const next = nextOnHome(content.topics, places, hasPaidAccess === true);
  if (place === undefined || !isOpenWith(hasPaidAccess, place.topic)) return undefined;
  const { topic, scene } = place;
  if (next === undefined || next.isRepeat || next.scene === scene) return undefined;
  if (hasGoneOn({ metDays, places }, next)) return undefined;
  const isNewTopic = next.topic !== topic;
  const name = isNewTopic ? next.topic.title : next.scene.title;
  return { topic, scene, next: { id: next.phrase.id, name, isNewTopic } };
}

function isDone(places: Places, id: string): boolean {
  return doneIds(places).has(id);
}

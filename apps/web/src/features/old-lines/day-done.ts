import type { SceneSummary, TopicSummary } from "@streetthai/content";
import { startOf, waitsAt } from "../topics/chosen-topic.ts";
import { nextOnHome } from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { placesAfter, type Places } from "../topics/places.ts";
import { hasGoneOn, placeOf } from "./day-steps.ts";
import type { DayEnd } from "../met-days/met-days.ts";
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
    readonly topic: TopicSummary;
    readonly scene: SceneSummary;
    readonly name: string;
    /** Whether another Topic follows, as after the end of one, or because the Learner chose it. */
    readonly isNewTopic: boolean;
    /** Whether the Learner chose that Topic before the end of the one of today. */
    readonly isChosen: boolean;
    /** Where the Topic of today waits, when the Learner chose another one before its end. */
    readonly waits: string | undefined;
  };
}

/**
 * Whether the Learner has done all of today: the first phrases from earlier days, and the Scene that the day ends
 * with. The other old phrases are an offer that comes after it. It is worked out from what the device keeps anyway, so it is true again after a reload. It is over once the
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
  const before = phrasesOf(content, offer.lines.slice(0, oldLinesBefore), hasPaidAccess);
  if (!isMetToday(offer.until) || firstLeft(metDays, before, 0) !== undefined) return undefined;
  return dayAfter({ content, metDays, places, hasPaidAccess }, offer.until);
}

/** What ends the day after the last phrase of its Scene. Nothing where Learn would not say that the day is done. */
export function endOfDay(source: EndOfDaySource): DayEnd | undefined {
  const { content, metDays, places, hasPaidAccess } = source;
  const offer = offerToday(metDays);
  if (offer?.until === undefined) return undefined;
  const { until } = offer;
  const next = nextOnHome(content.topics, places, hasPaidAccess === true);
  const last = placeOf(content.topics, until)?.scene;
  const isLeft = next !== undefined && !isDone(places, until);
  const rest = isLeft ? [...next.scene.phrases, ...(last?.phrases ?? [])] : [];
  const walked = rest.reduce(placesAfter, places);
  return dayAfter({ ...source, places: walked }, until) && { until };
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
  const left = isNewTopic ? startOf(topic, places) : undefined;
  return {
    topic,
    scene,
    next: {
      id: next.phrase.id,
      name,
      isNewTopic,
      isChosen: left !== undefined,
      waits: waitsAt(left),
      topic: next.topic,
      scene: next.scene,
    },
  };
}

function isDone(places: Places, id: string): boolean {
  return doneIds(places).has(id);
}

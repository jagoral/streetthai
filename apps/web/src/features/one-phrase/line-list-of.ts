import type { TopicSummary } from "@streetthai/content";
import { phrasePlaces } from "@streetthai/content/phrase-places";
import type { WayBack } from "../../lib/came-from.tsx";
import type { LearnerLines } from "../lines/learner-lines.ts";
import { linesOfTopic, yoursAlready } from "../one-topic/topic-lines.ts";
import { linesOfPlace, type PlacedLines } from "../phrases-place/place-lines.ts";
import { showNames, yourLines } from "../phrases-place/phrases-words.ts";
import { where } from "../three-places/where.ts";
import { ownLists, type PhraseSearch } from "./phrase-search.ts";

/** The list in which an open phrase stands. */
export interface ListOfLine {
  /** The page that has the list, where the way back leads when no other page led here. */
  readonly way: WayBack;
  readonly groups: readonly LineGroup[];
}

export interface LineGroup {
  readonly title: string;
  readonly ids: readonly string[];
}

export interface ListSource {
  readonly lines: Pick<LearnerLines, "learned" | "taught" | "lately">;
  readonly library: PlacedLines;
  readonly saved: readonly string[];
  /** The Topic of the phrase. */
  readonly topic: Pick<TopicSummary, "id" | "title" | "scenes">;
}

/**
 * The list that `search` names, with the phrase `id` in it. A phrase that is not in it, or no more, stands in the list of
 * its place, and one that the place does not list, such as most of the Thailand Pass, in that of its Topic.
 */
export function listOfLine(id: string, search: PhraseSearch, source: ListSource): ListOfLine {
  const { lines, library, saved, topic } = source;
  const inTopic = listOfTopic(topic, lines);
  const has = ({ groups }: ListOfLine) => groups.some(({ ids }) => ids.includes(id));
  if (search.list === "topic") return inTopic;
  const list = ownLists.find((name) => name === search.list);
  if (list !== undefined) {
    const own = {
      way: { name: yourLines, link: { to: where.lines, search: { show: list } } },
      groups: [{ title: showNames[list], ids: list === "saved" ? saved : lines[list] }],
    };
    if (has(own)) return own;
  }
  const inPlace =
    listOfPlace(search.place, lines, library) ?? listOfPlace(library.placeOf(id), lines, library);
  return inPlace && has(inPlace) ? inPlace : inTopic;
}

function listOfTopic(topic: ListSource["topic"], { taught }: ListSource["lines"]): ListOfLine {
  const { yours, groups } = linesOfTopic(topic, (id) => taught.has(id));
  return {
    way: { name: topic.title, link: { to: where.topic, params: { id: topic.id } } },
    groups: [
      ...(yours.length === 0 ? [] : [{ title: yoursAlready, ids: yours }]),
      ...groups.map(({ title, phrases }) => ({ title, ids: phrases.map(({ id }) => id) })),
    ],
  };
}

function listOfPlace(
  id: string | undefined,
  lines: ListSource["lines"],
  library: PlacedLines,
): ListOfLine | undefined {
  const place = phrasePlaces.find((one) => one.id === id);
  if (place === undefined) return undefined;
  const { yours, groups } = linesOfPlace(place, lines, library);
  const own = yours.length === 0 ? [] : [{ title: yourLines, ids: yours }];
  const others = groups.map(({ title, phrases }) => ({ title, ids: phrases }));
  return {
    way: { name: place.title, link: { to: where.place, params: { id: place.id } } },
    groups: place.isUrgent === true ? [...others, ...own] : [...own, ...others],
  };
}

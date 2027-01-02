import type { PhraseSummary, TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useMemo } from "react";
import type { WayBack } from "../../lib/came-from.tsx";
import { pageGate } from "../lines/line-gate.ts";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { useSavedRows } from "../saved/use-saved.tsx";
import { listOfLine } from "./line-list-of.ts";
import type { PhraseSearch } from "./phrase-search.ts";
import { openerOf } from "./way-to-opener.ts";

/** The list of an open phrase, with the lines whose page the Learner may open. */
export interface LineListHere {
  readonly way: WayBack;
  /** What the page behind `way` calls its scrolled place, when it is none of the three places. */
  readonly scrolled: string | undefined;
  /** What the address of another line of the list keeps. */
  readonly search: PhraseSearch;
  readonly groups: readonly OpenLines[];
  /** The lines beside the open one. A line that a search, a Word Set or a shorter phrase opened stands alone. */
  readonly previous: string | undefined;
  readonly next: string | undefined;
}

/** The lines of one group of the list, under its title. */
export interface OpenLines {
  readonly title: string;
  readonly phrases: readonly PhraseSummary[];
}

export function useLineList(
  { id, topicId }: TopicPhrase,
  search: PhraseSearch,
  { access, library, lines, phrases }: PhrasesPlace,
): LineListHere {
  const { content, saved } = useRouteContext({ from: "__root__" });
  const rows = useSavedRows(saved, content.phrases);
  const topic = content.topics.find((one) => one.id === topicId) ?? noTopic;
  const opener = openerOf(id, search, content);
  const isAlone = opener !== undefined || search.list === "found";
  const inList = opener === undefined && search.simple === undefined ? search : noSearch;
  const { list, place } = inList;
  const inLine = useMemo(() => {
    const { way, groups } = listOfLine(
      id,
      { ...(list && { list }), ...(place && { place }) },
      { lines, library, saved: rows?.map((row) => row.id) ?? [], topic },
    );
    const open = groups.map(({ title, ids }) => ({
      title,
      phrases: ids.flatMap((one) => {
        const phrase = phrases.get(one);
        return phrase !== undefined && pageGate(phrase, access, lines) === "open" ? [phrase] : [];
      }),
    }));
    const all = open.flatMap((group) => group.phrases);
    const at = all.findIndex((phrase) => phrase.id === id);
    const hasNone = isAlone || at === -1;
    return {
      way,
      groups: open.filter((group) => group.phrases.length > 0),
      previous: hasNone ? undefined : all[at - 1]?.id,
      next: hasNone ? undefined : all[at + 1]?.id,
    };
  }, [access, id, isAlone, library, lines, list, phrases, place, rows, topic]);
  return { ...inLine, way: opener?.way ?? inLine.way, scrolled: opener?.scrolled, search: inList };
}

const noSearch: PhraseSearch = {};
const noTopic = { id: "", title: "", scenes: [] };

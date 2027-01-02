import type { PhraseSummary, TopicPhrase } from "@streetthai/content";
import { useRouteContext } from "@tanstack/react-router";
import { useMemo } from "react";
import type { WayBack } from "../../lib/came-from.tsx";
import { pageGate } from "../lines/line-gate.ts";
import type { PhrasesPlace } from "../phrases-place/use-phrases-place.ts";
import { useSavedRows } from "../saved/use-saved.tsx";
import { listOfLine } from "./line-list-of.ts";
import type { PhraseSearch } from "./phrase-search.ts";

/** The list of an open phrase, with the lines whose page the Learner may open. */
export interface LineListHere {
  readonly way: WayBack;
  readonly groups: readonly OpenLines[];
  /** The lines beside the open one. A line that a search found stands alone. */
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
  const { list, place } = search;
  return useMemo(() => {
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
    const isAlone = list === "found" || at === -1;
    return {
      way,
      groups: open.filter((group) => group.phrases.length > 0),
      previous: isAlone ? undefined : all[at - 1]?.id,
      next: isAlone ? undefined : all[at + 1]?.id,
    };
  }, [access, id, library, lines, list, phrases, place, rows, topic]);
}

const noTopic = { id: "", title: "", scenes: [] };

import { phraseGate } from "@streetthai/content";
import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useAccess } from "../../billing/access-store.ts";
import { listSearch } from "../saved/list-search.ts";
import { openRowBeside } from "../saved/saved-rows.ts";
import { useSetBehind } from "../saved/use-list-name.ts";
import { useSavedHere } from "../saved/use-saved.tsx";
import { phrasesOf } from "../topics/topic-words.ts";
import { wordsOf } from "../words/set-words.ts";
import { PhraseCardScreen, type PhraseCardScreenProps } from "./phrase-card-screen.tsx";
import { usePhraseVoices } from "./phrase-voices.tsx";
import { useAtReplies } from "./use-at-replies.ts";
import { usePhraseCards } from "./use-phrase-cards.ts";

/**
 * The open phrase on a phone. The address of its replies opens the same card with the first reply large. Every
 * phrase opens in this one page, so the player stays while the Learner goes on.
 */
export function PhrasePageOnPhone() {
  const { card } = phrase.useLoaderData();
  const { audio, content, focusReturn, slower, stage, listScroll } = phrase.useRouteContext();
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const { list } = saved;
  const navigate = useNavigate();
  const opensWithReply = useAtReplies();
  const set = useSetBehind(content.wordSets);
  const topic = content.topics.find(({ id }) => id === card.topicId);
  if (topic === undefined) return null;
  const listName = list ?? (set === undefined ? phrasesOf(topic.id) : wordsOf(set.id));
  return (
    <PhraseCardScreen
      card={card}
      topic={topic}
      set={set}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      {...useWalk(set !== undefined)}
      onOpen={({ id }) =>
        void navigate({
          to: "/phrases/$id",
          params: { id },
          search: listSearch(list),
          replace: true,
        })
      }
      saved={saved}
      opensWithReply={opensWithReply}
      onBack={() => listScroll.returnTo(listName)}
      onDone={() => {
        if (list === undefined && set !== undefined) {
          listScroll.returnTo(listName);
          return;
        }
        stage.lastOpen.set(listName, card.id);
        focusReturn.leftFrom(listName, card.id);
      }}
    />
  );
}

/**
 * The phrases beside this one in its Topic, or in Saved, as far as the learner may open them. A phrase that a
 * Word Set opened stands alone, because the way on leads back to the set.
 */
function useWalk(
  isFromSet: boolean,
): Pick<PhraseCardScreenProps, "neighbours" | "nextId" | "place"> {
  const { card } = phrase.useLoaderData();
  const { access: store, clock, content } = phrase.useRouteContext();
  const access = useAccess(store);
  const { list, walk } = useSavedHere();
  const items =
    list === "saved" ? walk : content.phrases.filter(({ topicId }) => topicId === card.topicId);
  const at = items.findIndex(({ id }) => id === card.id);
  const beside = (step: 1 | -1): string | undefined => {
    if (list === "saved") return openRowBeside(walk, card.id, step, access)?.id;
    const item = isFromSet ? undefined : items[at + step];
    return item !== undefined && phraseGate(item, access) === "open" ? item.id : undefined;
  };
  const previous = beside(-1);
  const next = beside(1);
  const { cardOf } = usePhraseCards(
    content,
    [previous, next].filter((id) => id !== undefined),
    clock,
  );
  return {
    neighbours: {
      previous: previous === undefined ? undefined : cardOf(previous),
      next: next === undefined ? undefined : cardOf(next),
    },
    nextId: next,
    place: at < 0 ? undefined : { at: at + 1, of: items.length },
  };
}

const phrase = getRouteApi("/phrases/$id");

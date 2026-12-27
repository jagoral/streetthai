import { phraseGate, type PhraseCard } from "@streetthai/content";
import { getRouteApi, useHydrated, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useAccess } from "../../billing/access-store.ts";
import { forgetListStart } from "../../lib/list-start.ts";
import { endOfDay } from "../old-lines/use-old-phrases.ts";
import { useOwnHint } from "../conversation/own-words.ts";
import { foundInList, listSearch } from "../saved/list-search.ts";
import { openRowBeside } from "../saved/saved-rows.ts";
import { useSetBehind, useSimpleBehind } from "../saved/use-list-name.ts";
import { useSavedHere } from "../saved/use-saved.tsx";
import { doneIds } from "../topics/opened-phrases.ts";
import { nextOnHome } from "../topics/next-phrase.ts";
import { placesAfter, usePlaces } from "../topics/places.ts";
import { phrasesOf } from "../topics/topic-words.ts";
import { wordsOf } from "../words/set-words.ts";
import { wordsOfPhrase } from "../words/phrase-words.ts";
import { AnswerRow } from "./answer-row.tsx";
import { answerTo } from "./answers-to-questions.ts";
import { AlsoSayRow } from "./also-say-row.tsx";
import { useReturnToRow } from "./also-say.tsx";
import { PhraseCardScreen, type PhraseCardScreenProps } from "./phrase-card-screen.tsx";
import { usePhraseVoices } from "./phrase-voices.tsx";
import { StepByStep } from "./step-by-step.tsx";
import { DayEndLine, SceneLine } from "./scene-line.tsx";
import { sceneNews, scenePlaceOf } from "./scene-place.ts";
import { WordsRow } from "./words-row.tsx";
import { useAtReplies } from "./use-at-replies.ts";
import { usePhraseCards } from "./use-phrase-cards.ts";

/**
 * The open phrase on a phone. The address of its replies opens the same card with the first reply large. Every
 * phrase opens in this one page, so the player stays while the Learner goes on. When the list opened
 * the page, Back leads to the row of the phrase that is open now.
 */
export function PhrasePageOnPhone({ onMeet }: Pick<PhraseCardScreenProps, "onMeet">) {
  const { card } = phrase.useLoaderData();
  const {
    access: store,
    audio,
    content,
    focusReturn,
    slower,
    stage,
    listScroll,
    places,
    metDays,
    meaningsSetting,
    conversationStore,
  } = phrase.useRouteContext();
  const here = usePlaces(places);
  const { built = [] } = here;
  const access = useAccess(store);
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const { list } = saved;
  const navigate = useNavigate();
  const opensWithReply = useAtReplies();
  const ownHint = useOwnHint();
  const set = useSetBehind(content.wordSets);
  const simple = useSimpleBehind(content, card.id);
  useReturnToRow(simple, stage);
  const toRow =
    simple &&
    (() => {
      stage.returnsTo = { id: simple.id, step: undefined };
    });
  const standsAlone = foundInList(list) !== undefined || set !== undefined || simple !== undefined;
  const isHydrated = useHydrated();
  const isDay = useLocation({ select: ({ state }) => state.isDay === true });
  const walk = useWalk(standsAlone);
  const topic = content.topics.find(({ id }) => id === card.topicId);
  const listName = list ?? (set === undefined ? phrasesOf(card.topicId) : wordsOf(set.id));
  const hasMoved = useRef(false);
  useEffect(() => {
    if (standsAlone) {
      hasMoved.current = false;
      return;
    }
    const wasMoved = hasMoved.current;
    hasMoved.current = focusReturn.follow(listName, card.id);
    if (!hasMoved.current && !wasMoved) return;
    stage.lastOpen.set(listName, card.id);
    forgetListStart(listName);
  }, [card.id, focusReturn, listName, stage, standsAlone]);
  if (topic === undefined) return null;
  const isInTopic = !standsAlone && list !== "saved";
  const day =
    isHydrated && isDay && isInTopic
      ? endOfDay({ content, metDays, hasPaidAccess: access?.hasPaidAccess })
      : undefined;
  const endsDay = day?.until === card.id ? day : undefined;
  const afterDay = () => {
    const scene = sceneNews(topic, card)?.next;
    if (scene !== undefined && walk.nextId !== undefined) return { id: walk.nextId, name: scene };
    const isPaid = access?.hasPaidAccess === true;
    const next = nextOnHome(content.topics, placesAfter(here, card), isPaid);
    if (scene !== undefined || next === undefined || next.isRepeat) return undefined;
    return { id: next.phrase.id, name: `“${next.topic.title}”` };
  };
  const aside = ({ id }: Pick<PhraseCard, "id">) => {
    const hint = ownHint(id);
    if (hint !== undefined)
      return (
        <p data-slot="own-hint" className="text-ui-md text-muted-foreground">
          {hint}
        </p>
      );
    if (!isInTopic) return undefined;
    const buildUp = topic.scenes
      .flatMap(({ buildUps }) => buildUps)
      .find(({ phrase: end }) => end.id === id);
    return (
      buildUp && (
        <StepByStep
          isBuilt={built.includes(id)}
          buildUp={buildUp}
          focusReturn={id === card.id ? focusReturn : undefined}
        />
      )
    );
  };
  return (
    <PhraseCardScreen
      scenePlace={isInTopic ? scenePlaceOf(topic, card) : undefined}
      isDone={doneIds(here).has(card.id)}
      sceneText={isInTopic ? sceneNews(topic, card)?.text : undefined}
      foot={
        isInTopic
          ? (other) =>
              endsDay !== undefined && other.id === card.id ? (
                <DayEndLine
                  topic={topic}
                  card={other}
                  next={afterDay()}
                  isOne={endsDay.isOne}
                  onSkip={() => {
                    onMeet?.();
                    endsDay.skip();
                  }}
                />
              ) : (
                <SceneLine topic={topic} card={other} />
              )
          : undefined
      }
      endsDay={endsDay !== undefined}
      aside={aside}
      answerTo={({ id }, question) => {
        const answer = answerTo(content, conversationStore.read(), id, question);
        if (answer === undefined || phraseGate(answer.phrase, access) !== "open") return undefined;
        return <AnswerRow key={`${id} ${question}`} answer={answer} voice={voices.voice} />;
      }}
      card={card}
      topic={topic}
      set={set}
      simple={simple}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      meanings={meaningsSetting}
      {...walk}
      onOpen={({ id }) =>
        void navigate({
          to: "/phrases/$id",
          params: { id },
          search: listSearch(list),
          state: true,
          replace: true,
        })
      }
      saved={saved}
      opensWithReply={opensWithReply}
      also={({ id }) => {
        const version = content.fullerVersion(id);
        if (version === undefined) {
          const words = isInTopic ? wordsOfPhrase(content, id, ownHint(id)) : undefined;
          return (
            words && (
              <WordsRow words={words} phrase={id} memory={id === card.id ? stage : undefined} />
            )
          );
        }
        const { meaning } = version;
        const gate = phraseGate(version, access);
        const fuller = { id: version.id, meaning, gate, search: listSearch(list, set) };
        return (
          <AlsoSayRow fuller={fuller} simple={id} memory={id === card.id ? stage : undefined} />
        );
      }}
      onBack={
        toRow ??
        (() => {
          if (!hasMoved.current) listScroll.returnTo(listName);
        })
      }
      onMeet={onMeet}
      onDone={() => {
        if (toRow !== undefined) {
          toRow();
          return;
        }
        if (foundInList(list) !== undefined || (list === undefined && set !== undefined)) {
          listScroll.returnTo(listName);
          return;
        }
        stage.lastOpen.set(listName, card.id);
        forgetListStart(listName);
        focusReturn.leftFrom(listName, card.id);
      }}
    />
  );
}

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Whether Home opened this phrase, or one before it, so that the Scene of the day may end with it. */
    isDay?: boolean;
  }
}

/**
 * The phrases beside this one in its Topic, or in Saved, as far as the learner may open them. A phrase that a
 * Word Set, "Find a word" or its simple phrase opened stands alone, because the way on leads back there.
 */
function useWalk(
  standsAlone: boolean,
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
    const item = standsAlone ? undefined : items[at + step];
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

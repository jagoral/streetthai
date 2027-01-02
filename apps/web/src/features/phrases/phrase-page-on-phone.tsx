import { phraseGate, type PhraseCard } from "@streetthai/content";
import { getRouteApi, useHydrated, useLocation, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { useAccess } from "../../billing/access-store.ts";
import { useIsFromLearn } from "../../lib/from-learn.ts";
import { openerIn } from "../../lib/focus-return.ts";
import { forgetListStart } from "../../lib/list-start.ts";
import { useHighPoliteNote } from "../learner/high-polite-note.ts";
import { useOwnHint } from "../conversation/own-words.ts";
import { foundInList, listSearch } from "../saved/list-search.ts";
import { openRowBeside } from "../saved/saved-rows.ts";
import { LettersHelp } from "../sounds/letters-help.tsx";
import { useSetBehind, useSimpleBehind } from "../saved/use-list-name.ts";
import { useSavedHere } from "../saved/use-saved.tsx";
import { doneIds } from "../topics/opened-phrases.ts";
import { usePlaces } from "../topics/places.ts";
import { phrasesOf } from "../topics/topic-words.ts";
import { wordsOf } from "../words/set-words.ts";
import { wordsOfPhrase } from "../words/phrase-words.ts";
import { AnswerRow } from "./answer-row.tsx";
import { openAnswerTo } from "./answers-to-questions.ts";
import type { DayEnd } from "../old-lines/met-days.ts";
import { AlsoSayRow } from "./also-say-row.tsx";
import { useReturnToRow } from "./also-say.tsx";
import { PhraseCardScreen, type PhraseCardScreenProps } from "./phrase-card-screen.tsx";
import { usePhraseVoices } from "./phrase-voices.tsx";
import { StepByStep } from "./step-by-step.tsx";
import { DayEndLine, SceneLine } from "./scene-line.tsx";
import { sceneNews, scenePlaceOf, type WayOn } from "./scene-place.ts";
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
  const whyHigh = useHighPoliteNote(opensWithReply ? undefined : card);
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
  const dayEnd = useLocation({ select: ({ state }) => state.dayEnd });
  const { wayFrom, ...walk } = useWalk(standsAlone);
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
  const cameFromLearn = useIsFromLearn();
  if (topic === undefined) return null;
  const isInTopic = !standsAlone && list !== "saved";
  const isFromLearn = cameFromLearn && isInTopic;
  const offer = metDays.offer();
  const canEnd = offer !== undefined && metDays.isToday(offer.day);
  const endsDay = isHydrated && isInTopic && canEnd && dayEnd?.until === card.id;
  const aside = (one: PhraseCard) => {
    const own = ownHint(one.id);
    const hint = own ?? whyHigh(one);
    const scene = topic.scenes.find(({ phrases }) => phrases.some(({ id }) => id === one.id));
    const at = scene?.phrases.findIndex(({ id }) => id === one.id) ?? 0;
    return (
      <>
        {isFromLearn && scene !== undefined && (
          <p className="absolute top-3 right-0 text-ui-sm leading-6 text-muted-foreground tabular-nums @max-[260px]:static">
            {`${at + 1} of ${scene.phrases.length}`}
          </p>
        )}
        {hint !== undefined && (
          <p
            data-slot={own === undefined ? "high-polite-note" : "own-hint"}
            className="text-ui-md text-muted-foreground"
          >
            {hint}
          </p>
        )}
        {stepsTo(one)}
      </>
    );
  };
  const stepsTo = ({ id }: PhraseCard) => {
    if (!isInTopic || ownHint(id) !== undefined) return undefined;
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
      sceneText={isInTopic ? sceneNews(topic, card, wayFrom(card))?.text : undefined}
      foot={(other, isReply) => (
        <>
          {isInTopic &&
            (endsDay && other.id === card.id ? (
              <DayEndLine topic={topic} card={other} way={wayFrom(other)} />
            ) : (
              <SceneLine topic={topic} card={other} way={wayFrom(other)} />
            ))}
          {!isReply && (
            <LettersHelp
              name={openerIn("letters", other.id)}
              syllables={other.lines[voices.voice].syllables}
            />
          )}
        </>
      )}
      endsDay={endsDay}
      aside={aside}
      answerTo={({ id }, question) => {
        const { occupation } = conversationStore.read();
        const answer = openAnswerTo(content, { occupation, access }, id, question);
        return (
          answer && <AnswerRow key={`${id} ${question}`} answer={answer} voice={voices.voice} />
        );
      }}
      card={card}
      topic={topic}
      isFromLearn={isFromLearn}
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
    /** Set where Home opened this phrase, or one before it, and the Scene of the day may end with it. */
    dayEnd?: DayEnd | undefined;
    /** Whether Home opened this phrase, or one before it, so that Next leads to the next one that is not done. */
    skipsDone?: boolean | undefined;
    /** Whether Learn opened this phrase, or one before it, so that the way back leads there. */
    fromLearn?: boolean | undefined;
  }
}

/**
 * The phrases beside this one in its Topic, or in Saved, as far as the learner may open them. A phrase that a
 * Word Set, "Find a word" or its simple phrase opened stands alone, because the way on leads back there. From
 * Home the way on passes over what is done, as on a desktop, and a swipe still stays in the order of the list.
 */
function useWalk(standsAlone: boolean): Walk {
  const { card } = phrase.useLoaderData();
  const { access: store, clock, content, places } = phrase.useRouteContext();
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
  const beyond = beside(1);
  const isHydrated = useHydrated();
  const isFromHome = useLocation({ select: ({ state }) => state.skipsDone === true });
  const done = doneIds(usePlaces(places));
  const skips = isHydrated && isFromHome && !standsAlone && list === undefined;
  const wayFrom = ({ id }: Pick<PhraseCard, "id">): WayOn | undefined => {
    if (!skips) return undefined;
    const rest = items.slice(items.findIndex((item) => item.id === id) + 1);
    const isNew = (item: (typeof items)[number]) =>
      !done.has(item.id) && phraseGate(item, access) === "open";
    return { nextId: rest.find(isNew)?.id };
  };
  const next = skips ? wayFrom(card)?.nextId : beyond;
  const { cardOf } = usePhraseCards(
    content,
    [...new Set([previous, beyond, next])].filter((id) => id !== undefined),
    clock,
  );
  return {
    neighbours: {
      previous: previous === undefined ? undefined : cardOf(previous),
      next: beyond === undefined ? undefined : cardOf(beyond),
    },
    nextId: next,
    following: next === undefined ? undefined : cardOf(next),
    wayFrom,
    place: at < 0 ? undefined : { at: at + 1, of: items.length },
  };
}

interface Walk extends Pick<
  PhraseCardScreenProps,
  "neighbours" | "nextId" | "following" | "place"
> {
  /** What Next leads to from a phrase, where it passes over what is done, or `undefined` elsewhere. */
  readonly wayFrom: (card: Pick<PhraseCard, "id">) => WayOn | undefined;
}

const phrase = getRouteApi("/phrases/$id");

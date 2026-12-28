import { useHighPoliteNote } from "../features/learner/high-polite-note.ts";
import { wordsOfPhrase } from "../features/words/phrase-words.ts";
import { phraseGate, type TopicPhrase } from "@streetthai/content";
import { Navigate, ScriptOnce, createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { ScreenFrame } from "../components/screen-frame.tsx";
import {
  ownMark,
  useOwnHint,
  useOwnMark,
  withoutName,
} from "../features/conversation/own-words.ts";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { PhrasePageOnPhone } from "../features/phrases/phrase-page-on-phone.tsx";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { PhrasesDesktop } from "../features/phrases/phrases-desktop.tsx";
import { useAtReplies } from "../features/phrases/use-at-replies.ts";
import { readListSearch } from "../features/saved/list-search.parse.ts";
import { openAnswerTo } from "../features/phrases/answers-to-questions.ts";
import { StageAnswer } from "../features/phrases/stage-answer.tsx";
import { listSearch, simpleSearch } from "../features/saved/list-search.ts";
import { useListName, useSetBehind, useSimpleBehind } from "../features/saved/use-list-name.ts";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { usePlaces } from "../features/topics/places.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { asTitle } from "../lib/as-title.ts";
import { pageTitle } from "../lib/page-title.ts";
import { isReloadOf, leaveLoadedPage } from "../lib/reloaded-page.ts";

export const Route = createFileRoute("/phrases/$id")({
  validateSearch: readListSearch,
  loader: async ({ params, location, context: { content } }) => {
    const id = content.currentId(params.id);
    if (id !== params.id) {
      throw redirect({
        to: "/phrases/$id",
        params: { id },
        search: readListSearch(location.search),
        replace: true,
      });
    }
    const card = await content.getPhrase(id);
    if (card === undefined) throw notFound();
    return { card };
  },
  head: ({ params, match }) => {
    const { phrases } = withoutName(match.context.content);
    const meaning = phrases.find(({ id }) => id === params.id)?.meaning;
    return pageTitle(meaning && asTitle(meaning));
  },
  component: PhrasePages,
});

function PhrasePages() {
  const { card } = Route.useLoaderData();
  const { access, content, db, stage, saved, firstSave, clock, listScroll } =
    Route.useRouteContext();
  useOwnMark(card);
  const mark = ownMark(card);
  const list = useListName();
  const { list: otherList, set, simple } = Route.useSearch();
  const isOpen = phraseGate(card, useAccess(access)) === "open";
  const onMeet = useRememberPlace(card, (otherList ?? set ?? simple) === undefined);
  return (
    <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
      <SavedProvider
        store={saved}
        firstSave={firstSave}
        clock={clock}
        items={content.phrases}
        list={list}
        phraseId={card.id}
        onFirstSave={() => listScroll.forget("phrases")}
      >
        {isOpen && <AskPoliteWord />}
        {mark !== undefined && <ScriptOnce>{mark}</ScriptOnce>}
        <ByWidth
          phone={<PhraseOnPhone onMeet={onMeet} />}
          desktop={<PhraseOnDesktop onMeet={onMeet} />}
        />
      </SavedProvider>
    </PhraseVoicesProvider>
  );
}

/**
 * An open phrase is the Learner's new place in its Topic, unless they came from another list or it is locked.
 * A reload opens nothing: whoever opened the phrase before it has it as their place already.
 * Call the returned function once they have met it, because only then it is done. There is none where the
 * phrase is no place.
 */
function useRememberPlace(card: TopicPhrase, isInTopic: boolean): (() => void) | undefined {
  const { access, places, stage } = Route.useRouteContext();
  const counts = phraseGate(card, useAccess(access)) === "open" && isInTopic;
  useEffect(() => {
    if (stage.homeVisit?.held?.phrase.id !== card.id) stage.homeVisit = undefined;
  }, [card, stage]);
  useEffect(() => {
    if (counts && !isReloadOf(`/phrases/${card.id}`)) places.open(card);
  }, [card, counts, places]);
  useEffect(() => leaveLoadedPage, [card.id]);
  return counts ? () => places.meet(card) : undefined;
}

interface PhrasePageProps {
  onMeet: (() => void) | undefined;
}

function PhraseOnPhone({ onMeet }: PhrasePageProps) {
  const { card } = Route.useLoaderData();
  const { access, content } = Route.useRouteContext();
  const { list } = useSavedHere();
  const simple = useSimpleBehind(content, card.id);
  const gate = phraseGate(card, useAccess(access));
  if (gate === "unknown") return <ScreenFrame slot="phrase-unknown">{null}</ScreenFrame>;
  if (gate === "locked") {
    const search = { phrase: card.id, ...listSearch(list), ...simpleSearch(simple) };
    return <Navigate to="/plans" search={search} replace />;
  }
  return <PhrasePageOnPhone onMeet={onMeet} />;
}

function PhraseOnDesktop({ onMeet }: PhrasePageProps) {
  const { card } = Route.useLoaderData();
  const {
    access: store,
    content,
    audio,
    conversationStore,
    focusReturn,
    places,
    slower,
    stage,
    meaningsSetting,
  } = Route.useRouteContext();
  const access = useAccess(store);
  const here = usePlaces(places);
  const topic = content.topics.find(({ id }) => id === card.topicId);
  const voices = usePhraseVoices();
  const saved = useSavedHere();
  const set = useSetBehind(content.wordSets);
  const simple = useSimpleBehind(content, card.id);
  const fuller = content.fullerVersion(card.id);
  const standsAlone = saved.list !== undefined || set !== undefined || simple !== undefined;
  const opensReplies = useAtReplies();
  const ownHint = useOwnHint();
  const whyHigh = useHighPoliteNote(card);
  if (phraseGate(card, access) === "locked") {
    const search = { phrase: card.id, ...listSearch(saved.list), ...simpleSearch(simple) };
    return <Navigate to="/plans" search={search} replace />;
  }
  if (topic === undefined) return null;
  return (
    <PhrasesDesktop
      topic={topic}
      places={here}
      card={card}
      access={access}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      meanings={meaningsSetting}
      onMeet={onMeet}
      focusReturn={focusReturn}
      startWithReply={opensReplies ? 0 : undefined}
      saved={saved}
      set={set}
      simple={simple}
      words={standsAlone ? undefined : wordsOfPhrase(content, card.id, ownHint(card.id))}
      hint={ownHint(card.id) ?? whyHigh(card)}
      answerTo={(question) => {
        const { occupation } = conversationStore.read();
        const answer = openAnswerTo(content, { occupation, access }, card.id, question);
        return answer && <StageAnswer key={question} answer={answer} voice={voices.voice} />;
      }}
      fuller={
        fuller && {
          id: fuller.id,
          meaning: fuller.meaning,
          gate: phraseGate(fuller, access),
          search: listSearch(saved.list, set),
        }
      }
    />
  );
}

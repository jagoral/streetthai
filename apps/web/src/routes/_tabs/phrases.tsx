import { phraseGate } from "@streetthai/content";
import { createFileRoute, useLocation } from "@tanstack/react-router";
import { useEffect, useLayoutEffect } from "react";
import { useAccess } from "../../billing/access-store.ts";
import { useListAccess, useTopicAccess } from "../../billing/last-access.ts";
import { hasAnswers } from "../../features/answer-drill/met-phrases.ts";
import { AskPoliteWord } from "../../features/learner/ask-polite-word.tsx";
import {
  useLearnerVoice,
  useLearnerVoiceChoice,
} from "../../features/learner/use-learner-voice.ts";
import { usePhraseCards } from "../../features/phrases/use-phrase-cards.ts";
import { useSavedRows } from "../../features/saved/use-saved.tsx";
import { topicOpenedLast } from "../../features/topics/next-phrase.ts";
import { emergencyPhrases } from "../../features/topics/emergency.ts";
import { usePlaces } from "../../features/topics/places.ts";
import { loadRowCards } from "../../features/topics/topic-cards.ts";
import { topicsList } from "../../features/topics/topic-words.ts";
import { TopicsDesktop } from "../../features/topics/topics-desktop.tsx";
import { TopicsTab } from "../../features/topics/topics-tab.tsx";
import { useFoundWordsSource } from "../../features/words/use-found-words-source.ts";
import { ByWidth } from "../../stage/by-width.tsx";
import { pageTitle } from "../../lib/page-title.ts";

export const Route = createFileRoute("/_tabs/phrases")({
  loader: ({ context: { content } }) =>
    loadRowCards(
      content,
      content.topics.slice(0, 1).map(({ bestKnown }) => bestKnown.id),
    ),
  head: () => pageTitle("Phrases"),
  component: PhrasesPage,
});

function PhrasesPage() {
  const { stage } = Route.useRouteContext();
  useEffect(() => {
    stage.findText.words = "";
  }, [stage]);
  return <ByWidth phone={<PhrasesOnPhone />} desktop={<PhrasesOnDesktop />} />;
}

function PhrasesOnPhone() {
  const { access, content, db, focusReturn, lastAccess, listScroll, places, saved } =
    Route.useRouteContext();
  useLayoutEffect(() => listScroll.follow("phrases"), [listScroll]);
  return (
    <TopicsTab
      topics={content.topics}
      voice={useLearnerVoice(db)}
      access={useListAccess(useAccess(access), lastAccess)}
      places={usePlaces(places)}
      focusReturn={focusReturn}
      savedCount={useSavedRows(saved, content.phrases)?.length}
      source={useFoundWordsSource()}
      sets={content.wordSets}
      hasPrices={content.priceCount > 0}
      hasAnswers={hasAnswers(content.phrases)}
    />
  );
}

/**
 * Opens the Topic that was open last, or the one the Learner is in, or the first. The way back to an earlier
 * visit shows the Topic of that visit again.
 */
function PhrasesOnDesktop() {
  const cards = Route.useLoaderData();
  const {
    access: store,
    audio,
    clock,
    content,
    db,
    focusReturn,
    lastAccess,
    places,
    saved,
    stage,
  } = Route.useRouteContext();
  const access = useAccess(store);
  const { voice, choose } = useLearnerVoiceChoice(db);
  const here = usePlaces(places);
  const topicOf = (id: string | undefined) => content.topics.find((topic) => topic.id === id);
  const visit = `${topicsList}@${useLocation({ select: ({ state }) => state.key })}`;
  const topic =
    topicOf(stage.lastOpen.get(visit)) ??
    topicOf(stage.lastOpen.get(topicsList)) ??
    topicOpenedLast(content.topics, here) ??
    content.topics[0];
  const shownId = topic?.id;
  useEffect(() => {
    if (shownId !== undefined) stage.lastOpen.set(visit, shownId);
  }, [shownId, stage, visit]);
  const best = topic?.bestKnown.id;
  const loads = topic !== undefined && phraseGate(topic, access) === "open";
  const loaded = usePhraseCards(content, loads ? [topic.bestKnown.id] : [], clock);
  return (
    <>
      <AskPoliteWord />
      <TopicsDesktop
        topics={content.topics}
        topic={topic}
        opensLast
        source={useFoundWordsSource()}
        emergency={topic === undefined ? [] : emergencyPhrases(topic, content.phrases)}
        sets={content.wordSets}
        hasPrices={content.priceCount > 0}
        hasAnswers={hasAnswers(content.phrases)}
        savedCount={useSavedRows(saved, content.phrases)?.length}
        listAccess={useListAccess(access, lastAccess)}
        access={useTopicAccess(access, lastAccess)}
        best={
          cards.find(({ id }) => id === best) ??
          (best === undefined ? undefined : loaded.cardOf(best))
        }
        cardOf={loaded.cardOf}
        cards={loaded}
        places={here}
        audio={audio}
        voice={voice}
        onVoiceChange={choose}
        onStart={places.start}
        memory={stage}
        focusReturn={focusReturn}
      />
    </>
  );
}

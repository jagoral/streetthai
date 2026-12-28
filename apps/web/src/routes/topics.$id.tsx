import { phraseGate } from "@streetthai/content";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo } from "react";
import { useAccess } from "../billing/access-store.ts";
import { useListAccess, useTopicAccess } from "../billing/last-access.ts";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import type { RowCard } from "../features/phrases/phrase-row.tsx";
import { usePhraseCards } from "../features/phrases/use-phrase-cards.ts";
import { useSavedRows } from "../features/saved/use-saved.tsx";
import { pricesTopic } from "../features/price-drill/prices-words.ts";
import { useEmergencyClips } from "../features/topics/use-emergency-clips.ts";
import { emergencyPhrases } from "../features/topics/emergency.ts";
import { packCard, unpackCard } from "../features/topics/packed-cards.ts";
import { useDayPart } from "../features/old-lines/use-day-part.ts";
import { learnNext, usePlaces } from "../features/topics/places.ts";
import { loadTopicCards, phraseIds } from "../features/topics/topic-cards.ts";
import { TopicScreen } from "../features/topics/topic-screen.tsx";
import { phrasesOf } from "../features/topics/topic-words.ts";
import { TopicsDesktop } from "../features/topics/topics-desktop.tsx";
import { useFoundWordsSource } from "../features/words/use-found-words-source.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/topics/$id")({
  loader: async ({ params, context }) => {
    const topic = context.content.topics.find(({ id }) => id === params.id);
    if (topic === undefined) throw notFound();
    return { cards: (await loadTopicCards(context, topic)).map(packCard) };
  },
  head: ({ params, match }) =>
    pageTitle(match.context.content.topics.find(({ id }) => id === params.id)?.title),
  component: TopicPage,
});

function TopicPage() {
  const { stage } = Route.useRouteContext();
  const { id } = Route.useParams();
  useEmergencyClips(id);
  useEffect(() => {
    if (stage.foundTopic === id) return;
    stage.foundTopic = undefined;
    stage.findText.words = "";
    stage.findText.phrases = "";
  }, [id, stage]);
  return (
    <>
      <AskPoliteWord />
      <ByWidth phone={<TopicOnPhone />} desktop={<TopicOnDesktop />} />
    </>
  );
}

function useTopic() {
  const { content } = Route.useRouteContext();
  const { id } = Route.useParams();
  const topic = content.topics.find((one) => one.id === id);
  if (topic === undefined) throw notFound();
  return topic;
}

/** The cards that came with the page. They stay the same objects, so a row draws again only when it changes. */
function useOwnCards(): readonly RowCard[] {
  const { cards } = Route.useLoaderData();
  return useMemo(() => cards.map(unpackCard), [cards]);
}

function TopicOnPhone() {
  const topic = useTopic();
  const cards = useOwnCards();
  const {
    access: store,
    audio,
    clock,
    content,
    db,
    focusReturn,
    lastAccess,
    listScroll,
    metDays,
    places,
    stage,
  } = Route.useRouteContext();
  const access = useAccess(store);
  const loads = topic.access === "pass" && phraseGate(topic, access) === "open";
  const emergency = emergencyPhrases(topic, content.phrases);
  const loaded = usePhraseCards(
    content,
    [...emergency.map(({ id }) => id), ...(loads ? phraseIds(topic) : [])],
    clock,
  );
  useLayoutEffect(() => listScroll.follow(phrasesOf(topic.id)), [listScroll, topic.id]);
  return (
    <TopicScreen
      key={topic.id}
      topic={topic}
      topics={content.topics}
      emergency={emergency}
      sets={content.wordSets.filter(({ topicId }) => topicId === topic.id)}
      hasPrices={topic.id === pricesTopic && content.priceCount > 0}
      cardOf={(id) => cards.find((card) => card.id === id) ?? loaded.cardOf(id)}
      cards={loaded}
      access={useTopicAccess(access, lastAccess)}
      places={usePlaces(places)}
      audio={audio}
      voice={useLearnerVoice(db)}
      focusReturn={focusReturn}
      memory={stage}
      dayPart={useDayPart(metDays, stage)}
      onStart={(phrase) => learnNext(places, phrase)}
      onBack={() => listScroll.returnTo("phrases")}
    />
  );
}

function TopicOnDesktop() {
  const topic = useTopic();
  const cards = useOwnCards();
  const {
    access: store,
    audio,
    clock,
    content,
    db,
    focusReturn,
    lastAccess,
    metDays,
    places,
    saved,
    stage,
  } = Route.useRouteContext();
  const access = useAccess(store);
  const voice = useLearnerVoice(db);
  const best = topic.bestKnown.id;
  const loads = topic.access === "pass" && phraseGate(topic, access) === "open";
  const loaded = usePhraseCards(content, loads ? [best] : [], clock);
  return (
    <TopicsDesktop
      topics={content.topics}
      topic={topic}
      source={useFoundWordsSource()}
      emergency={emergencyPhrases(topic, content.phrases)}
      sets={content.wordSets}
      hasPrices={content.priceCount > 0}
      savedCount={useSavedRows(saved, content.phrases)?.length}
      listAccess={useListAccess(access, lastAccess)}
      access={useTopicAccess(access, lastAccess)}
      best={cards.find(({ id }) => id === best) ?? loaded.cardOf(best)}
      cardOf={(id) => cards.find((card) => card.id === id) ?? loaded.cardOf(id)}
      cards={loaded}
      places={usePlaces(places)}
      audio={audio}
      voice={voice}
      dayPart={useDayPart(metDays, stage)}
      onStart={(phrase) => learnNext(places, phrase)}
      memory={stage}
      focusReturn={focusReturn}
    />
  );
}

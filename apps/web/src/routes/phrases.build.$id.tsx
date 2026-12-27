import { phraseGate } from "@streetthai/content";
import { Navigate, createFileRoute, notFound } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAccess } from "../billing/access-store.ts";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { readBuildUpSearch } from "../features/build-up/build-up-search.parse.ts";
import { BuildUpDesktop } from "../features/build-up/build-up-desktop.tsx";
import { BuildUpScreen } from "../features/build-up/build-up-screen.tsx";
import { PlaceMark } from "../features/steps/place-mark.tsx";
import { useBuildUpPage } from "../features/build-up/use-build-up-page.ts";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { buildUpKey, buildUpName, phrasesOf } from "../features/topics/topic-words.ts";
import { usePlaces } from "../features/topics/places.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { pageTitle } from "../lib/page-title.ts";

export const Route = createFileRoute("/phrases/build/$id")({
  validateSearch: readBuildUpSearch,
  loader: async ({ params, context: { content } }) => {
    const buildUp = await content.getBuildUp(params.id);
    if (buildUp === undefined) throw notFound();
    return { buildUp };
  },
  staleTime: Number.POSITIVE_INFINITY,
  head: ({ loaderData }) => pageTitle(loaderData && buildUpName(loaderData.buildUp.summary)),
  component: BuildUpPages,
});

/** A Build-up belongs to the Topic of its last phrase. Behind the lock of that Topic nothing of it opens. */
function BuildUpPages() {
  const { buildUp } = Route.useLoaderData();
  const { access, content, db, stage, saved, firstSave, clock, listScroll } =
    Route.useRouteContext();
  const { card, summary } = buildUp;
  const learner = useLearnerVoiceChoice(db);
  const gate = phraseGate(summary, useAccess(access));
  if (gate === "locked") {
    return <Navigate to="/plans" search={{ topic: summary.topicId }} replace />;
  }
  return (
    <PhraseVoicesProvider learner={learner} memory={stage}>
      <SavedProvider
        store={saved}
        firstSave={firstSave}
        clock={clock}
        items={content.phrases}
        list={undefined}
        phraseId={card.id}
        onFirstSave={() => listScroll.forget("phrases")}
      >
        {gate === "open" && <AskPoliteWord />}
        <PlaceMark />
        <ByWidth
          phone={
            gate === "unknown" ? (
              <ScreenFrame slot="build-up-unknown">{null}</ScreenFrame>
            ) : (
              <BuildUpOnPhone />
            )
          }
          desktop={<BuildUpOnDesktop />}
        />
      </SavedProvider>
    </PhraseVoicesProvider>
  );
}

function BuildUpOnPhone() {
  const { buildUp } = Route.useLoaderData();
  const { audio, focusReturn, listScroll, slower, stage } = Route.useRouteContext();
  const isFromPhrase = Route.useSearch().from === "phrase";
  const voices = usePhraseVoices();
  const { save } = useSavedHere();
  const { topic, following, key, opensAt, opensWithReply, keepStep, goOn } = useBuildUpPage();
  const { summary } = buildUp;
  useEffect(() => {
    if (!isFromPhrase) focusReturn.follow(phrasesOf(summary.topicId), buildUpKey(summary));
  }, [focusReturn, isFromPhrase, summary]);
  if (topic === undefined) return null;
  return (
    <BuildUpScreen
      key={key}
      buildUp={buildUp}
      topic={topic}
      following={following}
      audio={audio}
      slower={slower}
      voices={voices}
      memory={stage}
      opensWithReply={opensWithReply}
      save={save}
      isSettled={opensAt !== undefined}
      {...(opensAt === undefined ? {} : { opensAt, onStep: keepStep })}
      isFromPhrase={isFromPhrase}
      onDone={() => {
        if (following === undefined) listScroll.returnTo(phrasesOf(topic.id));
        focusReturn.forget(summary.phrase.id);
        goOn();
      }}
      onBack={() => {
        if (!isFromPhrase) listScroll.returnTo(phrasesOf(topic.id));
      }}
    />
  );
}

function BuildUpOnDesktop() {
  const { buildUp } = Route.useLoaderData();
  const { access, audio, focusReturn, places, slower, stage } = Route.useRouteContext();
  const here = usePlaces(places);
  const voices = usePhraseVoices();
  const { save } = useSavedHere();
  const { topic, following, key, opensAt, opensWithReply, keepStep, goOn } = useBuildUpPage();
  const known = useAccess(access);
  if (topic === undefined) return null;
  return (
    <BuildUpDesktop
      key={key}
      buildUp={buildUp}
      topic={topic}
      following={following}
      places={here}
      access={known}
      memory={stage}
      focusReturn={focusReturn}
      audio={audio}
      slower={slower}
      voices={voices}
      save={save}
      startWithReply={opensWithReply ? 0 : undefined}
      isSettled={opensAt !== undefined}
      {...(opensAt === undefined ? {} : { opensAt, onStep: keepStep })}
      onDone={goOn}
    />
  );
}

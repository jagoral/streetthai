import { phraseGate } from "@streetthai/content";
import { Navigate, Outlet, createFileRoute, notFound, useLocation } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { ScreenFrame } from "../components/screen-frame.tsx";
import { BuildUpDesktop } from "../features/build-up/build-up-desktop.tsx";
import { StepMark } from "../features/build-up/step-mark.tsx";
import { useBuildUpPage } from "../features/build-up/use-build-up-page.ts";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { SavedProvider, useSavedHere } from "../features/saved/use-saved.tsx";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/phrases/build/$id")({
  loader: async ({ params, context: { content } }) => {
    const buildUp = await content.getBuildUp(params.id);
    if (buildUp === undefined) throw notFound();
    return { buildUp };
  },
  staleTime: Number.POSITIVE_INFINITY,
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
        <StepMark />
        <ByWidth
          phone={
            gate === "unknown" ? (
              <ScreenFrame slot="build-up-unknown">{null}</ScreenFrame>
            ) : (
              <Outlet />
            )
          }
          desktop={<BuildUpOnDesktop />}
        />
      </SavedProvider>
    </PhraseVoicesProvider>
  );
}

/** The replies have no page of their own here: their address opens the last step with the first reply large. */
function BuildUpOnDesktop() {
  const { buildUp } = Route.useLoaderData();
  const { access, audio, slower, stage } = Route.useRouteContext();
  const voices = usePhraseVoices();
  const { save } = useSavedHere();
  const { topic, key, opensAt, keepStep, openScene } = useBuildUpPage({ showsReplies: true });
  const opensReplies = useLocation({ select: ({ pathname }) => pathname.endsWith("/replies") });
  const known = useAccess(access);
  if (topic === undefined) return null;
  return (
    <BuildUpDesktop
      key={key}
      buildUp={buildUp}
      topic={topic}
      access={known}
      memory={stage}
      audio={audio}
      slower={slower}
      voices={voices}
      save={save}
      startWithReply={opensReplies ? 0 : undefined}
      isSettled={opensAt !== undefined}
      {...(opensAt === undefined ? {} : { opensAt, onStep: keepStep })}
      onDone={openScene}
    />
  );
}

import { Navigate, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { useAwaitsPaidAccess } from "../billing/last-access.ts";
import { useNextOnHome } from "../features/home/use-next-on-home.ts";
import { AskPoliteWord } from "../features/learner/ask-polite-word.tsx";
import { useLearnerVoiceChoice } from "../features/learner/use-learner-voice.ts";
import { endOfDay } from "../features/old-lines/day-done.ts";
import { earlierTitle, finishName, nameOfNext } from "../features/old-lines/names.ts";
import { EmptyScreen, OldPhraseScreen } from "../features/old-lines/old-phrase-screen.tsx";
import { useOldPhrases } from "../features/old-lines/use-old-phrases.ts";
import { PhraseVoicesProvider, usePhraseVoices } from "../features/phrases/phrase-voices.tsx";
import { pageTitle } from "../lib/page-title.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/earlier")({
  ssr: false,
  head: () => pageTitle(earlierTitle),
  component: EarlierPage,
});

/** The phrases from earlier days on a phone. On a desktop they stand on Home itself. */
function EarlierPage() {
  const { db, stage } = Route.useRouteContext();
  return (
    <PhraseVoicesProvider learner={useLearnerVoiceChoice(db)} memory={stage}>
      <ByWidth phone={<EarlierOnPhone />} desktop={<Navigate to="/" replace />} />
    </PhraseVoicesProvider>
  );
}

function EarlierOnPhone() {
  const {
    content,
    places,
    metDays,
    clock,
    audio,
    slower,
    meaningsSetting,
    saved,
    firstSave,
    listScroll,
    stage,
    ...context
  } = Route.useRouteContext();
  const access = useAccess(context.access);
  const navigate = useNavigate();
  const source = {
    content,
    places,
    hasPaidAccess: access?.hasPaidAccess,
    isWaiting: useAwaitsPaidAccess(access, context.lastAccess, clock),
  };
  const old = useOldPhrases({ ...source, metDays }, stage);
  const { next } = useNextOnHome(source);
  const voices = usePhraseVoices();
  if (!old.isKnown) return <EmptyScreen />;
  if (old.at === undefined) return <Navigate to="/" replace />;
  return (
    <>
      <OldPhraseScreen
        old={old}
        content={content}
        clock={clock}
        audio={audio}
        slower={slower}
        voices={voices}
        meanings={meaningsSetting}
        saving={{
          store: saved,
          firstSave,
          onFirstSave: () => listScroll.forget("phrases"),
        }}
        after={old.isAfter ? finishName : nameOfNext(next)}
        onEnd={() => {
          old.leave();
          const dayEnd = endOfDay({ ...source, metDays, places: places.read() });
          if (old.isAfter || next === undefined) {
            void navigate({ to: "/", replace: true });
            return;
          }
          const params = { id: next.phrase.id };
          void navigate({
            to: "/phrases/$id",
            params,
            state: { dayEnd, skipsDone: !next.isRepeat, fromLearn: true },
            replace: true,
          });
        }}
      />
      <AskPoliteWord />
    </>
  );
}

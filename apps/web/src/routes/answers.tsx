import { createFileRoute } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { AnswerDrill } from "../features/answer-drill/answer-drill.tsx";
import { useAnswerSource } from "../features/answer-drill/use-answer-source.ts";
import { useLearnerVoice } from "../features/learner/use-learner-voice.ts";
import { pricesBack } from "../features/price-drill/prices-search.ts";
import { ByWidth } from "../stage/by-width.tsx";
import { answersTitle } from "../features/answer-drill/answers-words.ts";
import { pageTitle } from "../lib/page-title.ts";
import { backToTry } from "../lib/try-page.ts";

export const Route = createFileRoute("/answers")({
  head: () => pageTitle(answersTitle),
  component: AnswersPage,
});

function AnswersPage() {
  const { access, audio, content, db, listScroll, missedAnswers, places, stage } =
    Route.useRouteContext();
  const source = useAnswerSource({ content, places, access: useAccess(access) });
  const link = pricesBack({});
  const shared = {
    source,
    ownVoice: useLearnerVoice(db),
    random,
    audio,
    memory: stage,
    missed: missedAnswers,
  };
  return (
    <ByWidth
      phone={
        <AnswerDrill
          {...shared}
          exit={{ link, onLeave: () => backToTry() || listScroll.returnTo("phrases") }}
        />
      }
      desktop={
        <AnswerDrill
          {...shared}
          exit={{
            link,
            onLeave: (by) => backToTry() || (stage.leftList = { name: "answers", by }),
          }}
          onStage
        />
      }
    />
  );
}

const random = () => Math.random();

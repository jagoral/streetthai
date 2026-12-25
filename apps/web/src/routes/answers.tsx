import { createFileRoute } from "@tanstack/react-router";
import { useAccess } from "../billing/access-store.ts";
import { AnswerDrill } from "../features/answer-drill/answer-drill.tsx";
import { useAnswerSource } from "../features/answer-drill/use-answer-source.ts";
import { pricesBack } from "../features/price-drill/prices-search.ts";
import { useTitleFocusAfter } from "../lib/title-focus.ts";
import { ByWidth } from "../stage/by-width.tsx";

export const Route = createFileRoute("/answers")({ component: AnswersPage });

function AnswersPage() {
  const { access, audio, content, listScroll, missedAnswers, places, stage } =
    Route.useRouteContext();
  const source = useAnswerSource({ content, places, access: useAccess(access) });
  useTitleFocusAfter();
  const link = pricesBack({});
  const shared = { source, random, audio, memory: stage, missed: missedAnswers };
  return (
    <ByWidth
      phone={
        <AnswerDrill {...shared} exit={{ link, onLeave: () => listScroll.returnTo("phrases") }} />
      }
      desktop={
        <AnswerDrill
          {...shared}
          exit={{ link, onLeave: (by) => (stage.leftList = { name: "answers", by }) }}
          onStage
        />
      }
    />
  );
}

const random = () => Math.random();

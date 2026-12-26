import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import type { TopicSummary } from "@streetthai/content";
import { useAtReplies } from "../phrases/use-at-replies.ts";
import { useOpenStep, type OpenStep } from "../steps/use-open-step.ts";
import { phraseAfterBuildUp } from "../topics/next-phrase.ts";
import { usePlaces } from "../topics/places.ts";

export interface BuildUpPage {
  /** `undefined` when the content no longer has it. */
  readonly topic: TopicSummary | undefined;
  /** Changes when the screen has to start again at `opensAt`. */
  readonly key: string;
  /** The step that the address asks for, and `undefined` in the page from the server, which cannot read it. */
  readonly opensAt: OpenStep | undefined;
  /** Whether the address is the one of the replies. */
  readonly opensWithReply: boolean;
  /** The English of the phrase that Next opens after the last step, or `undefined` when none is new. */
  readonly following: string | undefined;
  /** Keeps the open step in the address, without a new entry in the history. With the last one its phrase counts as opened. */
  readonly keepStep: (step: number) => void;
  /** Opens the phrase that follows, or the Topic when none does. */
  readonly goOn: () => void;
}

/**
 * What the phone and the desktop page of a Build-up share: the address, and the way on. The address of the
 * replies opens the last step with the first reply large, and becomes the address of that step.
 */
export function useBuildUpPage(): BuildUpPage {
  const { buildUp } = pages.useLoaderData();
  const { content, places } = pages.useRouteContext();
  const navigate = useNavigate();
  const { summary, steps } = buildUp;
  const path = `/phrases/build/${summary.id}`;
  const { opensAt, key, keep } = useOpenStep({
    path,
    lastPath: `${path}/replies`,
    steps: steps.length,
  });
  const opensWithReply = useAtReplies();
  const topic = content.topics.find(({ id }) => id === summary.topicId);
  const here = usePlaces(places);
  const next = topic && phraseAfterBuildUp(topic, summary.phrase, here);

  const { phrase } = summary;
  const keepStep = useCallback(
    (step: number) => {
      if (step === steps.length - 1) places.build(phrase);
      const hash = step === 0 ? "" : `${step + 1}`;
      if (!keep(hash)) return;
      void navigate({
        to: "/phrases/build/$id",
        params: { id: summary.id },
        search: true,
        hash,
        replace: true,
        resetScroll: false,
        hashScrollIntoView: false,
      });
    },
    [keep, navigate, phrase, places, steps.length, summary.id],
  );

  return {
    topic,
    key,
    opensAt,
    opensWithReply,
    following: next?.meaning,
    keepStep,
    goOn() {
      if (next === undefined) {
        void navigate({
          to: "/topics/$id",
          params: { id: summary.topicId },
          resetScroll: false,
        });
        return;
      }
      void navigate({ to: "/phrases/$id", params: { id: next.id } });
    },
  };
}

const pages = getRouteApi("/phrases/build/$id");

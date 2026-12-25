import { getRouteApi, useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import type { TopicSummary } from "@streetthai/content";
import { useAtReplies } from "../phrases/use-at-replies.ts";
import { useOpenStep, type OpenStep } from "../steps/use-open-step.ts";
import { startOfScene } from "../topics/next-phrase.ts";

export interface BuildUpPage {
  /** `undefined` when the content no longer has it. */
  readonly topic: TopicSummary | undefined;
  /** Changes when the screen has to start again at `opensAt`. */
  readonly key: string;
  /** The step that the address asks for, and `undefined` in the page from the server, which cannot read it. */
  readonly opensAt: OpenStep | undefined;
  /** Whether the address is the one of the replies. */
  readonly opensWithReply: boolean;
  /** The name of the Scene that the Build-up belongs to. */
  readonly sceneTitle: string | undefined;
  /** Keeps the open step in the address, without a new entry in the history. */
  readonly keepStep: (step: number) => void;
  /** Opens the Scene that the Build-up belongs to, at the Learner's place in it. */
  readonly openScene: () => void;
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
  const scene = topic?.scenes.find(({ buildUps }) => buildUps.some(({ id }) => id === summary.id));

  const keepStep = useCallback(
    (step: number) => {
      const hash = step === 0 ? "" : `${step + 1}`;
      if (!keep(hash)) return;
      void navigate({
        to: "/phrases/build/$id",
        params: { id: summary.id },
        hash,
        replace: true,
        resetScroll: false,
        hashScrollIntoView: false,
      });
    },
    [keep, navigate, summary.id],
  );

  return {
    topic,
    key,
    opensAt,
    opensWithReply,
    sceneTitle: scene?.title,
    keepStep,
    openScene() {
      const phrase = topic && scene && startOfScene(scene, places.read());
      if (phrase === undefined) return;
      void navigate({ to: "/phrases/$id", params: { id: phrase.id } });
    },
  };
}

const pages = getRouteApi("/phrases/build/$id");

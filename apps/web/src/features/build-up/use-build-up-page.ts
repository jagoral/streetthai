import {
  getRouteApi,
  useHydrated,
  useLocation,
  useNavigate,
  useRouter,
} from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { TopicSummary } from "@streetthai/content";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { startOfScene } from "../topics/next-phrase.ts";
import type { OpenStep } from "./build-up-screen.tsx";

export interface BuildUpPage {
  /** `undefined` when the content no longer has it. */
  readonly topic: TopicSummary | undefined;
  /** Changes when the screen has to start again at `opensAt`. */
  readonly key: string;
  /** The step that the address asks for, and `undefined` in the page from the server, which cannot read it. */
  readonly opensAt: OpenStep | undefined;
  /** Keeps the open step in the address, without a new entry in the history. */
  readonly keepStep: (step: number) => void;
  /** Opens the Scene that the Build-up belongs to, at the Learner's place in it. */
  readonly openScene: () => void;
}

export interface BuildUpPageOptions {
  /** Whether this page also shows the address of the replies, as the desktop does. */
  showsReplies: boolean;
}

/** What the phone and the desktop page of a Build-up share: the address, and the way on. */
export function useBuildUpPage({ showsReplies }: BuildUpPageOptions): BuildUpPage {
  const { buildUp } = pages.useLoaderData();
  const { content, places, stage } = pages.useRouteContext();
  const navigate = useNavigate();
  const { summary, steps } = buildUp;
  const { opensAt, key, keep } = useOpenStep({
    id: summary.id,
    steps: steps.length,
    memory: stage,
    showsReplies,
  });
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
    keepStep,
    openScene() {
      const phrase = topic && scene && startOfScene(scene, places.read().opened[topic.id]);
      if (phrase === undefined) return;
      void navigate({ to: "/phrases/$id", params: { id: phrase.id } });
    },
  };
}

interface OpenAddress {
  readonly id: string;
  readonly at: OpenStep;
  /** Counts the times that somebody else than this page changed the step in the address. */
  readonly visit: number;
}

interface UsedStepOptions extends BuildUpPageOptions {
  readonly id: string;
  readonly steps: number;
  readonly memory: StageMemory;
}

interface UsedStep {
  readonly opensAt: OpenStep | undefined;
  readonly key: string;
  /** Notes that the page itself puts this step into the address, and returns whether it has to. */
  readonly keep: (hash: string) => boolean;
}

/**
 * Reads the step from the address, and again when another Build-up opens or somebody changes the step there.
 * A number that no step has leads to the nearest one, and the replies to the last. The page stays while the
 * next one loads, and the address is already the next one's then, so only its own addresses count.
 */
function useOpenStep({ id, steps, memory, showsReplies }: UsedStepOptions): UsedStep {
  const isHydrated = useHydrated();
  const { history } = useRouter();
  const ownAddress = useCallback(
    ({ pathname, hash }: Address) => {
      const path = pathname.replace(/\/$/, "");
      const own = `/phrases/build/${id}`;
      const isOwn = path === own || (showsReplies && path === `${own}/replies`);
      return isOwn ? `${path}#${hash.replace(/^#/, "")}` : undefined;
    },
    [id, showsReplies],
  );
  const address = useLocation({ select: ownAddress });
  const seen = useRef({ id, address });
  const kept = useRef<string | undefined>(undefined);
  const read = (visit: number): OpenAddress => ({ id, at: readStep(), visit });
  const [opened, setOpened] = useState(() => (isHydrated ? read(0) : undefined));
  const current = opened === undefined || opened.id === id ? opened : read(0);
  if (current !== opened) setOpened(current);

  function readStep(): OpenStep {
    const { hash: asked, pathname } = history.location;
    if (pathname.endsWith("/replies")) return { step: steps - 1, isHeard: true };
    const step = Math.min(steps, Math.max(1, Number.parseInt(asked.slice(1), 10) || 1)) - 1;
    return { step, isHeard: memory.repliesOf === id && step === steps - 1 };
  }

  useLayoutEffect(() => {
    if (opened === undefined) setOpened(read(0));
  }, [opened]);
  useEffect(() => {
    if (address === undefined) return;
    const { current: last } = seen;
    if (last.id === id && last.address === address) return;
    seen.current = { id, address };
    if (last.id === id && kept.current !== ownAddress(history.location))
      setOpened((before) => before && read(before.visit + 1));
  }, [address, history, id, ownAddress]);
  useEffect(() => {
    memory.repliesOf = undefined;
  }, [memory]);

  return {
    opensAt: current?.at,
    key: current === undefined ? "page" : `${id} ${current.visit}`,
    keep: useCallback(
      (hash: string) => {
        const now = ownAddress(history.location);
        if (now === undefined) return false;
        kept.current = `/phrases/build/${id}#${hash}`;
        return kept.current !== now;
      },
      [history, id, ownAddress],
    ),
  };
}

interface Address {
  readonly pathname: string;
  readonly hash: string;
}

const pages = getRouteApi("/phrases/build/$id");

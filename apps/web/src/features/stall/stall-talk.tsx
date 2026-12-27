import type { StallTalk as Talk, Voice } from "@streetthai/content";
import { useCallback, useReducer, useState, type Dispatch } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Random } from "../../lib/shuffled.ts";
import { browserMotion, type RideMotion } from "../../ride/ride-motion.ts";
import { FindPage } from "./find-page.tsx";
import { ListenPage } from "./listen-page.tsx";
import { PaidPage } from "./paid-page.tsx";
import { PricesPage } from "./prices-page.tsx";
import { ReplyPage } from "./reply-page.tsx";
import { SayPage } from "./say-page.tsx";
import { planVisit, priceOf, type StallPlan } from "./stall-plan.ts";
import {
  stallRun,
  startStall,
  type StallEvent,
  type StallPage,
  type StallRun,
} from "./stall-run.ts";
import type { StallVisits } from "./stall-visits.ts";

export interface StallTalkProps {
  talk: Talk;
  /** The ids of the phrases that the Learner met. */
  met: ReadonlySet<string>;
  /** The id of the country that the Learner chose in the first conversation. */
  countryId?: string | undefined;
  /** Keeps the last talk, so that the next one differs from it. */
  visits: StallVisits;
  /** The voice of the Learner. The seller has the other one. */
  voice: Voice;
  random: Random;
  audio: AudioPlayer;
  isWide: boolean;
  onLeave: () => void;
  motion?: RideMotion | undefined;
}

/** What each page of the talk needs. */
export interface StallPageProps {
  talk: Talk;
  plan: StallPlan;
  run: StallRun;
  send: Dispatch<StallEvent>;
  voice: Voice;
  audio: AudioPlayer;
  motion: RideMotion;
  isWide: boolean;
  onLeave: () => void;
}

/**
 * The talk at the drinks stall. The Learner orders a drink and decides what else to say. The seller answers that,
 * comes back to it at the end, and the Learner understands them by ear. Mount it in the browser only, because every talk is another
 * one.
 */
export function StallTalk({ talk, met, countryId, visits, random, ...page }: StallTalkProps) {
  const planNext = () => planVisit({ talk, met, last: visits.last(), countryId, random });
  const [visit, setVisit] = useState(() => ({ number: 0, plan: planNext() }));
  return (
    <OneVisit
      key={visit.number}
      {...page}
      talk={talk}
      plan={visit.plan}
      visits={visits}
      onAgain={() => setVisit({ number: visit.number + 1, plan: planNext() })}
    />
  );
}

interface OneVisitProps extends Pick<
  StallTalkProps,
  "talk" | "visits" | "voice" | "audio" | "isWide" | "onLeave" | "motion"
> {
  plan: StallPlan;
  onAgain: () => void;
}

function OneVisit({ plan, visits, onAgain, motion = browserMotion, ...shared }: OneVisitProps) {
  const [run, change] = useReducer(
    (last: StallRun, event: StallEvent) => stallRun(plan, last, event),
    plan,
    startStall,
  );
  const send = useCallback(
    (event: StallEvent) => {
      if (event.type === "said-line" && run.way !== undefined && run.way.next === undefined)
        visits.finished({
          visits: plan.visits,
          drink: run.story.drink?.name ?? "",
          baht: priceOf(plan, run.story).baht,
          said: [
            ...new Set([
              ...(visits.last()?.said ?? []),
              ...[...run.said, run.way.own].map(({ id }) => id),
            ]),
          ],
        });
      change(event);
    },
    [plan, run, visits],
  );
  const Page = pages[run.page];
  return (
    <Page
      key={run.opened}
      {...shared}
      plan={plan}
      run={run}
      send={send}
      motion={motion}
      onAgain={onAgain}
    />
  );
}

const pages: Record<
  StallPage,
  (props: StallPageProps & { onAgain: () => void }) => React.ReactNode
> = {
  prices: PricesPage,
  find: FindPage,
  say: SayPage,
  listen: ListenPage,
  reply: ReplyPage,
  paid: PaidPage,
};

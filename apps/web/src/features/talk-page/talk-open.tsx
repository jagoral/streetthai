import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
import { useOwnHash, useWayBack, type WayBack } from "../../lib/came-from.tsx";
import { LearnerLinesProvider } from "../lines/use-learner-lines.tsx";
import { where } from "../three-places/where.ts";
import { talkChange } from "../today/talk-change.ts";
import { TalkPage, type LeftHow } from "./talk-page.tsx";
import { useTalkSource } from "./use-talk-source.ts";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** Three sounds of the talk that leads back to *Today* did not come. */
    isSoundMissing?: boolean;
  }
}

/**
 * The talk of the person who uses this browser, or a whole one again with its name behind the `#`. It takes its own step
 * in the history back, so Back never opens it.
 */
export function TalkOpen() {
  return (
    <LearnerLinesProvider>
      <OwnTalk />
    </LearnerLinesProvider>
  );
}

function OwnTalk() {
  const navigate = useNavigate();
  const talkAgain = useOwnHash() || undefined;
  const { link: back } = useWayBack(toToday);
  const leave = useCallback(
    ({ isSoundMissing, toToday: wantsToday }: LeftHow) => {
      const way =
        talkAgain === undefined || wantsToday
          ? { ...toToday.link, state: { isSoundMissing } }
          : back;
      void navigate({ ...way, replace: true, viewTransition: talkChange });
    },
    [back, navigate, talkAgain],
  );
  return <TalkPage key={talkAgain} {...useTalkSource()} talkAgain={talkAgain} onLeave={leave} />;
}

const toToday: WayBack = { name: "Today", link: { to: where.today } };

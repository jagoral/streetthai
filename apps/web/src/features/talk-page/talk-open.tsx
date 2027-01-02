import { useNavigate } from "@tanstack/react-router";
import { useCallback } from "react";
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

/** The talk of the person who uses this browser. It takes its own step in the history back, so Back never opens it. */
export function TalkOpen() {
  const navigate = useNavigate();
  const leave = useCallback(
    ({ isSoundMissing }: LeftHow) =>
      void navigate({
        to: where.today,
        replace: true,
        state: { isSoundMissing },
        viewTransition: talkChange,
      }),
    [navigate],
  );
  return <TalkPage {...useTalkSource()} onLeave={leave} />;
}

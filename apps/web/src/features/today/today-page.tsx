import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useTalk, type TalkSource } from "../talk-page/use-talk.ts";
import { where } from "../three-places/where.ts";
import { talkChange } from "./talk-change.ts";
import { lookOf } from "./today-look.ts";
import type { TodayButton } from "./today-state.ts";
import { TodayView } from "./today-view.tsx";
import { wallAtFirst } from "./wall-at-first.ts";

export interface TodayPageProps extends TalkSource {
  /** Three sounds of the last talk did not come. */
  isSoundMissing: boolean;
}

/** *Today*, with what the talks and the diary of this phone know. */
export function TodayPage({ isSoundMissing, ...source }: TodayPageProps) {
  const talk = useTalk(source);
  const navigate = useNavigate();
  const router = useRouter();
  useEffect(() => void router.preloadRoute({ to: where.talk }), [router]);
  const { diary, length } = source.dailyTalk;
  const minutes = useSyncExternalStore(length.subscribe, length.read, length.read);
  const { entries } = useSyncExternalStore(diary.subscribe, diary.read, diary.read);
  const look = useMemo(
    () => talk && lookOf(talk, { length: minutes, entries }),
    [entries, minutes, talk],
  );
  const start = useCallback(
    ({ minutes: chosen, how, keepsLength }: TodayButton) => {
      if (keepsLength) length.keep(chosen);
      talk?.begin(chosen, how, () => {
        void navigate({ to: where.talk, viewTransition: talkChange });
      });
    },
    [length, navigate, talk],
  );
  return (
    <TodayView
      {...(look ?? wallAtFirst)}
      entries={entries}
      isSoundMissing={isSoundMissing}
      onStart={start}
    />
  );
}

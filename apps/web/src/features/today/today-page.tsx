import { useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { useTalk, type TalkSource } from "../talk-page/use-talk.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";
import { useDiaryNow } from "../days/use-diary.ts";
import { Place } from "../daily-talk/place.tsx";
import { where } from "../three-places/where.ts";
import { ErrandCard } from "./errand-card.tsx";
import { HeldToday, KeptThing, ToldToday } from "./today-kept.tsx";
import { GeckoAtFirst } from "./gecko-at-first.tsx";
import { talkChange } from "./talk-change.ts";
import { FirstDoneList } from "./first-done.tsx";
import { useFirstNow } from "./use-first-now.ts";
import { WhereIsEverything } from "./where-is-everything.tsx";
import { lookOf } from "./today-look.ts";
import type { TodayButton } from "./today-state.ts";
import { TodayView, type TodayViewProps } from "./today-view.tsx";

export interface TodayPageProps extends TalkSource, Pick<TodayViewProps, "early"> {
  /** Three sounds of the last talk did not come. */
  isSoundMissing: boolean;
}

/** *Today*, with what the talks and the diary of this phone know. */
export function TodayPage({ isSoundMissing, early, ...source }: TodayPageProps) {
  const talk = useTalk(source);
  const navigate = useNavigate();
  const router = useRouter();
  useEffect(() => void router.preloadRoute({ to: where.talk }), [router]);
  const { diary, length } = source.dailyTalk;
  const minutes = useSyncExternalStore(length.subscribe, length.read, length.read);
  const entries = useDiaryNow(diary)?.entries ?? nothingTold;
  const first = useFirstNow(source.dailyTalk, source.saved.length);
  const look = useMemo(
    () => talk && lookOf(talk, { length: minutes, entries, first }),
    [entries, first, minutes, talk],
  );
  const start = useCallback(
    ({ minutes: chosen, how, keepsLength, goesTo }: TodayButton) => {
      if (goesTo === "first visit") {
        void navigate({ to: where.start, viewTransition: talkChange });
        return;
      }
      if (keepsLength) length.keep(chosen);
      talk?.begin(chosen, how, () => {
        void navigate({ to: where.talk, viewTransition: talkChange });
      });
    },
    [length, navigate, talk],
  );
  const { told, held, errand, firstDone, saysWhere } = look?.shown ?? {};
  const banana =
    firstDone && entries.find(({ day, kind }) => kind === "day" && day === first.visit?.day);
  return (
    <TodayView
      shown={look?.shown}
      picture={
        look === undefined ? (
          <GeckoAtFirst />
        ) : (
          <Place picture={look.picture} view={look.view} isMovable />
        )
      }
      onPicture={banana && <KeptThing entry={banana} entries={entries} />}
      ground={look?.ground}
      held={
        <>
          {held !== undefined && <HeldToday held={held} entries={entries} />}
          {saysWhere && <WhereIsEverything saved={source.saved.length} />}
          {firstDone !== undefined && (
            <FirstDoneList
              done={firstDone}
              soup={first.visit?.soup ?? "spicy"}
              voice={source.voice}
            />
          )}
        </>
      }
      kept={
        <>
          {errand !== undefined && <ErrandCard {...errand} />}
          {told !== undefined && <ToldToday told={told} entries={entries} />}
        </>
      }
      isSoundMissing={isSoundMissing}
      recordingsAhead={talk?.recordingsAhead}
      onStart={start}
      early={early}
    />
  );
}

const nothingTold: readonly DiaryEntry[] = [];

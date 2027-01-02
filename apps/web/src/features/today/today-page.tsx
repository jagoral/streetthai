import { useNavigate, useRouter } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react";
import { useTalk, type TalkSource } from "../talk-page/use-talk.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";
import { useDiaryNow } from "../days/use-diary.ts";
import type { GeckoInTroubleProps } from "../acts/gecko-in-trouble.tsx";
import { Place, type PlacePicture } from "../daily-talk/place.tsx";
import type { PlaceView } from "../daily-talk/place-view.ts";
import { browserClock, type TalkClock } from "../daily-talk/talk-clock.ts";
import { where } from "../three-places/where.ts";
import { ErrandCard } from "./errand-card.tsx";
import { HeldToday, ToldToday } from "./today-kept.tsx";
import { GeckoAtFirst } from "./gecko-at-first.tsx";
import { talkChange } from "./talk-change.ts";
import { lookOf, tellsOfTrouble } from "./today-look.ts";
import type { Trouble } from "../acts/gecko-trouble.ts";
import type { TodayButton } from "./today-state.ts";
import { TodayView, type TodayViewProps } from "./today-view.tsx";

export interface TodayPageProps extends TalkSource, Pick<TodayViewProps, "early"> {
  /** Three sounds of the last talk did not come. */
  isSoundMissing: boolean;
  clock?: TalkClock;
}

/** *Today*, with what the talks and the diary of this phone know. */
export function TodayPage({
  isSoundMissing,
  early,
  clock = browserClock,
  ...source
}: TodayPageProps) {
  const talk = useTalk(source);
  const navigate = useNavigate();
  const router = useRouter();
  useEffect(() => void router.preloadRoute({ to: where.talk }), [router]);
  const { diary, length } = source.dailyTalk;
  const minutes = useSyncExternalStore(length.subscribe, length.read, length.read);
  const entries = useDiaryNow(diary)?.entries ?? nothingTold;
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
  const { told, held, errand } = look?.shown ?? {};
  return (
    <TodayView
      shown={look?.shown}
      picture={
        look === undefined ? (
          <GeckoAtFirst />
        ) : (
          <TodayPlace
            key={look.trouble}
            picture={look.picture}
            view={look.view}
            trouble={look.trouble}
            clock={clock}
          />
        )
      }
      ground={look?.ground}
      held={held !== undefined && <HeldToday held={held} entries={entries} />}
      kept={
        <>
          {errand !== undefined && <ErrandCard {...errand} />}
          {told !== undefined && <ToldToday told={told} entries={entries} />}
        </>
      }
      hasTrouble={look?.trouble !== undefined}
      isSoundMissing={isSoundMissing}
      recordingsAhead={talk?.recordingsAhead}
      onStart={start}
      early={early}
    />
  );
}

interface TodayPlaceProps {
  picture: PlacePicture;
  view: PlaceView;
  trouble: Trouble | undefined;
  clock: TalkClock;
}

function TodayPlace({ picture, view, trouble, clock }: TodayPlaceProps) {
  const [mood, setMood] = useState(picture.gecko);
  const [GeckoInTrouble, setGeckoInTrouble] = useState<ComponentType<GeckoInTroubleProps>>();
  useEffect(() => {
    if (trouble === undefined) return;
    loadTrouble().then(
      (loaded) => setGeckoInTrouble(() => loaded),
      () => undefined,
    );
  }, [trouble]);
  const now = useMemo(
    () =>
      trouble === undefined || picture.gecko === undefined || mood === undefined
        ? picture
        : { ...picture, gecko: mood },
    [mood, picture, trouble],
  );
  return (
    <Place
      picture={now}
      view={view}
      tells={trouble && tellsOfTrouble[trouble]}
      isMovable
      inside={
        GeckoInTrouble !== undefined &&
        trouble !== undefined && <GeckoInTrouble trouble={trouble} clock={clock} onMood={setMood} />
      }
    />
  );
}

const loadTrouble = async () => (await import("../acts/gecko-in-trouble.tsx")).GeckoInTrouble;

const nothingTold: readonly DiaryEntry[] = [];

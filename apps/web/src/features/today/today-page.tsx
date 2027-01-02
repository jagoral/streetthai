import { useNavigate, useRouteContext, useRouter } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ComponentType,
} from "react";
import { loadTalk } from "../talk-page/load-talk.ts";
import { useTalk, type TalkSource } from "../talk-page/use-talk.ts";
import type { DiaryEntry } from "../days/diary-entry.ts";
import { useDiaryNow } from "../days/use-diary.ts";
import type { FloorAct } from "../acts/floor/floor-acts.ts";
import type { OnTheWallProps } from "../acts/on-the-wall.tsx";
import { Place, type PlacePicture } from "../daily-talk/place.tsx";
import type { PlaceView } from "../daily-talk/place-view.ts";
import { browserClock, type TalkClock } from "../daily-talk/talk-clock.ts";
import { where } from "../three-places/where.ts";
import { GainCard } from "./gain-card.tsx";
import { KeptThing, ToldToday } from "./today-kept.tsx";
import { FirstPicture } from "./first-picture.tsx";
import { scenes, type FirstScene } from "./first-scene.ts";
import { newHere } from "./new-here.ts";
import { useKeptScenes } from "./use-kept-scenes.ts";
import { talkChange } from "./talk-change.ts";
import { floorThings, lookOf, tellsOfFloor, tellsOfTrouble } from "./today-look.ts";
import type { Trouble } from "../acts/gecko-trouble.ts";
import { FirstDoneList } from "./first-done.tsx";
import { useFirstNow } from "./use-first-now.ts";
import { WhereIsEverything } from "./where-is-everything.tsx";
import type { TodayButton } from "./today-state.ts";
import { TodayView, type TodayViewProps } from "./today-view.tsx";

export interface TodayPageProps extends TalkSource, Pick<TodayViewProps, "early"> {
  /** Three sounds of the last talk did not come. */
  isSoundMissing: boolean;
  /** What stood there before this page. Missing for somebody quite new. */
  scene?: FirstScene | undefined;
  /** Its picture, as it was drawn. */
  drawn?: string | undefined;
  clock?: TalkClock;
}

/** *Today*, with what the talks and the diary of this phone know. */
export function TodayPage({
  isSoundMissing,
  scene,
  drawn,
  early,
  clock = browserClock,
  ...source
}: TodayPageProps) {
  const talk = useTalk(source);
  const navigate = useNavigate();
  const router = useRouter();
  const { diary, length, lineMemory, spokenToday } = source.dailyTalk;
  const minutes = useSyncExternalStore(length.subscribe, length.read, length.read);
  const entries = useDiaryNow(diary)?.entries ?? nothingTold;
  const first = useFirstNow(source.dailyTalk, source.saved.length);
  const look = useMemo(
    () =>
      talk &&
      lookOf(talk, {
        length: minutes,
        entries,
        first,
        lines: { checked: lineMemory.read().checkedToday(), wasSpoken: spokenToday.has },
      }),
    [entries, first, lineMemory, minutes, spokenToday, talk],
  );
  useKeptScenes(source.dailyTalk, talk, first);
  const ahead = look && (look.shown.large.goesTo ?? "talk");
  useEffect(() => {
    if (ahead === undefined) return;
    void router.preloadRoute({ to: ahead === "talk" ? where.talk : where.start });
    if (ahead === "talk") loadTalk().catch(() => undefined);
  }, [ahead, router]);
  const start = useCallback(
    ({ minutes: chosen, how, goesTo }: TodayButton) => {
      if (goesTo === "first visit") {
        void navigate({ to: where.start, viewTransition: talkChange });
        return;
      }
      talk?.begin(chosen, how, () => {
        void navigate({ to: where.talk, viewTransition: talkChange });
      });
    },
    [navigate, talk],
  );
  const { told, held, gain, firstDone, saysWhere } = look?.shown ?? {};
  const banana =
    firstDone && entries.find(({ day, kind }) => kind === "day" && day === first.visit?.day);
  return (
    <TodayView
      shown={look?.shown ?? (scene === undefined ? newHere : undefined)}
      waits={scene}
      picture={
        look === undefined ? (
          <FirstPicture scene={scene ?? scenes.newHere} drawn={drawn} />
        ) : (
          <TodayPlace
            key={`${look.trouble} ${look.floor}`}
            picture={look.picture}
            view={look.view}
            trouble={look.trouble}
            floor={look.floor}
            clock={clock}
          />
        )
      }
      onPicture={
        <>
          {banana && (
            <KeptThing entry={banana} entries={entries}>
              Your banana. Now in My days.
            </KeptThing>
          )}
          {held && (
            <KeptThing entry={held} entries={entries}>
              See it in My days
            </KeptThing>
          )}
        </>
      }
      ground={look?.ground ?? (scene ?? scenes.newHere).ground}
      held={
        <>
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
      gain={gain && <GainCard {...gain} />}
      kept={told && <ToldToday told={told} entries={entries} />}
      hasTrouble={look?.trouble !== undefined}
      hasFloor={look?.floor !== undefined}
      isSoundMissing={isSoundMissing}
      recordingsAhead={talk?.recordingsAhead}
      onStart={start}
      onLength={length.keep}
      early={early}
    />
  );
}

interface TodayPlaceProps {
  picture: PlacePicture;
  view: PlaceView;
  trouble: Trouble | undefined;
  floor: FloorAct | undefined;
  clock: TalkClock;
}

function TodayPlace({ picture, view, trouble, floor, clock }: TodayPlaceProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const [mood, setMood] = useState(picture.gecko);
  const [isReduced] = useState(() => clock.reduced());
  const [OnTheWall, setOnTheWall] = useState<ComponentType<OnTheWallProps>>();
  const moves = trouble !== undefined || floor !== undefined;
  useEffect(() => {
    if (!moves) return;
    loadOnTheWall().then(
      (loaded) => setOnTheWall(() => loaded),
      () => undefined,
    );
  }, [moves]);
  const isVoiceHeard = useCallback(() => audio.clipTime() !== undefined, [audio]);
  const now = useMemo((): PlacePicture => {
    if (!moves || picture.gecko === undefined || mood === undefined) return picture;
    const things = picture.things ?? [];
    return {
      gecko: trouble === undefined ? picture.gecko : mood,
      things:
        floor === undefined
          ? things
          : [...things, floorThings[floor][isReduced ? "still" : "first"]],
    };
  }, [floor, isReduced, mood, moves, picture, trouble]);
  return (
    <Place
      picture={now}
      view={view}
      tells={trouble ? tellsOfTrouble[trouble] : floor && tellsOfFloor[floor]}
      isMovable
      inside={
        OnTheWall !== undefined && (
          <OnTheWall
            trouble={trouble}
            floor={floor}
            clock={clock}
            isVoiceHeard={isVoiceHeard}
            onMood={setMood}
          />
        )
      }
    />
  );
}

const loadOnTheWall = async () => (await import("../acts/on-the-wall.tsx")).OnTheWall;

const nothingTold: readonly DiaryEntry[] = [];

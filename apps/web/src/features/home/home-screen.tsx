import type { TopicSummary, Voice } from "@streetthai/content";
import { Link, linkOptions, useHydrated } from "@tanstack/react-router";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { DeviceMarks, hiddenForPlace } from "../../components/device-marks.tsx";
import { LogoMark } from "../../components/logo-mark.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import { prefersReducedMotion } from "../../lib/reduced-motion.ts";
import { carryChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import type { SceneSeen, StageMemory } from "../../stage/stage-memory.ts";
import { SkippedNote } from "../conversation/skipped-note.tsx";
import type { SoundsMark } from "../sounds/sounds-mark.ts";
import { SoundsRow } from "../sounds/sounds-row.tsx";
import type { DayEnd } from "../old-lines/met-days.ts";
import { earlierTitle } from "../old-lines/names.ts";
import { FinishedNote } from "../topics/finished-note.tsx";
import type { NextPhrase } from "../topics/next-phrase.ts";
import { TopicPicture } from "../topics/topic-picture.tsx";
import { howManyDone } from "./how-many-done.ts";
import { KnownNote } from "./known-note.tsx";
import { ScenePath } from "./scene-path.tsx";
import { TopicFinishedNote } from "./topic-finished-note.tsx";
import { useNextOnHome, type HomeSource } from "./use-next-on-home.ts";
import { inWholeNames } from "../../lib/in-whole-names.ts";

export interface HomeScreenProps extends HomeSource {
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
  soundsMark: SoundsMark;
  /** Whether the Learner has just skipped the first conversation. */
  hasSkipped?: boolean;
  /** Whether the Learner has come to the end of the first conversation. */
  hasSaidLines?: boolean;
  /** How many phrases from earlier days are left for today. They come before the next one. */
  oldPhrases?: number;
  /** What ends the day, which the pages of the phrases hand on. */
  dayEnd?: DayEnd | undefined;
}

/**
 * The Home tab on a phone: the Scene the Learner is in, as a path of strokes with the ball at the next
 * phrase, and one button that opens this phrase. Nothing else to choose, and no Review, hands-free, days
 * left or time of day (ch.07 §1B).
 */
export function HomeScreen({
  voice,
  memory,
  focusReturn,
  soundsMark,
  hasSkipped = false,
  oldPhrases = 0,
  dayEnd,
  hasSaidLines = false,
  ...source
}: HomeScreenProps) {
  const { next, isFinished, finishedTopic, done } = useNextOnHome(source);
  return (
    <main className="mx-auto flex min-h-dvh max-w-120 flex-col sideways:max-w-180 bg-background pt-[env(safe-area-inset-top,0px)] pr-[max(24px,env(safe-area-inset-right,0px))] pb-(--tab-clear) pl-[max(24px,env(safe-area-inset-left,0px))] text-foreground">
      <DeviceMarks />
      <header className="flex min-h-13 shrink-0 items-center">
        <h1 tabIndex={-1} className="outline-none">
          <LogoMark className="h-7 w-auto" />
          <span className="sr-only">StreetThai</span>
        </h1>
      </header>
      {hasSkipped ? (
        <SkippedNote />
      ) : (
        <KnownNote next={next} done={done} hasSaidLines={hasSaidLines} />
      )}
      {next !== undefined && (
        <SceneOnHome
          key={sceneName(next)}
          next={next}
          isFinished={isFinished}
          finishedTopic={finishedTopic}
          done={done}
          voice={voice}
          memory={memory}
          focusReturn={focusReturn}
          soundsMark={soundsMark}
          topics={source.content.topics}
          hasPaidAccess={source.hasPaidAccess}
          isWaiting={source.isWaiting}
          oldPhrases={oldPhrases}
          dayEnd={dayEnd}
        />
      )}
    </main>
  );
}

interface SceneOnHomeProps extends Pick<HomeSource, "isWaiting" | "hasPaidAccess"> {
  next: NextPhrase;
  isFinished: boolean;
  finishedTopic: TopicSummary | undefined;
  done: ReadonlySet<string>;
  topics: readonly TopicSummary[];
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
  soundsMark: SoundsMark;
  oldPhrases: number;
  dayEnd: DayEnd | undefined;
}

function SceneOnHome({
  next,
  isFinished,
  finishedTopic,
  done,
  topics,
  hasPaidAccess,
  voice,
  memory,
  focusReturn,
  soundsMark,
  isWaiting,
  oldPhrases,
  dayEnd,
}: SceneOnHomeProps) {
  const { topic, scene, phrase, index, isRepeat } = next;
  const [seen] = useState<SceneSeen | undefined>(memory.home);
  const name = sceneName(next);
  useEffect(() => {
    memory.home = { scene: name, index };
  }, [index, memory, name]);
  const meaning = asTitle(phrase.meaning);
  const doneHere = scene.phrases.filter(({ id }) => done.has(id)).length;
  const count = doneHere > index && !isRepeat ? ` ${doneHere} so far.` : "";
  const lead = isRepeat ? "Repeat from" : "Next";
  const isBegun = topic.scenes.some(({ phrases }) => phrases.some(({ id }) => done.has(id)));
  const goOn = isBegun ? "Continue" : "Start";
  const act = isRepeat ? "Repeat" : goOn;
  const first =
    oldPhrases === 1 ? "A phrase from an earlier day comes first" : `${earlierTitle} come first`;
  const opener = useOpener(focusReturn, openerIn("home", "start"));
  const start = useRef<HTMLAnchorElement>(null);
  const { ref: openerRef } = opener;
  const startRef = useCallback(
    (element: HTMLAnchorElement | null) => {
      start.current = element;
      openerRef(element);
    },
    [openerRef],
  );
  const [isRowHidden, setRowHidden] = useState(false);
  const path = useRef<HTMLDivElement>(null);
  const leavesFrom = useGlide(path, isRowHidden);
  useEffect(() => focusReturn.returnElsewhere("home", start.current), [focusReturn]);

  const soundsRow = !isRepeat && (
    <SoundsRow
      mark={soundsMark}
      start={start}
      onHide={() => {
        leavesFrom();
        setRowHidden(true);
      }}
    />
  );

  return (
    <section
      aria-labelledby="home-scene"
      data-slot="home-scene"
      data-settled={useHydrated() && !isWaiting}
      className={cn(
        "group/home flex flex-1 flex-col pb-4 sideways:pb-0",
        hiddenForPlace,
        seen !== undefined && seen.scene !== name && "motion-safe:animate-home-scene",
      )}
    >
      {isRepeat || finishedTopic !== undefined ? (
        <div className="shrink-0 sideways:flex sideways:gap-4">
          {isFinished && (
            <FinishedNote
              title="h2"
              topics={topics}
              hasPaidAccess={hasPaidAccess}
              wayToTopics={{ from: "home", focusReturn }}
              {...noteLook}
            />
          )}
          {finishedTopic !== undefined && <TopicFinishedNote topic={finishedTopic} {...noteLook} />}
          <div
            className={cn(
              "flex items-center gap-x-3 pt-5 short:pt-4 sideways:flex-3 sideways:pt-0 tall:pt-8",
              finishedTopic !== undefined && "pt-8 tall:pt-12",
            )}
          >
            <TopicPicture
              topic={topic.id}
              drawing="small"
              className="size-[48px] rounded-[14px] tall:size-[64px] tall:rounded-[18px]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-ui-sm text-muted-foreground">
                {finishedTopic === undefined ? topic.title : "New Topic"}
              </p>
              <p
                id={isFinished || finishedTopic !== undefined ? undefined : "home-scene"}
                className="text-[20px] leading-[28px] tracking-[-0.01em] wrap-anywhere short:text-ui-lead-lg"
              >
                {finishedTopic === undefined ? inWholeNames(scene.title) : topic.title}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 pt-2 tall:pt-4">
          <TopicPicture
            topic={topic.id}
            drawing="large"
            className="size-[80px] rounded-[20px] sideways:size-[56px] sideways:rounded-[16px] tall:size-[112px] tall:rounded-[28px]"
          />
          <div className="min-w-[min(100%,10rem)] flex-1">
            <p className="text-ui-lead text-muted-foreground">{topic.title}</p>
            <h2 id="home-scene" className="mt-0.5 text-ui-scene text-balance wrap-anywhere">
              {inWholeNames(scene.title)}
            </h2>
          </div>
        </div>
      )}
      <p
        className={cn(
          "flex shrink-0 flex-wrap justify-between gap-x-4 pt-3 text-ui-sm sideways:pt-1 tall:pt-5",
          isRepeat && "short:pt-2 sideways:pt-3",
        )}
      >
        {oldPhrases > 0 ? (
          <span>{first}</span>
        ) : (
          <span aria-hidden="true">
            <span className="text-muted-foreground">{lead}</span> {meaning}
          </span>
        )}
        {!isRepeat && oldPhrases === 0 && (
          <span aria-hidden="true" className="whitespace-nowrap text-muted-foreground">
            {howManyDone(doneHere, scene.phrases.length)}
          </span>
        )}
        <span className="sr-only">
          {`${oldPhrases > 0 ? ". " : ""}${lead}: ${phrase.meaning} ${index + 1} of ${scene.phrases.length}.${count}`}
        </span>
      </p>
      <div ref={path} className="flex flex-1 flex-col">
        <ScenePath
          scene={scene}
          voice={voice}
          next={index}
          done={done}
          isRepeat={isRepeat}
          rides={seen !== undefined && seen.scene === name && seen.index < index}
        />
      </div>
      {(done.size === 0 || finishedTopic !== undefined) && !isRepeat && (
        <p className="shrink-0 pb-3 text-ui-sm text-pretty text-muted-foreground group-has-data-[tight=true]/home:hidden short:hidden sideways:hidden">
          Each line is one phrase. Its shape shows how your voice moves in the first sound.
        </p>
      )}
      <div className="contents sideways:flex sideways:shrink-0 sideways:items-stretch sideways:gap-3 sideways:[&>*]:mb-0 sideways:[&>*]:flex-1">
        {soundsRow}
        <p role="status" className="sr-only">
          {isRowHidden && "You can find it in Help."}
        </p>
        <Link
          {...(oldPhrases > 0
            ? linkOptions({ to: "/earlier" })
            : linkOptions({
                to: "/phrases/$id",
                params: { id: phrase.id },
                state: { dayEnd },
              }))}
          viewTransition={carryChange}
          ref={startRef}
          onClick={opener.onClick}
          aria-label={`${act}: ${oldPhrases > 0 ? earlierTitle : meaning}`}
          className="screen-act flex min-h-16 shrink-0 items-center sideways:min-h-12 justify-center rounded-full bg-primary px-5 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100"
        >
          {act}
        </Link>
      </div>
    </section>
  );
}

/** How Home looks where it says that something is finished. The heading names the Scene under it. */
const noteLook = {
  id: "home-scene",
  className: "pt-2 short:pt-0 sideways:flex-5 sideways:pt-0 tall:pt-4",
  titleClassName:
    "text-ui-xl font-normal short:text-[20px] short:leading-[28px] sideways:text-ui-lead-lg sideways:font-medium tall:text-ui-scene",
  textClassName:
    "pt-2 text-ui-lead short:pt-1 short:text-ui-md sideways:pt-0.5 sideways:text-ui-sm sideways:text-wrap",
};

function sceneName({ topic, scene }: NextPhrase): string {
  return `${topic.id}/${scene.id}`;
}

/**
 * Lets the path glide and grow into the room of the row under it when that row goes. Call the returned
 * function while the row is still there.
 */
function useGlide(path: RefObject<HTMLElement | null>, isRowHidden: boolean): () => void {
  const before = useRef<number>(undefined);
  useLayoutEffect(() => {
    const { current: element } = path;
    if (!isRowHidden || element === null || before.current === undefined) return;
    if (prefersReducedMotion()) return;
    const freed = heightOf(element) - before.current;
    element.animate([{ paddingBottom: `${freed}px` }, { paddingBottom: "0px" }], glide);
  }, [isRowHidden, path]);
  return () => {
    before.current = path.current === null ? undefined : heightOf(path.current);
  };
}

function heightOf(element: Element): number {
  return element.getBoundingClientRect().height;
}

/** The curve `--ease-settle`. */
const glide = { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" };

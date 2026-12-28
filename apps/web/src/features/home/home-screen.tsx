import type { TopicSummary, Voice } from "@streetthai/content";
import { Link, linkOptions, useHydrated } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { hiddenForPlace } from "../../components/device-marks.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { openerIn, type FocusReturn, useOpener } from "../../lib/focus-return.ts";
import { carryChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import type { SceneSeen, StageMemory } from "../../stage/stage-memory.ts";
import { SkippedNote } from "../conversation/skipped-note.tsx";
import type { SoundsMark } from "../sounds/sounds-mark.ts";
import { SoundsRow } from "../sounds/sounds-row.tsx";
import type { DayEnd } from "../old-lines/met-days.ts";
import type { OldPhrasesLeft } from "../old-lines/day-on-home.tsx";
import { repeatText } from "../old-lines/names.ts";
import { FinishedNote } from "../topics/finished-note.tsx";
import type { NextPhrase } from "../topics/next-phrase.ts";
import { HomeFrame } from "./home-frame.tsx";
import { dayTitle, firstSteps, type DayStep } from "./day-step.ts";
import { DayStepsList } from "./day-steps-list.tsx";
import { KnownNote } from "./known-note.tsx";
import type { LearnWays } from "./learn-ways.ts";
import { ScenePath } from "./scene-path.tsx";
import { ChosenNote } from "./chosen-note.tsx";
import { TopicFinishedNote } from "./topic-finished-note.tsx";
import { useNextOnHome, type HomeSource } from "./use-next-on-home.ts";

export interface HomeScreenProps extends HomeSource {
  ways: LearnWays;
  /** Says that the Topic changed, right after the Learner chose another one. */
  chosen?: string | undefined;
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
  soundsMark: SoundsMark;
  /** Whether the Learner has just skipped the first conversation. */
  hasSkipped?: boolean;
  /** Whether the Learner has come to the end of the first conversation. */
  hasSaidLines?: boolean;
  /** The phrases from earlier days that come before the next one, while some are left for today. */
  repeats?: OldPhrasesLeft | undefined;
  /** The offer to repeat more of them, while everything is finished and some are left. */
  more?: ReactNode;
  /** The program of today. Without it only the new phrases are known. */
  steps?: readonly DayStep[] | undefined;
  /** What ends the day, which the pages of the phrases hand on. */
  dayEnd?: DayEnd | undefined;
}

/**
 * The Home tab on a phone: the program of today, its new phrases as a path of strokes with the ball at the next
 * one, and one button that goes on with it. Another Topic and the listening exercises stand quietly beside that, and
 * there is no Review, hands-free, days left or time of day (ch.07 §1B).
 */
export function HomeScreen({
  ways,
  chosen,
  voice,
  memory,
  focusReturn,
  soundsMark,
  hasSkipped = false,
  repeats,
  more,
  steps,
  dayEnd,
  hasSaidLines = false,
  ...source
}: HomeScreenProps) {
  const { next, isFinished, finishedTopic, done } = useNextOnHome(source);
  return (
    <HomeFrame chooseTopic={ways.chooseTopic}>
      {chosen !== undefined && <ChosenNote text={chosen} />}
      {hasSkipped ? (
        <SkippedNote nextId={next?.phrase.id} />
      ) : (
        repeats === undefined && <KnownNote next={next} done={done} hasSaidLines={hasSaidLines} />
      )}
      {next !== undefined && (
        <SceneOnHome
          key={sceneName(next)}
          next={next}
          isChosen={chosen !== undefined}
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
          repeats={repeats}
          more={more}
          steps={steps ?? firstSteps(next, done)}
          dayEnd={dayEnd}
        />
      )}
      {ways.practice}
    </HomeFrame>
  );
}

interface SceneOnHomeProps extends Pick<HomeSource, "isWaiting" | "hasPaidAccess"> {
  next: NextPhrase;
  isFinished: boolean;
  /** Whether the Learner has just chosen this Topic. The button then says its name. */
  isChosen: boolean;
  finishedTopic: TopicSummary | undefined;
  done: ReadonlySet<string>;
  topics: readonly TopicSummary[];
  voice: Voice;
  memory: StageMemory;
  focusReturn: FocusReturn;
  soundsMark: SoundsMark;
  repeats: OldPhrasesLeft | undefined;
  more: ReactNode;
  steps: readonly DayStep[];
  dayEnd: DayEnd | undefined;
}

function SceneOnHome({
  next,
  isFinished,
  isChosen,
  finishedTopic,
  done,
  topics,
  hasPaidAccess,
  voice,
  memory,
  focusReturn,
  soundsMark,
  isWaiting,
  repeats,
  more,
  steps,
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
  const goOnHere = isChosen ? `${goOn} “${topic.title}”` : goOn;
  const act = isRepeat ? "Repeat" : goOnHere;
  const isNoteFirst = isFinished || finishedTopic !== undefined;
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
  useEffect(() => focusReturn.returnElsewhere("home", start.current), [focusReturn]);

  const soundsRow = !isRepeat && <SoundsRow mark={soundsMark} start={start} />;

  return (
    <section
      aria-labelledby="home-scene"
      data-slot="home-scene"
      data-settled={useHydrated() && !isWaiting}
      className={cn(
        "group/home flex flex-1 flex-col",
        hiddenForPlace,
        seen !== undefined && seen.scene !== name && "motion-safe:animate-home-scene",
      )}
    >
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
      <h2
        id={isNoteFirst ? undefined : "home-scene"}
        className={cn(
          "shrink-0 text-ui-xl short:text-ui-lead-lg sideways:text-ui-lead-lg",
          isNoteFirst ? "pt-5 text-ui-lead-lg short:pt-3" : "pt-1 tall:pt-3",
          steps.length === 0 && "sr-only",
        )}
      >
        {dayTitle}
      </h2>
      <DayStepsList steps={steps} className="pt-1" />
      {isRepeat && (
        <p aria-hidden="true" className="shrink-0 pt-3 text-ui-sm short:hidden sideways:hidden">
          <span className="text-muted-foreground">{lead}</span> {meaning}
        </p>
      )}
      <p className="sr-only">
        {`${lead}: ${phrase.meaning} ${index + 1} of ${scene.phrases.length}.${count}`}
      </p>
      <div
        className={cn("flex flex-1 flex-col", finishedTopic !== undefined && "compact:*:hidden")}
      >
        {repeats === undefined ? (
          <ScenePath
            phrases={scene.phrases}
            hasNames={!isChosen}
            voice={voice}
            next={index}
            done={done}
            isRepeat={isRepeat}
            rides={seen !== undefined && seen.scene === name && seen.index < index}
          />
        ) : (
          <ScenePath
            phrases={repeats.phrases}
            hasNames={!isChosen}
            voice={voice}
            next={repeats.at}
            done={new Set(repeats.phrases.slice(0, repeats.at).map(({ id }) => id))}
            isRepeat={false}
            rides={false}
          />
        )}
      </div>
      {!isRepeat && (
        <p className="shrink-0 pb-3 text-ui-sm text-pretty text-muted-foreground group-has-data-[tight=true]/home:hidden compact:hidden sideways:hidden">
          Each line is one phrase. Its shape shows how your voice moves in the first sound.
        </p>
      )}
      <div className="contents sideways:flex sideways:shrink-0 sideways:items-stretch sideways:gap-3 sideways:[&>*]:mb-0 sideways:[&>*]:flex-1">
        {soundsRow}
        <Link
          {...(repeats !== undefined
            ? linkOptions({ to: "/earlier" })
            : linkOptions({
                to: "/phrases/$id",
                params: { id: phrase.id },
                state: { dayEnd, skipsDone: !isRepeat, fromLearn: true },
              }))}
          viewTransition={carryChange}
          ref={startRef}
          onClick={opener.onClick}
          aria-label={repeats === undefined ? `${act}: ${meaning}` : undefined}
          className="screen-act flex min-h-16 shrink-0 items-center sideways:min-h-12 justify-center rounded-full bg-primary px-5 text-ui-lead font-medium text-primary-foreground transition-[scale] duration-120 ease-settle touch-control active:scale-96 motion-reduce:active:scale-100"
        >
          {repeats === undefined ? act : repeatText(repeats.left)}
        </Link>
      </div>
      {more && <div className="flex shrink-0 flex-col pt-2">{more}</div>}
    </section>
  );
}

/** How Home looks where it says that something is finished. The heading names the Scene under it. */
const noteLook = {
  id: "home-scene",
  className: "pt-2 short:pt-0 sideways:flex-5 sideways:pt-0 tall:pt-4",
  titleClassName:
    "text-ui-xl font-normal short:text-[1.25rem] short:leading-7 sideways:text-ui-lead-lg sideways:font-medium tall:text-ui-scene",
  textClassName:
    "pt-2 text-ui-lead short:pt-1 short:text-ui-md sideways:pt-0.5 sideways:text-ui-sm sideways:text-wrap",
};

function sceneName({ topic, scene }: NextPhrase): string {
  return `${topic.id}/${scene.id}`;
}

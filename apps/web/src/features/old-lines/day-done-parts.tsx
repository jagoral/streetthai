import type { Voice } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import { Fragment, type ReactNode } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { asTitle } from "../../lib/as-title.ts";
import { cn } from "../../lib/utils.ts";
import { carryChange } from "../../lib/screen-change.ts";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import { toneStroke } from "../../stage/tone-stroke.ts";
import type { DayStep } from "../home/day-step.ts";
import type { LearnWays } from "../home/learn-ways.ts";
import { DayStepsList } from "../home/day-steps-list.tsx";
import { HomeFrame } from "../home/home-frame.tsx";
import { HomeHeader } from "../home/home-header.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import type { DoneDay } from "./day-done.ts";

export interface DayDoneProps {
  ways: LearnWays;
  day: DoneDay;
  voice: Voice;
  /** The program of today, all of it done. */
  steps: readonly DayStep[];
  /** The offer to repeat more old phrases, while some are left. */
  more: ReactNode;
}

/** Home on a phone, once the day is done. It says so, shows the steps of today, and leaves the rest open. */
export function DayDoneScreen({ day, steps, more, voice, ways }: DayDoneProps) {
  const { next } = day;
  const { topic, scene } = shownOf(day);
  return (
    <HomeFrame chooseTopic={ways.chooseTopic}>
      <section aria-labelledby="day-done" data-slot="day-done" className="flex flex-1 flex-col">
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 pt-2 sideways:pt-0 tall:pt-4">
          <TopicPicture
            topic={topic.id}
            drawing="large"
            className="size-[80px] rounded-[20px] sideways:size-[56px] sideways:rounded-[16px] tall:size-[112px] tall:rounded-[28px]"
          />
          <div className="min-w-[min(100%,10rem)] flex-1">
            <p className="text-ui-lead text-muted-foreground compact:hidden">
              {next.isChosen ? nextName : topic.title}
            </p>
            <h2 id="day-done" className="mt-0.5 text-ui-scene text-balance wrap-anywhere">
              {titleOf(next)}
            </h2>
          </div>
        </div>
        <p className="shrink-0 pt-3 text-ui-lead text-pretty compact:pt-2 compact:text-ui-md tall:pt-5">
          <TextBefore next={next} />
        </p>
        <DayStepsList steps={steps} className="pt-1 tall:pt-3" />
        <div
          data-slot="day-path"
          className="flex flex-1 items-center px-1.5 pt-4 pb-5 short:pt-2 short:pb-3 sideways:hidden"
        >
          <DayMark scene={scene} voice={voice} thickness={9} isDone={!next.isChosen} />
        </div>
        <div
          className={cn(
            "flex shrink-0 gap-2 sideways:mt-3 sideways:flex-row sideways:*:flex-1",
            orderOf(next),
          )}
        >
          {more}
          <Link
            to="/phrases/$id"
            params={{ id: next.id }}
            state={{ skipsDone: true, fromLearn: true }}
            viewTransition={carryChange}
            className={cn(
              "flex min-h-14 shrink-0 touch-control items-center justify-center rounded-full px-5 py-2 short:py-1 text-center text-ui-lead font-medium text-balance transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 sideways:min-h-12",
              wayLookOf(next, more),
            )}
          >
            {wayOnTo(next)}
          </Link>
        </div>
      </section>
      {ways.practice}
    </HomeFrame>
  );
}

export interface DayDoneStageProps extends DayDoneProps {
  asksVoice: boolean;
  onVoiceChange: (voice: Voice) => void;
  onGoOn: () => void;
}

/** The same on a desktop. */
export function DayDoneStage({
  day,
  steps,
  more,
  ways,
  voice,
  asksVoice,
  onVoiceChange,
  onGoOn,
}: DayDoneStageProps) {
  const { next } = day;
  const { topic, scene } = shownOf(day);
  useStageKeys({ ArrowRight: onGoOn });
  return (
    <main
      data-slot="day-done"
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <HomeHeader
        steps={steps}
        chooseTopic={ways.chooseTopic}
        asksVoice={asksVoice}
        onVoiceChange={onVoiceChange}
      />
      <div className="mt-[3vh] flex shrink-0 items-center gap-4">
        <TopicPicture topic={topic.id} drawing="small" className="size-[56px] rounded-[16px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-ui-sm text-muted-foreground grand:text-ui-md">
            {next.isChosen ? nextName : topic.title}
          </p>
          <h2 tabIndex={-1} className="text-ui-title outline-none grand:text-ui-title-wide">
            {titleOf(next)}
          </h2>
        </div>
      </div>
      <p className="mt-5 shrink-0 text-ui-lead-lg">
        <TextBefore next={next} />
      </p>
      <div className="flex flex-1 items-center py-10">
        <DayMark scene={scene} voice={voice} thickness={18} isDone={!next.isChosen} hasNames />
      </div>
      <div
        className={cn(
          "flex shrink-0 flex-wrap items-center gap-3 self-end",
          next.isChosen && "flex-row-reverse",
        )}
      >
        {more}
        <button
          type="button"
          data-practice=""
          aria-keyshortcuts="ArrowRight"
          onMouseDown={keepFocus}
          onClick={onGoOn}
          className={cn(
            "flex min-h-13 max-w-full shrink-0 items-center gap-2 rounded-full py-2 pr-4 pl-5 text-ui-md font-medium transition-[scale,background-color] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100",
            wayLookOf(next, more),
          )}
        >
          {wayOnTo(next)}
          <Chevron direction="forward" className="size-4.5 shrink-0" />
        </button>
      </div>
      {ways.practice}
    </main>
  );
}

/** What comes next, and that it can wait. */
function TextBefore({ next: { name, isNewTopic, isChosen, waits } }: Pick<DoneDay, "next">) {
  if (isChosen) {
    const after = waits === undefined ? "" : ` ${waits}`;
    return `You have done everything for today, so it can wait until tomorrow.${after}`;
  }
  if (!isNewTopic)
    return `Tomorrow you repeat a few phrases and learn “${name}”. You can also go on now.`;
  return `“${name}” comes next. It can wait until tomorrow, or you can go on now.`;
}

interface DayMarkProps extends Pick<DoneDay, "scene"> {
  voice: Voice;
  /** Of the strokes in pixels, at any width of the row. */
  thickness: number;
  /** Whether the phrases are learned. Those of a Topic that comes next are grey, and the ball waits at the first one. */
  isDone: boolean;
  /** Writes the name of each phrase under its stroke. */
  hasNames?: boolean;
}

/** The phrases of the Scene as one row of joined strokes in their colours, and the ball at its end. */
function DayMark({ scene, voice, thickness, isDone, hasNames = false }: DayMarkProps) {
  const tones = scene.phrases.map(({ tones: byVoice }) => byVoice[voice]);
  const width = tones.length * step - gap;
  const yOf = (index: number, at: number) => toneStrokePoint(tones[index] ?? "mid", at).y * high;
  return (
    <div data-slot="day-mark" className="w-full" style={{ maxWidth: `${width / 16}rem` }}>
      <svg
        aria-hidden="true"
        viewBox={`0 0 ${width} ${high}`}
        className="h-auto w-full overflow-visible"
        fill="none"
        strokeLinecap="round"
      >
        {tones.map((tone, index) => {
          const [end, from, to] = [index * step + stroke, yOf(index, 1), yOf(index + 1, 0)];
          return (
            <Fragment key={index}>
              {index < tones.length - 1 && (
                <path
                  d={`M${end} ${from}C${end + gap * 0.7} ${from} ${end + gap * 0.3} ${to} ${end + gap} ${to}`}
                  strokeWidth={4}
                  className="stroke-stroke-link"
                />
              )}
              <path
                d={toneStrokePath(tone)}
                transform={`translate(${index * step} 0) scale(${stroke} ${high})`}
                vectorEffect="non-scaling-stroke"
                strokeWidth={thickness}
                className={isDone ? toneStroke[tone] : "stroke-stroke-locked"}
              />
            </Fragment>
          );
        })}
        <circle
          cx={isDone ? width : 0}
          cy={isDone ? yOf(tones.length - 1, 1) : yOf(0, 0)}
          r={27}
          strokeWidth={6}
          className="fill-primary stroke-background"
        />
      </svg>
      {hasNames && (
        <ol
          className="mt-8 grid"
          style={{ gridTemplateColumns: `repeat(${tones.length}, minmax(0, 1fr))` }}
        >
          {scene.phrases.map(({ id, meaning }) => (
            <li key={id} className="pr-4 text-ui-md text-pretty text-muted-foreground">
              {asTitle(meaning)}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The Topic and the Scene that the page shows: those of today, or those that the Learner has just chosen. */
const shownOf = ({ topic, scene, next }: DoneDay) => (next.isChosen ? next : { topic, scene });
const titleOf = ({ isChosen, name }: DoneDay["next"]) =>
  isChosen ? `“${name}” comes next` : "That is all for today";
const nextName = "Your new Topic";
/** The way to a Topic that was just chosen is dark, and the one after the offer to repeat has no ground. */
const wayLookOf = ({ isChosen }: DoneDay["next"], more: ReactNode) => {
  if (isChosen) return "bg-primary text-primary-foreground";
  return more ? "text-foreground hover:bg-muted" : "bg-card text-card-foreground hover:bg-muted";
};
/** Whoever has just chosen a Topic finds the way to it first, and everybody else the phrases to repeat. */
const orderOf = ({ isChosen }: DoneDay["next"]) => (isChosen ? "flex-col-reverse" : "flex-col");
const wayOnTo = ({ name, isChosen }: DoneDay["next"]) =>
  `${isChosen ? "Start" : "Go on to"} “${name}”`;
const stroke = 130;
const gap = 24;
const step = stroke + gap;
const high = 62;

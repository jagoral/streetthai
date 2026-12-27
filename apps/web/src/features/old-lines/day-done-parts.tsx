import type { Voice } from "@streetthai/content";
import { toneStrokePath, toneStrokePoint } from "@streetthai/ui";
import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import { textPressClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { inWholeNames } from "../../lib/in-whole-names.ts";
import { carryChange } from "../../lib/screen-change.ts";
import { cn } from "../../lib/utils.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import { keepFocus, useStageKeys } from "../../stage/stage-keys.ts";
import { toneStroke } from "../../stage/tone-stroke.ts";
import { HomeFrame } from "../home/home-frame.tsx";
import { HomeHeader } from "../home/home-header.tsx";
import { ScenePath } from "../home/scene-path.tsx";
import { TopicPicture } from "../topics/topic-picture.tsx";
import type { DoneDay } from "./day-done.ts";

export interface DayDoneProps {
  day: DoneDay;
  voice: Voice;
  /** Hears that the Learner opens the Scene of the day in the list of its Topic. */
  onOpenScene: () => void;
}

/** Home on a phone, once the day is done. It says so, shows what was learned today, and leaves the rest open. */
export function DayDoneScreen({ day: { topic, scene, next }, voice, onOpenScene }: DayDoneProps) {
  return (
    <HomeFrame>
      <section
        aria-labelledby="day-done"
        data-slot="day-done"
        className="flex flex-1 flex-col pb-4"
      >
        <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 pt-2 tall:pt-4">
          <TopicPicture
            topic={topic.id}
            drawing="large"
            className="size-[80px] rounded-[20px] sideways:size-[56px] sideways:rounded-[16px] tall:size-[112px] tall:rounded-[28px]"
          />
          <div className="min-w-[min(100%,10rem)] flex-1">
            <p className="text-ui-lead text-muted-foreground short:hidden">{topic.title}</p>
            <h2 id="day-done" className="mt-0.5 text-ui-scene text-balance wrap-anywhere">
              {title}
            </h2>
          </div>
        </div>
        <p className="shrink-0 pt-3 text-ui-lead text-pretty tall:pt-5">{text}</p>
        <FinishedToday
          topic={topic}
          scene={scene}
          onOpen={onOpenScene}
          className="pt-1 text-ui-sm tall:pt-3"
        />
        <div data-slot="day-path" className="flex flex-1 flex-col pb-4 short:pb-2 sideways:hidden">
          <ScenePath
            scene={scene}
            voice={voice}
            next={scene.phrases.length}
            done={noIds}
            isRepeat
            rides={false}
          />
        </div>
        <Link
          to="/phrases/$id"
          params={{ id: next.id }}
          state={{ skipsDone: true }}
          viewTransition={carryChange}
          className="flex min-h-16 shrink-0 touch-control items-center justify-center rounded-full bg-card px-5 py-3 short:py-1.5 text-center text-ui-lead font-medium text-balance text-card-foreground transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 sideways:mt-3 sideways:min-h-12"
        >
          {wayOnTo(next.name)}
        </Link>
      </section>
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
  day: { topic, scene, next },
  voice,
  asksVoice,
  onVoiceChange,
  onGoOn,
  onOpenScene,
}: DayDoneStageProps) {
  useStageKeys({ ArrowRight: onGoOn });
  return (
    <main
      data-slot="day-done"
      className="flex h-dvh flex-col overflow-y-auto bg-background px-10 pt-5 pb-9 text-foreground snug:px-14 grand:px-22"
    >
      <HomeHeader asksVoice={asksVoice} onVoiceChange={onVoiceChange} />
      <div className="mt-[3vh] flex shrink-0 items-center gap-4">
        <TopicPicture topic={topic.id} drawing="small" className="size-[56px] rounded-[16px]" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="text-ui-sm text-muted-foreground grand:text-ui-md">{topic.title}</p>
          <h2 tabIndex={-1} className="text-ui-title outline-none grand:text-ui-title-wide">
            {title}
          </h2>
        </div>
      </div>
      <p className="mt-5 shrink-0 text-ui-lead-lg">{text}</p>
      <FinishedToday
        topic={topic}
        scene={scene}
        onOpen={onOpenScene}
        className="mt-[5vh] text-ui-md"
      />
      <div className="flex flex-1 items-center py-10">
        <LargeMark scene={scene} voice={voice} />
      </div>
      <button
        type="button"
        data-practice=""
        aria-keyshortcuts="ArrowRight"
        onMouseDown={keepFocus}
        onClick={onGoOn}
        className="flex min-h-13 max-w-full shrink-0 items-center gap-2 self-end rounded-full bg-card py-2 pr-4 pl-5 text-ui-md font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-96 motion-reduce:active:scale-100"
      >
        {wayOnTo(next.name)}
        <Chevron direction="forward" className="size-4.5 shrink-0" />
      </button>
    </main>
  );
}

interface FinishedTodayProps extends Pick<DoneDay, "topic" | "scene"> {
  onOpen: () => void;
  className: string;
}

/** Names the Scene that was finished today, and leads to it, so that the Learner can repeat it. */
function FinishedToday({ topic, scene, onOpen, className }: FinishedTodayProps) {
  return (
    <p className={`shrink-0 ${className}`}>
      <Link
        to="/topics/$id"
        params={{ id: topic.id }}
        onClick={(event) => {
          if (isPlainClick(event)) onOpen();
        }}
        className={cn(
          textPressClassName,
          "inline-block min-h-11 max-w-full touch-control py-3 text-pretty wrap-anywhere",
        )}
      >
        <span className="text-muted-foreground">You finished</span>{" "}
        <span className="font-medium">“{inWholeNames(scene.title)}”</span>{" "}
        <span className="whitespace-nowrap">
          <span className="text-muted-foreground">today</span>
          <Chevron direction="forward" className="ml-1 inline size-4.5 align-[-0.25rem]" />
        </span>
      </Link>
    </p>
  );
}

interface LargeMarkProps extends Pick<DoneDay, "scene"> {
  voice: Voice;
}

/** The phrases of the Scene as one row of joined strokes in their colours, and the ball at its end. */
function LargeMark({ scene, voice }: LargeMarkProps) {
  const tones = scene.phrases.map(({ tones: byVoice }) => byVoice[voice]);
  const width = tones.length * step - gap;
  const yOf = (index: number, at: number) => toneStrokePoint(tones[index] ?? "mid", at).y * high;
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${high}`}
      className="h-auto w-full overflow-visible"
      style={{ maxWidth: `${width / 16}rem` }}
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
              strokeWidth={18}
              className={toneStroke[tone]}
            />
          </Fragment>
        );
      })}
      <circle
        cx={width}
        cy={yOf(tones.length - 1, 1)}
        r={27}
        strokeWidth={6}
        className="fill-primary stroke-background"
      />
    </svg>
  );
}

const title = "That is all for today";
const text = "The next phrases can wait until tomorrow, or you can go on now.";
const wayOnTo = (name: string) => `Go on to “${name}”`;
const noIds: ReadonlySet<string> = new Set();
const stroke = 130;
const gap = 24;
const step = stroke + gap;
const high = 62;

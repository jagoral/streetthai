import { CloseIcon } from "../../components/close-icon.tsx";
import { cn } from "../../lib/utils.ts";
import { useStageKeys } from "../../stage/stage-keys.ts";
import { softLift } from "./talk-classes.ts";
import { TalkIcon } from "./talk-icon.tsx";

export interface TalkBarProps {
  /** How far the talk is. Leave it out where a talk has no steps to count, as in the first visit. */
  progress?: TalkProgress | undefined;
  isSoundOff: boolean;
  onEvent: (event: TalkBarEvent) => void;
}

export interface TalkProgress {
  readonly step: number;
  readonly of: number;
}

export interface TalkBarEvent {
  /** `leave` is the cross, and `sound` opens the sheet "Sound". */
  readonly type: "leave" | "sound";
}

/** What stands on the picture of a talk: the cross, how far the talk is, and the way to the sheet "Sound". */
export function TalkBar({ progress, isSoundOff, onEvent }: TalkBarProps) {
  return (
    <div
      data-slot="talk-bar"
      className="absolute inset-x-0 top-[calc(14px+env(safe-area-inset-top,0px))] flex items-center gap-4 px-4"
    >
      <LeaveButton onPress={() => onEvent({ type: "leave" })} />
      {progress !== undefined && (
        <div
          role="progressbar"
          aria-label="How far the talk is"
          aria-valuemin={0}
          aria-valuemax={progress.of}
          aria-valuenow={progress.step}
          aria-valuetext={`Step ${progress.step} of ${progress.of}`}
          className={cn(
            softLift,
            "h-2.5 w-27.5 shrink rounded-full bg-card p-0.5 forced-colors:border",
            "compact:absolute compact:inset-x-0 compact:-top-3.5 compact:h-1.5 compact:w-auto compact:rounded-none compact:p-0",
          )}
        >
          <div
            className="h-full min-w-1.5 rounded-full bg-foreground forced-colors:bg-[CanvasText]"
            style={{ width: `${(progress.step / progress.of) * 100}%` }}
          />
        </div>
      )}
      <SoundPill
        isSoundOff={isSoundOff}
        onPress={() => onEvent({ type: "sound" })}
        className="ml-auto"
      />
    </div>
  );
}

export interface LeaveButtonProps {
  onPress: () => void;
}

/** The cross out of a talk, which Escape presses too. */
export function LeaveButton({ onPress }: LeaveButtonProps) {
  useStageKeys({ Escape: onPress });
  return (
    <button
      type="button"
      aria-label="Leave the talk"
      onClick={onPress}
      className={cn(pillClassName, "size-11 shrink-0")}
    >
      <CloseIcon className="size-5.5" />
    </button>
  );
}

export interface SoundPillProps {
  isSoundOff: boolean;
  onPress: () => void;
  className?: string;
}

/** The way to the sheet "Sound", with its word. */
export function SoundPill({ isSoundOff, onPress, className }: SoundPillProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        pillClassName,
        "min-h-11 shrink-0 gap-1.75 pr-3.5 pl-2.75 text-[min(0.9375rem,18px)]/[1.3]",
        className,
      )}
    >
      <TalkIcon name={isSoundOff ? "soundOff" : "sound"} className="size-5" />
      {isSoundOff ? "Sound off" : "Sound"}
    </button>
  );
}

const pillClassName = cn(
  softLift,
  "flex items-center justify-center rounded-full bg-card text-card-foreground touch-control transition-[scale] duration-120 ease-settle active:scale-96 motion-reduce:active:scale-100 forced-colors:border",
);

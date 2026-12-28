import { Tick } from "../../components/tick.tsx";
import { cn } from "../../lib/utils.ts";
import { dayTitle, type DayStep } from "./day-step.ts";

export interface DayStepsProps {
  steps: readonly DayStep[];
  className?: string;
}

/** The program of today on a phone, one step under the other. It is a list to read, so nothing in it opens. */
export function DayStepsList({ steps, className }: DayStepsProps) {
  return (
    <ol
      aria-label={dayTitle}
      data-slot="day-steps"
      className={cn(
        "flex shrink-0 flex-col sideways:flex-row sideways:flex-wrap sideways:gap-x-6",
        className,
      )}
    >
      {steps.map((step, index) => (
        <li
          key={index}
          aria-current={step.state === "now" ? "step" : undefined}
          className="flex min-h-9 items-center gap-3 text-ui-lead compact:min-h-8 sideways:gap-2 sideways:text-ui-md tall:min-h-11"
        >
          <Sign state={step.state} />
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
            <StepWords step={step} className="flex-[1_1_8rem] sideways:flex-auto" />
            {step.detail !== undefined && (
              <span className="text-ui-sm text-muted-foreground">{step.detail}</span>
            )}
            {step.topic !== undefined && step.state !== "done" && (
              <span className="w-full text-ui-sm text-muted-foreground short:hidden sideways:hidden">
                {step.topic}
              </span>
            )}
          </span>
        </li>
      ))}
    </ol>
  );
}

/** The same on a desktop, as one line over the phrase. */
export function DayStepsLine({ steps, className }: DayStepsProps) {
  return (
    <div
      data-slot="day-steps"
      className={cn(
        "flex flex-wrap items-center gap-x-7 gap-y-1 text-ui-sm snug:text-ui-md",
        className,
      )}
    >
      <p aria-hidden="true" className="text-ui-lead-lg font-medium">
        {dayTitle}
      </p>
      <ol aria-label={dayTitle} className="flex flex-wrap items-center gap-x-7 gap-y-1">
        {steps.map((step, index) => (
          <li
            key={index}
            aria-current={step.state === "now" ? "step" : undefined}
            className="flex items-center gap-2"
          >
            <Sign state={step.state} />
            <StepWords step={step} />
            {step.detail !== undefined && (
              <span className="text-muted-foreground">{step.detail}</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

interface StepWordsProps {
  step: DayStep;
  className?: string;
}

function StepWords({ step: { state, text }, className }: StepWordsProps) {
  return (
    <span
      className={cn(
        "min-w-0 wrap-anywhere",
        state === "now" && "font-medium",
        state === "later" && "text-muted-foreground",
        className,
      )}
    >
      {text}
      {state === "done" && <span className="sr-only">, done</span>}
    </span>
  );
}

function Sign({ state }: Pick<DayStep, "state">) {
  return (
    <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center">
      {state === "done" ? (
        <Tick className="size-5" />
      ) : (
        <span
          className={cn(
            "size-3.5 rounded-full",
            state === "now" ? "bg-primary" : "border-2 border-stroke-link",
          )}
        />
      )}
    </span>
  );
}

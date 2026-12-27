import type { BuildUpSummary } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { Chevron } from "../../components/chevron.tsx";
import { Tick } from "../../components/tick.tsx";
import {
  createFocusReturn,
  openerIn,
  useOpener,
  type FocusReturn,
} from "../../lib/focus-return.ts";
import { cn } from "../../lib/utils.ts";
import { buildUpKey } from "../topics/topic-words.ts";

export interface StepByStepProps {
  /** The Build-up that ends in the open phrase. */
  buildUp: BuildUpSummary;
  /** Only for the open phrase: that of a phrase beside it must not take the focus. */
  focusReturn: FocusReturn | undefined;
  /** Whether it was done. It then has a tick, and does not ask again as if it was new. */
  isBuilt: boolean;
}

/**
 * The way from a phrase on a phone into its Build-up, whose Back leads here again. It stands at the end of the
 * line over the title, where it takes no height from the strokes.
 */
export function StepByStep({ buildUp, focusReturn, isBuilt }: StepByStepProps) {
  const { id, phrase, tones } = buildUp;
  const steps = `${tones.male.length} steps`;
  const opener = useOpener(focusReturn ?? noFocusReturn, openerIn(phrase.id, buildUpKey(buildUp)));
  return (
    <Link
      to="/phrases/build/$id"
      params={{ id }}
      search={{ from: "phrase" }}
      {...opener}
      data-slot="step-by-step"
      data-practice=""
      draggable={false}
      aria-label={`Learn it in ${steps}${isBuilt ? ", done" : ""}`}
      className={cn(
        "absolute top-0.5 -right-2 flex min-h-11 items-center gap-0.5 rounded-full pr-2 pl-1 text-ui-md transition-colors duration-120 ease-settle touch-control active:bg-muted @max-[320px]:text-ui-sm @max-[260px]:static @max-[260px]:-ml-1 @max-[260px]:w-fit",
        !isBuilt && "font-medium",
      )}
    >
      <span>
        <span className="@max-[290px]:hidden">
          Learn <span className="@max-[320px]:hidden">it </span>in{" "}
        </span>
        {steps}
      </span>
      {isBuilt ? (
        <Tick className="size-4 shrink-0" />
      ) : (
        <Chevron direction="forward" className="size-4 shrink-0 text-muted-foreground" />
      )}
    </Link>
  );
}

const noFocusReturn = createFocusReturn();

import { cn } from "../../lib/utils.ts";
import { SoundPill } from "../daily-talk/talk-bar.tsx";
import { questionType, softLift } from "../daily-talk/talk-classes.ts";
import { PlainBar, PlainScreen } from "./plain-screen.tsx";
import { SoupPicture } from "./soup-picture.tsx";
import type { Soup } from "./visit-run.ts";

export interface SoupsPageProps {
  isSoundOff?: boolean;
  /** This one was tapped, and the next screen is still on its way. */
  waitsFor?: Soup | undefined;
  /** The voice has to start inside this call, or an iPhone stays silent. */
  onChoose?: ((soup: Soup) => void) | undefined;
  onSound?: (() => void) | undefined;
}

/**
 * The very first screen: two bowls. The server sends it whole, so that it stands there before the app runs. Nothing
 * sounds before a tap.
 */
export function SoupsPage({ isSoundOff = false, waitsFor, onChoose, onSound }: SoupsPageProps) {
  return (
    <PlainScreen name="soups">
      <PlainBar>
        <SoundPill isSoundOff={isSoundOff} onPress={() => onSound?.()} />
      </PlainBar>
      <div className="flex min-h-0 flex-1 flex-col px-6 pt-1 pb-[max(24px,env(safe-area-inset-bottom,0px))] compact:pb-4">
        <Bowl
          soup="spicy"
          name="Spicy"
          spoken="Spicy soup"
          isChosen={waitsFor === "spicy"}
          onChoose={onChoose}
        />
        <div className="shrink-0 py-5 text-center compact:py-3">
          <h1 tabIndex={-1} className={cn(questionType, "text-balance outline-none")}>
            Which soup would you eat?
          </h1>
          <p className="pt-1.5 text-ui-lead text-balance text-muted-foreground">
            Tap it, and an AI voice says it in Thai.
          </p>
        </div>
        <Bowl
          soup="mild"
          name="Not spicy"
          spoken="Soup that is not spicy"
          isChosen={waitsFor === "mild"}
          onChoose={onChoose}
        />
      </div>
    </PlainScreen>
  );
}

interface BowlProps extends Pick<SoupsPageProps, "onChoose"> {
  soup: Soup;
  name: string;
  spoken: string;
  isChosen: boolean;
}

function Bowl({ soup, name, spoken, isChosen, onChoose }: BowlProps) {
  return (
    <button
      type="button"
      data-practice=""
      aria-label={spoken}
      aria-busy={isChosen}
      onClick={() => onChoose?.(soup)}
      className="relative min-h-20 flex-1 overflow-hidden rounded-[28px] touch-control transition-[scale] duration-120 ease-settle aria-busy:scale-98 active:scale-98 motion-reduce:active:scale-100"
    >
      <SoupPicture soup={soup} className="absolute inset-0" />
      <span className={cn(softLift, bowlNameClassName)}>{name}</span>
    </button>
  );
}

const bowlNameClassName =
  "absolute bottom-3 left-3 rounded-full bg-card px-4.5 py-2 text-[min(1.0625rem,24px)]/[1.3] font-medium text-card-foreground";

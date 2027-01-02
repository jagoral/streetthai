import type { LineWord } from "@streetthai/content";
import type { ReactNode } from "react";
import { SpelledLine } from "../../components/spelled-line.tsx";
import { cn } from "../../lib/utils.ts";
import { heardType, lineType, questionType } from "./talk-classes.ts";

export interface TalkScreenProps {
  /** Whose place it is. It gives the page a light tint in the light theme. Without it the page is plain. */
  ground?: TalkPlaceName | undefined;
  /** The page is dark in both themes, because it is night in the street. */
  isDark?: boolean;
  /** What the whole page does as it opens: two small jumps, the way into the dark, or the picture that comes out of it. */
  moves?: "thump" | "goes-dark" | "comes-up";
  /** From top to bottom a `Place`, a `TalkGround` and a `TalkFoot`, or a `SaidPage` instead of the last two. */
  children: ReactNode;
}

/** `stairs` is in front of the Learner's own door, and `door` is the door of somebody else. */
export type TalkPlaceName = "desk" | "stairs" | "stall" | "ride" | "door";

/** The light tint of each place, for the element that carries the page. */
export const groundClassNames = {
  desk: "[--background:var(--talk-desk)]",
  stairs: "[--background:var(--talk-stairs)]",
  stall: "[--background:var(--talk-stall)]",
  ride: "[--background:var(--talk-ride)]",
  door: "[--background:var(--talk-door)]",
} as const satisfies Readonly<Record<TalkPlaceName, string>>;

/**
 * One screen of a talk, as high as the phone. The foot never moves, the picture gives way first when there is much to
 * read, and then the middle scrolls. On a laptop the picture stands on the left over the full height.
 */
export function TalkScreen({ ground, isDark = false, moves, children }: TalkScreenProps) {
  return (
    <main
      data-slot="talk-screen"
      data-ground={ground}
      data-moves={moves}
      className={cn(
        "flex h-dvh flex-col overflow-hidden bg-background text-foreground compact:[--talk-largest-in-rows:25]",
        "lg:grid lg:grid-cols-[minmax(0,740fr)_minmax(0,700fr)] lg:grid-rows-[minmax(0,1fr)_auto] lg:*:data-[slot=place]:row-span-2",
        ground !== undefined && groundClassNames[ground],
        isDark && "dark",
      )}
    >
      {children}
    </main>
  );
}

export interface TalkGroundProps {
  /** What the Learner hears: a `SpeakerCard`. It lies over the lower edge of the picture. */
  card?: ReactNode;
  /**
   * The name of what stands here, another one also after "Help". The words then fade in, and the card stays as it is.
   */
  screen?: string;
  /** What the Learner says or decides. */
  children: ReactNode;
}

/** The middle of a talk. What was heard stands on the card, and what the Learner says stands under it. */
export function TalkGround({ card, screen, children }: TalkGroundProps) {
  const hasCard = Boolean(card);
  return (
    <div
      data-slot="talk-middle"
      data-ride-scroller=""
      className={cn(
        "relative z-10 flex min-h-0 flex-1 basis-auto flex-col overflow-x-hidden overflow-y-auto overscroll-contain [mask-image:linear-gradient(to_top,transparent,black_12px)]",
        "lg:mx-auto lg:w-full lg:max-w-125",
        hasCard && "-mt-11.5 pt-4 compact:-mt-9.5 lg:mt-0 lg:pt-16",
      )}
    >
      {hasCard && <div className="shrink-0 lg:mt-auto">{card}</div>}
      <div
        key={screen}
        data-slot="talk-ground"
        className={cn(
          "my-auto flex shrink-0 animate-meaning-in flex-col [animation-duration:160ms] gap-2.5 px-6 pt-5 pb-4 compact:gap-2 compact:pt-3 compact:pb-3",
          hasCard && "lg:mt-0 lg:pt-8",
        )}
      >
        {children}
      </div>
    </div>
  );
}

export interface GroundTextProps {
  /** A sentence before the large one, such as "Tell her:" or what happens in the street. */
  over?: ReactNode;
  /** `line` is what the Learner says, and `question` everything else. */
  size: "line" | "question";
  /** What stands at the end of the line, such as Play. */
  beside?: ReactNode;
  children: string;
}

/** The large words of a screen, which are its title. */
export function GroundText({ over, size, beside, children }: GroundTextProps) {
  const isLong = children.length > mostLettersInLargeLine;
  return (
    <div>
      {over !== undefined && (
        <p tabIndex={-1} className="text-ui-lead text-balance text-muted-foreground outline-none">
          {over}
        </p>
      )}
      <div
        className={cn(
          "flex flex-wrap items-center gap-x-3 gap-y-2",
          over !== undefined && "pt-1.5",
        )}
      >
        <h1
          tabIndex={-1}
          className={cn(
            "min-w-0 flex-1 basis-[7.5rem] text-balance outline-none",
            size === "question" ? questionType : isLong ? heardType : lineType,
          )}
        >
          {children}
        </h1>
        {beside}
      </div>
    </div>
  );
}

export interface ThaiWordProps {
  word: LineWord;
}

/** A word by sound within a sentence, in the colours of its tones. */
export function ThaiWord({ word }: ThaiWordProps) {
  return (
    <span className="font-sound text-[1.04em]/none font-semibold whitespace-nowrap">
      <SpelledLine syllables={word.syllables} />
    </span>
  );
}

const mostLettersInLargeLine = 24;

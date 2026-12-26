import type { DishSentence } from "@streetthai/content";
import { useEffect, useRef, useState } from "react";
import type { ClipPlayback } from "../../audio/use-clip-playback.ts";
import { pillClassName, ShowThaiSheet, showThaiGutter } from "../../components/show-thai-sheet.tsx";
import { ThaiToShow } from "../../components/thai-to-show.tsx";
import { Sheet, SheetTrigger } from "../../components/ui/sheet.tsx";
import { useStageWindow } from "../../stage/stage-window.ts";
import { notEverything } from "./dish-words.ts";
import { useShownInHistory } from "../../lib/shown-in-history.ts";
import { cn } from "../../lib/utils.ts";

export interface ShowTheVendorProps {
  name: string;
  description: string;
  sentence: DishSentence;
  /** What the Learner asks for after the order, each on rows of its own, and what they mean. */
  after?: readonly DishSentence[];
  afterMeanings?: readonly string[];
  /** The dish page's own playback, so a clip goes on when the screen opens or closes. */
  playback: ClipPlayback;
}

/**
 * The Show the vendor button and the full screen it opens: the stored Thai sentence as large
 * as the phone allows, the dish name for the learner, and Play. Only the words scroll. Closing gives
 * the focus back to the button. The browser's Back closes it too.
 */
export function ShowTheVendor({
  name,
  description,
  sentence,
  after = [],
  afterMeanings = [],
  playback,
}: ShowTheVendorProps) {
  return (
    <Sheet {...useShownInHistory("vendor")}>
      <SheetTrigger
        className={cn(pillClassName, "min-w-0 flex-1 bg-primary text-primary-foreground")}
      >
        Show the vendor
      </SheetTrigger>
      <ShowThaiSheet
        title="Show the vendor"
        playback={playback}
        clipSource={sentence.clip?.source}
        {...(after.length > 0 && { playLabel: playWith(after.length) })}
      >
        <VendorWords
          name={name}
          description={description}
          sentence={sentence}
          after={after}
          afterMeanings={afterMeanings}
        />
      </ShowThaiSheet>
    </Sheet>
  );
}

interface VendorWordsProps {
  name: string;
  description: string;
  sentence: DishSentence;
  after: readonly DishSentence[];
  afterMeanings: readonly string[];
}

function VendorWords({ name, description, sentence, after, afterMeanings }: VendorWordsProps) {
  const page = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [moreBelow, setMoreBelow] = useState(false);
  const { height } = useStageWindow();
  const isOneOfMany = after.length > 1 && height < tallPhone;

  useEffect(() => {
    if (end.current === null) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry !== undefined) setMoreBelow(!entry.isIntersecting);
      },
      { root: page.current, rootMargin: everythingAbove },
    );
    observer.observe(end.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={page}
        data-slot="vendor-words"
        className={cn(showThaiGutter, "min-h-0 flex-1 overflow-y-auto overscroll-contain pt-2")}
      >
        <p className="text-ui-sm text-muted-foreground">In Thai (for the vendor)</p>
        <ThaiToShow line={sentence} isOneOfMany={isOneOfMany} />
        {after.map((line) => (
          <div key={line.thai} className={isOneOfMany ? "pt-1" : "pt-5"}>
            <ThaiToShow line={line} isOneOfMany={isOneOfMany} />
          </div>
        ))}
        <p className="pt-7 text-ui-sm text-muted-foreground">Your order (for you)</p>
        <p className="pt-1 text-ui-md font-medium wrap-anywhere">{name}</p>
        {afterMeanings.map((meaning) => (
          <p key={meaning} className="text-ui-md font-medium">
            {meaning}
          </p>
        ))}
        <p className="text-ui-md text-pretty wrap-anywhere">{description}</p>
        <p className="pt-1 text-ui-md text-pretty">{notEverything}</p>
        <div ref={end} className="h-px" />
        <div className="h-4" />
      </div>
      {moreBelow && (
        <p
          aria-hidden="true"
          data-slot="more-below"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-background pt-2 text-ui-md font-medium"
        >
          More below
          <svg
            viewBox="0 0 24 24"
            className="size-4.5 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M7 10l5 5 5-5" />
          </svg>
        </p>
      )}
    </div>
  );
}

/** What Play says when it says the order and the changes. */
export function playWith(changes: number): string {
  return changes > 1 ? "Play all out loud" : "Play both out loud";
}

/** From this height, in px, three lines stand whole at their full size. */
const tallPhone = 780;

/** Words that were scrolled past are not below. */
const everythingAbove = "100000px 0px 0px 0px";

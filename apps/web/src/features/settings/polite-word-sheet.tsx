import { politeWords } from "@streetthai/content";
import { ToneSyllables } from "../../components/tone-syllables.tsx";
import {
  BottomSheet,
  BottomSheetContent,
  BottomSheetDescription,
  BottomSheetHeader,
  BottomSheetTrigger,
} from "../../components/ui/bottom-sheet.tsx";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import {
  PoliteWordChoice,
  WhoSaysWhich,
  type PoliteWordChoiceProps,
} from "../learner/polite-word-choice.tsx";
import { settingsRowClassName } from "./settings-row.tsx";

/** What Settings says while the Learner has not chosen a polite word. The app then says the one for men. */
export const notSet = "Not set";

export type PoliteWordRowProps = PoliteWordChoiceProps;

/**
 * The polite word in Settings, and the sheet that changes it. A tap on a line picks it and plays the
 * sample once in that voice, while the ball rides its strokes.
 */
export function PoliteWordRow({ audio, chosen, onChoose, sample, motion }: PoliteWordRowProps) {
  const word = chosen === undefined ? undefined : politeWords[chosen];

  return (
    <BottomSheet>
      <BottomSheetTrigger
        className={cn(settingsRowClassName, word !== undefined && "min-h-19 items-start py-1.5")}
      >
        <span
          className={cn(
            "flex min-w-0 flex-1 flex-wrap justify-between gap-x-3.5",
            word === undefined && "items-center",
          )}
        >
          <span className={cn("text-ui-lead", word !== undefined && "pt-1.75")}>Polite word</span>{" "}
          {word === undefined ? (
            <span className="text-ui-md text-muted-foreground">{notSet}</span>
          ) : (
            <>
              <span lang="th" className="sr-only">
                {word.thai}
              </span>
              <span aria-hidden="true">
                <ToneSyllables syllables={[word.syllable]} size="list" />
              </span>
            </>
          )}
        </span>
        <Chevron
          direction="forward"
          className={cn("size-4.5 shrink-0 text-muted-foreground", word !== undefined && "mt-2.5")}
        />
      </BottomSheetTrigger>
      <BottomSheetContent>
        <BottomSheetHeader title="Polite word" />
        <BottomSheetDescription className="px-6 pb-5 text-ui-md">
          <WhoSaysWhich />
        </BottomSheetDescription>
        <PoliteWordChoice
          audio={audio}
          chosen={chosen}
          onChoose={onChoose}
          sample={sample}
          motion={motion}
        />
      </BottomSheetContent>
    </BottomSheet>
  );
}

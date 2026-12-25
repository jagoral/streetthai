import type { FirstConversation } from "@streetthai/content";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { asCopy, countryName } from "./conversation-copy.ts";

export interface AnswersProps {
  /** Whether Bee asks for the country, and not for the work. */
  asksCountry: boolean;
  conversation: FirstConversation;
  isWide: boolean;
  onCountry: (id: string) => void;
  onOccupation: (id: string) => void;
}

/** What the Learner can answer Bee. They stand in the place of the player, and one of them goes on. */
export function Answers({
  asksCountry,
  conversation: { countries, occupations },
  isWide,
  onCountry,
  onOccupation,
}: AnswersProps) {
  const label = asksCountry ? "Choose your country" : "Choose your answer";
  return (
    <div
      role="group"
      aria-label={label}
      data-question=""
      data-enters=""
      className={cn("relative z-2 shrink-0", isWide ? "pb-4" : asksCountry ? "pb-5" : "pb-1.5")}
    >
      <p className="text-ui-sm text-muted-foreground lg:text-ui-md">{label}</p>
      {asksCountry ? (
        <div
          className={cn(
            "gap-2 pt-2 lg:pt-3",
            isWide
              ? "flex flex-wrap lg:gap-1.5 xl:gap-2"
              : "grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.5rem),1fr))]",
          )}
        >
          {countries.map(({ id, meaning }) => (
            <button
              key={id}
              type="button"
              onClick={() => onCountry(id)}
              className={cn(
                answerClassName,
                isWide ? "rounded-[1.25rem] px-2.5 xl:px-4" : "px-1.5",
              )}
            >
              {countryName(meaning)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onCountry("another")}
            className={cn(
              answerClassName,
              isWide ? "rounded-[1.25rem] px-2.5 xl:px-4" : "col-span-full px-1.5",
            )}
          >
            Another country
          </button>
        </div>
      ) : (
        <>
          <div className={cn("flex pt-1", isWide ? "flex-wrap gap-3 pt-3" : "flex-col gap-1.5")}>
            {occupations.map(({ id, meaning }, index) => (
              <button
                key={id}
                type="button"
                aria-keyshortcuts={isWide ? `${index + 1}` : undefined}
                onClick={() => onOccupation(id)}
                className={cn(
                  answerClassName,
                  "justify-between gap-3.5 text-left",
                  isWide ? "min-h-17 rounded-3xl px-4.5" : "pr-3.5 pl-4",
                )}
              >
                {asCopy(meaning)}
                {isWide ? (
                  <KeyHint>{`${index + 1}`}</KeyHint>
                ) : (
                  <Chevron direction="forward" className="size-5 shrink-0 text-muted-foreground" />
                )}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onOccupation("none")}
            className="flex min-h-11 touch-control items-center text-ui-md text-muted-foreground"
          >
            None of these
          </button>
        </>
      )}
    </div>
  );
}

const answerClassName =
  "flex min-h-11 touch-control items-center justify-center rounded-2xl bg-card py-1.5 text-ui-lead font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-97 motion-reduce:active:scale-100 lg:min-h-14 forced-colors:outline-1 forced-colors:outline-solid";

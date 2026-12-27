import type { ConversationCard, FirstConversation } from "@streetthai/content";
import { useEffect, useState } from "react";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { KeyHint } from "../../stage/stage-controls.tsx";
import { afterTime } from "../price-drill/after-time.ts";
import { asCopy, countryName } from "./conversation-copy.ts";

export interface AnswersProps {
  /** Whether Bee asks for the country, and not for the work. */
  asksCountry: boolean;
  /** The country that the Learner said before, when they come back to the question. */
  chosen: string | undefined;
  /** What they wrote for a country that no list has. */
  ownCountry: string;
  /** Whether the second list of countries or jobs stands in the place of the first. */
  showsMore: boolean;
  conversation: FirstConversation;
  isWide: boolean;
  motion: RideMotion;
  onCountry: (id: string) => void;
  /** Hears "Another country" or "Another job" while there is a second list. */
  onMore: () => void;
  onOccupation: (id: string) => void;
}

/**
 * What the Learner can answer Bee. They stand in the place of the player, and one of them goes on. At first
 * they take no tap, because the second half of a double tap on Next would answer for the Learner.
 */
export function Answers({
  asksCountry,
  chosen,
  ownCountry,
  showsMore,
  conversation,
  isWide,
  motion,
  onCountry,
  onMore,
  onOccupation,
}: AnswersProps) {
  const [isOpen, setOpen] = useState(false);
  useEffect(() => afterTime(motion, opensAfter, () => setOpen(true)), [motion]);
  const { occupations, moreOccupations } = conversation;
  const [first, more] = asksCountry
    ? ["Choose your country", "More countries"]
    : ["Choose your answer", "More jobs"];
  const hasMore = moreOccupations.length > 0;
  const label = showsMore ? more : first;
  const name = `answers-${asksCountry ? "country" : "work"}${showsMore ? "-more" : ""}`;
  return (
    <div
      role="group"
      aria-label={label}
      data-question=""
      data-guarded={!isOpen}
      onClickCapture={(event) => {
        if (!isOpen) event.stopPropagation();
      }}
      data-glide={name}
      data-enters=""
      className={cn("relative z-2 shrink-0", isWide ? "pb-4" : asksCountry ? "pb-5" : "pb-1.5")}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p
          data-slot="answers-title"
          tabIndex={-1}
          className="text-ui-sm text-muted-foreground outline-none lg:text-ui-md"
        >
          {label}
        </p>
        {asksCountry && conversation.moreCountries.length > 0 && (
          <button
            type="button"
            onClick={() => onCountry("another")}
            className="-my-2 flex min-h-11 touch-control items-center text-ui-md underline underline-offset-4"
          >
            Write your country
          </button>
        )}
      </div>
      {asksCountry ? (
        <Countries
          conversation={conversation}
          chosen={chosen}
          ownCountry={ownCountry}
          showsMore={showsMore}
          isWide={isWide}
          onCountry={onCountry}
          onMore={onMore}
        />
      ) : (
        <>
          <div
            className={cn(
              "flex pt-1",
              isWide
                ? cn("flex-wrap", hasMore ? "gap-2 pt-2" : "gap-3 pt-3")
                : "@container flex-col gap-1.5",
            )}
          >
            {(showsMore ? moreOccupations : occupations).map(({ id, meaning }, index) => (
              <button
                key={id}
                type="button"
                aria-keyshortcuts={isWide ? `${index + 1}` : undefined}
                onClick={() => onOccupation(id)}
                className={jobClassName(isWide, hasMore)}
              >
                {asCopy(meaning)}
                {isWide ? <KeyHint>{`${index + 1}`}</KeyHint> : forward}
              </button>
            ))}
            {!showsMore && hasMore && (
              <button
                type="button"
                data-slot="more-answers"
                onClick={onMore}
                className={jobClassName(isWide, hasMore)}
              >
                Another job
                {forward}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onOccupation("none")}
            className="flex min-h-11 touch-control items-center text-left text-ui-md text-muted-foreground underline underline-offset-4"
          >
            None of these. Go on without an answer.
          </button>
        </>
      )}
    </div>
  );
}

interface CountriesProps extends Pick<
  AnswersProps,
  "conversation" | "chosen" | "ownCountry" | "showsMore" | "isWide" | "onCountry" | "onMore"
> {}

function Countries({
  conversation: { countries, moreCountries },
  chosen,
  ownCountry,
  showsMore,
  isWide,
  onCountry,
  onMore,
}: CountriesProps) {
  const further = moreCountries.find(({ id }) => id === chosen);
  const isAnother = chosen === "another";
  const another = further === undefined ? isAnother && ownCountry : countryName(further.meaning);
  const button = (isChosen: boolean, className: string) =>
    cn(
      answerClassName,
      isWide ? "rounded-[1.25rem] px-2.5 xl:px-4" : className,
      isChosen && "inset-ring-2 inset-ring-primary",
    );
  return (
    <div
      className={cn(
        "gap-2 pt-2 lg:pt-3",
        isWide
          ? "flex flex-wrap lg:gap-1.5 xl:gap-2"
          : showsMore
            ? "grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.75rem),1fr))]"
            : "grid grid-cols-[repeat(auto-fit,minmax(min(100%,5.5rem),1fr))]",
      )}
    >
      {(showsMore ? moreCountries : countries).map(({ id, meaning }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === chosen}
          onClick={() => onCountry(id)}
          className={button(id === chosen, "px-1.5")}
        >
          {nameIn(showsMore, meaning)}
        </button>
      ))}
      {showsMore ? null : moreCountries.length === 0 ? (
        <button
          type="button"
          onClick={() => onCountry("another")}
          className={button(isAnother, "col-span-full px-1.5")}
        >
          Another country
        </button>
      ) : (
        <button
          type="button"
          data-slot="more-answers"
          onClick={onMore}
          className={button(isAnother || further !== undefined, "col-span-full gap-1.5 px-1.5")}
        >
          <span className="min-w-0 wrap-anywhere">
            Another country{another ? `: ${another}` : ""}
          </span>
          <Chevron direction="forward" className="size-4.5 shrink-0 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}

/** The second list is long and in the order of the alphabet, so "the Netherlands" stands there under N. */
function nameIn(isMore: boolean, meaning: ConversationCard["meaning"]): string {
  const name = countryName(meaning);
  return isMore ? name.replace(/^The /u, "") : name;
}

/** Two rows of answers are lower than one, so that they fit a laptop. */
function jobClassName(isWide: boolean, hasMore: boolean): string {
  return cn(
    answerClassName,
    "justify-between gap-3.5 text-left",
    isWide ? cn("rounded-3xl px-4.5", !hasMore && "min-h-17") : "pr-[14px] pl-[16px]",
  );
}

/** It gives its room to the words where large text leaves none for both. */
const forward = (
  <Chevron
    direction="forward"
    className="size-5 shrink-0 text-muted-foreground @max-[160px]:hidden"
  />
);

/** In ms, as Start on the landing page. */
const opensAfter = 740;

const answerClassName =
  "flex min-h-11 touch-control items-center justify-center rounded-2xl bg-card py-1.5 text-ui-lead font-medium text-card-foreground transition-[scale,background-color] duration-120 ease-settle hover:bg-muted active:scale-97 motion-reduce:active:scale-100 lg:min-h-14 forced-colors:outline-1 forced-colors:outline-solid";

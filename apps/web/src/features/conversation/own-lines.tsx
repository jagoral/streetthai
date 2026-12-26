import { conversationTopicTitle } from "@streetthai/content";
import type { RefObject } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { ConversationLine } from "./conversation-line.tsx";
import { asCopy, failedText, meaningOfStep, spokenLine } from "./conversation-copy.ts";
import type { ConversationRun } from "./conversation-run.ts";
import type { ConversationStep } from "./conversation-steps.ts";
import type { FittedConversationLine } from "./line-fit.ts";

export interface OwnLinesProps {
  /** Whether the Learner has just talked with Bee from memory. */
  isAfterTalk: boolean;
  steps: readonly ConversationStep[];
  fits: readonly FittedConversationLine[];
  run: ConversationRun;
  heading: RefObject<HTMLHeadingElement | null>;
  isWide: boolean;
  /** Whether the buttons stay at the bottom of the window. A low one has no room for that. */
  hasFixedButtons: boolean;
  onSay: (row: number) => void;
  onTalk: () => void;
  onDone: () => void;
}

/** The ground of what stays at the bottom of a phone. What scrolls under it fades out first. */
export const footerClassName =
  "bg-background before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-5 before:bg-linear-to-t before:from-background before:to-transparent";

/** What the Learner can now say about themselves. A tap on a line plays it. */
export function OwnLines({
  isAfterTalk,
  steps,
  fits,
  run,
  heading,
  isWide,
  hasFixedButtons,
  onSay,
  onTalk,
  onDone,
}: OwnLinesProps) {
  const head = (
    <div data-leaves="">
      <h1
        ref={heading}
        tabIndex={-1}
        data-enters=""
        className={cn(
          "relative z-2 text-balance outline-none",
          isWide ? "text-[2.75rem] leading-13 font-medium tracking-[-0.02em]" : "text-ui-xl",
        )}
      >
        {isAfterTalk ? "You can introduce yourself in Thai." : "These are your lines."}
      </h1>
      <p
        data-enters=""
        className="relative z-2 pt-2 text-ui-md text-balance text-muted-foreground lg:text-ui-lead-lg"
      >
        {run.hasFailed ? (
          <span className="text-destructive">{failedText}</span>
        ) : isAfterTalk ? (
          `Say hello to someone today. Your lines are in the Topic “${conversationTopicTitle}”.`
        ) : (
          "Now talk with Bee from memory. You can show the words at any time."
        )}
      </p>
    </div>
  );
  const buttons = (
    <div
      data-slot="screen-footer"
      className={cn(
        "relative z-3 flex flex-col gap-1",
        isWide
          ? "pt-8"
          : cn("-mx-5 mt-auto px-5 min-[360px]:-mx-6 min-[360px]:px-6 pt-2 pb-1", footerClassName),
        hasFixedButtons && "sticky bottom-0",
      )}
    >
      <button
        type="button"
        onClick={isAfterTalk ? onDone : onTalk}
        className={cn(actionClassName, "bg-primary text-primary-foreground")}
      >
        {isAfterTalk ? "Go to Home" : "Talk with Bee"}
      </button>
      <button
        type="button"
        onClick={isAfterTalk ? onTalk : onDone}
        className="min-h-12 w-full touch-control text-ui-lead font-medium"
      >
        {isAfterTalk ? "Talk with Bee again" : "Go to Home"}
      </button>
    </div>
  );
  const list = (
    <ol data-leaves="" className={cn("list-none", isWide ? "min-w-0 flex-1" : "pt-1.5 pb-4")}>
      {steps.map((step, index) => {
        const line = fits[index];
        const isPlaying = run.saying?.what === index;
        const look = { isOpen: !isPlaying, choices: run.choices };
        const meaning = isPlaying ? asCopy(step.card.meaning) : meaningOfStep(step, run.choices);
        if (line === undefined) return null;
        return (
          <li key={step.key} data-row={index}>
            <button
              type="button"
              aria-label={`${isPlaying ? "Stop" : "Play"}. ${meaning} ${spokenLine(look, step)}`}
              onClick={() => onSay(index)}
              className={cn(
                "block w-full touch-control text-left",
                isWide ? "pt-1" : isAfterTalk ? "pt-1.75" : "pt-2.5",
              )}
            >
              <span
                data-glide={`${step.key}-title`}
                data-enters=""
                className="relative z-2 block wrap-anywhere text-ui-note text-muted-foreground lg:text-ui-lead"
              >
                {meaning}
              </span>
              <ConversationLine
                line={{ ...line, height: line.height - 4 }}
                name={`own-${step.key}`}
                names={step.words.map((_word, at) => `own-${step.key}-${at}`)}
                isFilling={isPlaying && run.saying?.part === "sounds"}
                hasMeanings={false}
              />
            </button>
          </li>
        );
      })}
    </ol>
  );
  if (!isWide)
    return (
      <>
        {head}
        {list}
        {buttons}
      </>
    );
  return (
    <div className="flex flex-1 items-center gap-24 pb-9">
      <div className="w-105 shrink-0">
        {head}
        {buttons}
      </div>
      {list}
    </div>
  );
}

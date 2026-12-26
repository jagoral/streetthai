import type { RefObject } from "react";
import { actionClassName } from "../../components/action-class.ts";
import { cn } from "../../lib/utils.ts";
import { ConversationLine } from "./conversation-line.tsx";
import type { EndPage } from "./conversation-places.ts";
import { endPageCopy, failedText, saidMeaning, spokenLine } from "./conversation-copy.ts";
import { PlayGlyph } from "../steps/step-player.tsx";
import type { ConversationRun } from "./conversation-run.ts";
import { stopsAtGap, type ConversationStep } from "./conversation-steps.ts";
import type { FittedConversationLine } from "./line-fit.ts";

export interface OwnLinesProps {
  page: EndPage;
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
  page,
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
  const {
    title,
    text,
    showsPlay = false,
    buttons: [first, second],
  } = endPageCopy[page];
  const act = { "to-talk": onTalk, away: onDone };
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
        {title}
      </h1>
      <p
        data-enters=""
        className="relative z-2 pt-2 text-ui-md text-balance text-muted-foreground lg:text-ui-lead-lg"
      >
        {run.hasFailed ? <span className="text-destructive">{failedText}</span> : text}
      </p>
      {showsPlay && steps.some(({ line }) => line.clip?.source === "preview") && (
        <p data-enters="" className="relative z-2 pt-1 text-ui-sm text-muted-foreground">
          AI voice
        </p>
      )}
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
        onClick={act[first.leads]}
        className={cn(actionClassName, "bg-primary text-primary-foreground")}
      >
        {first.label}
      </button>
      <button
        type="button"
        onClick={act[second.leads]}
        className="min-h-12 w-full touch-control text-ui-lead font-medium"
      >
        {second.label}
      </button>
    </div>
  );
  const list = (
    <ol
      data-leaves=""
      className={cn(
        "list-none",
        isWide ? "min-w-0 flex-1" : "pt-1.5 pb-4",
        isWide && showsPlay && "max-w-120",
      )}
    >
      {steps.map((step, index) => {
        const line = fits[index];
        const isPlaying = run.saying?.what === index;
        const look = {
          isOpen: !isPlaying || stopsAtGap(step.key, run.choices),
          choices: run.choices,
        };
        const meaning = saidMeaning(step, run.choices, isPlaying);
        if (line === undefined) return null;
        return (
          <li key={step.key} data-row={index}>
            <button
              type="button"
              aria-label={`${isPlaying ? "Stop" : "Play"}. ${meaning} ${spokenLine(look, step)}`}
              onClick={() => onSay(index)}
              className={cn(
                "block w-full touch-control text-left",
                isWide ? "pt-1" : page === "lines" ? "pt-2.5" : "pt-1.75",
                showsPlay && "relative",
                showsPlay && (isWide ? "pt-3" : "[@media(min-height:740px)]:pt-4.5"),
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
              {showsPlay && (
                <span
                  data-enters=""
                  className="absolute right-1 bottom-0 flex items-center text-muted-foreground"
                  style={{ height: line.height - 4 }}
                >
                  <PlayGlyph sounds={isPlaying} className="size-4.5" />
                </span>
              )}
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

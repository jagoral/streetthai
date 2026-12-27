import { Link, useHydrated, useLocation } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import { Chevron } from "../../components/chevron.tsx";
import { cn } from "../../lib/utils.ts";
import { vowelHelp } from "./vowel-help.ts";

export interface LettersWayProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * The way from the first screen of the intro straight to its last one, for a Learner who came from a Word Set
 * because of a letter. The address says so, and it opens the screen again there, in the same place of the history.
 */
export function LettersWay({ className, style }: LettersWayProps) {
  const isHydrated = useHydrated();
  const isOffered = useLocation({ select: ({ state }) => state.offersLetters === true });
  if (!isHydrated || !isOffered) return null;
  return (
    <Link
      to="/sounds"
      hash={lettersAddress}
      state={{ skipsScreens: true }}
      replace
      resetScroll={false}
      hashScrollIntoView={false}
      data-slot="letters-way"
      className={cn(
        "-m-2 flex min-h-11 flex-col justify-center rounded-2xl p-2 text-[0.9375rem] leading-5 font-medium touch-control active:bg-muted",
        className,
      )}
      style={style}
    >
      <span>New letters</span>{" "}
      <span className="whitespace-nowrap">
        <span className="font-sound text-[1.25rem] leading-7 font-semibold [word-spacing:0.2em]">
          {Object.keys(vowelHelp).join(" ")}
        </span>
        <Chevron
          direction="forward"
          className="ml-1 inline size-4 align-[-0.1875rem] text-muted-foreground"
        />
      </span>
    </Link>
  );
}

/** The screen of the new vowel letters in the address, which counts from 1. */
const lettersAddress = "4";

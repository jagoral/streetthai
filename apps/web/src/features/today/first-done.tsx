import type { Voice } from "@streetthai/content";
import { Link, useRouteContext } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useClipPlayback } from "../../audio/use-clip-playback.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ClipError } from "../../components/play-button.tsx";
import { cn } from "../../lib/utils.ts";
import { useHere } from "../../lib/came-from.tsx";
import {
  idsOfVisit,
  visitLines,
  type VisitLine,
  type VisitLines,
} from "../first-visit/visit-lines.ts";
import type { Soup } from "../first-visit/visit-run.ts";
import { SoundsInRow } from "../lines/sounds-in-row.tsx";
import { where } from "../three-places/where.ts";
import { useSaidSyllable } from "../words/use-said-syllable.ts";
import { useLowPhone } from "../talk-page/use-media.ts";
import { PlainSheet } from "./plain-sheet.tsx";
import type { FirstDone } from "./first-today.ts";

export interface FirstDoneListProps {
  done: FirstDone;
  soup: Soup;
  voice: Voice;
}

/** The lines of the first visit under "Done for now.", and the question that stays open. */
export function FirstDoneList({ done, soup, voice }: FirstDoneListProps) {
  const lines = useVisitLines();
  const [isOpen, setIsOpen] = useState(false);
  const isLow = useLowPhone();
  const here = useHere("Today");
  const understood = lines === undefined ? [] : onlyUnderstood(lines, soup);
  const first = isLow && done.hasUnderstood ? done.lines.slice(0, linesOnLowPhone) : done.lines;
  const rest = done.lines.slice(first.length);
  return (
    <>
      {done.title !== undefined && (
        <section className="pt-2 compact:pt-1" aria-label={done.title}>
          <p className="pb-2 text-ui-lead compact:pb-1.5">{done.title}</p>
          <div className="rounded-3xl bg-card px-4 py-1 compact:px-3 text-card-foreground">
            <ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-x-4 compact:gap-x-3">
              {first.map((line) => (
                <li key={line} className="min-h-14 border-b border-border">
                  {lines !== undefined && <HearLine said={lines.own(line, voice)} />}
                </li>
              ))}
            </ul>
            {done.hasUnderstood && (
              <button type="button" className={moreClassName} onClick={() => setIsOpen(true)}>
                {rest.length === 0
                  ? "And you understood 5 more"
                  : `${rest.length + 5} more from today`}
                <Chevron direction="forward" className="size-5 shrink-0" />
              </button>
            )}
            {done.hasMore && (
              <Link to={where.lines} state={here} className={moreClassName}>
                All your lines
                <Chevron direction="forward" className="size-5 shrink-0" />
              </Link>
            )}
          </div>
        </section>
      )}
      <h2 className="pt-5 text-ui-xl font-medium text-balance compact:pt-2.5 compact:text-ui-lg">
        {done.next}
      </h2>
      <p className="pt-1 text-ui-lead text-muted-foreground compact:pt-0">{done.comfort}</p>
      <PlainSheet
        title={rest.length === 0 ? "You understood these" : "The rest of today"}
        isOpen={isOpen}
        onOpenChange={setIsOpen}
      >
        {rest.length > 0 && lines !== undefined && (
          <ul className="mb-3 divide-y divide-border rounded-3xl bg-muted px-4">
            {rest.map((line) => (
              <li key={line}>
                <HearLine said={lines.own(line, voice)} />
              </li>
            ))}
          </ul>
        )}
        <ul className="divide-y divide-border">
          {understood.map((said) => (
            <li key={said.line.thai}>
              <HearLine said={said} />
            </li>
          ))}
        </ul>
      </PlainSheet>
    </>
  );
}

interface HearLineProps {
  said: VisitLine;
}

/** A line that says itself, wherever somebody taps it. */
function HearLine({ said: { line, meaning } }: HearLineProps) {
  const { audio } = useRouteContext({ from: "__root__" });
  const playback = useClipPlayback({ audio, url: line.clip?.url });
  const saidAt = useSaidSyllable({ playback, line, isOn: true });
  const isPlaying = playback.status === "playing";
  return (
    <>
      <button
        type="button"
        data-practice=""
        aria-label={`Play: ${meaning}`}
        aria-pressed={isPlaying}
        onClick={playback.toggle}
        className="flex min-h-14 w-full items-center gap-1 py-1.5 text-left touch-control transition-opacity duration-120 ease-settle active:opacity-60"
      >
        <span className="min-w-0 flex-1">
          <SoundsInRow syllables={line.syllables} saidAt={saidAt} />
          <span className="block text-ui-note text-muted-foreground">{meaning}</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="size-4.5 shrink-0"
          fill="currentColor"
        >
          {isPlaying ? (
            <rect x="7" y="7" width="10" height="10" rx="2" />
          ) : (
            <path d="M8 5.5v13l10.5-6.5z" />
          )}
        </svg>
      </button>
      <ClipError playback={playback} className="pb-1 text-left" />
    </>
  );
}

/** What others said, and the word of the other soup. */
function onlyUnderstood(lines: VisitLines, soup: Soup): readonly VisitLine[] {
  return [
    lines.soup(soup === "spicy" ? "mild" : "spicy", "female"),
    lines.isItSpicy,
    lines.ploySays[1],
    lines.ployHasEaten,
    lines.ployGives[0],
  ];
}

function useVisitLines(): VisitLines | undefined {
  const { content } = useRouteContext({ from: "__root__" });
  const [lines, setLines] = useState<VisitLines>();
  useEffect(() => {
    let isCurrent = true;
    content.loadTalkLines(idsOfVisit).then(
      (loaded) => isCurrent && setLines(visitLines(loaded)),
      () => {},
    );
    return () => {
      isCurrent = false;
    };
  }, [content]);
  return lines;
}

const linesOnLowPhone = 4;

const moreClassName = cn(
  "flex min-h-12 w-full items-center justify-between gap-3 text-left text-ui-lead touch-control transition-opacity duration-120 ease-settle active:opacity-60",
);

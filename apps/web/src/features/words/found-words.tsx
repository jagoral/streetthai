import {
  phraseGate,
  type ContentCatalog,
  type Voice,
  type WordSetSummary,
} from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useCallback, useId, useState, type ReactNode } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { LockIcon } from "../../components/lock-icon.tsx";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { countFound, type Found, type FoundWord } from "./find-words.ts";
import { hasLanes } from "./set-words.ts";
import { useFoundCards } from "./use-found-cards.ts";
import { WaitingWordRow, WordRow } from "./word-row.tsx";

/** What the words that were found need to show their Thai and to play. */
export interface FoundWordsSource {
  readonly content: Pick<ContentCatalog, "loadWordSet">;
  readonly clock: Pick<Clock, "sleep">;
  readonly audio: AudioPlayer;
  readonly voice: Voice;
  /** The Learner's access, or `undefined` while the app does not know it. It decides what plays. */
  readonly access: ListAccess | undefined;
  readonly motion?: RideMotion | undefined;
}

export interface FoundWordsProps {
  found: Found;
  source: FoundWordsSource;
  /** The rows of the sets that were found. */
  children: ReactNode;
}

/**
 * The result of the field "Find a word": the words, which play in place and say which set they are from, and
 * then the sets. A locked word shows no Thai and leads to the Thailand Pass.
 */
export function FoundWords({ found, source, children }: FoundWordsProps) {
  const { content, clock, access, ...row } = source;
  const [last, setLast] = useState<string | undefined>(undefined);
  const isOpen = (set: WordSetSummary) => phraseGate(set, access) === "open";
  const openSets = new Set(found.words.filter(({ set }) => isOpen(set)).map(({ set }) => set.id));
  const { cards, failed, retry } = useFoundCards({ content, clock, setIds: [...openSets] });
  const shown = found.words.flatMap(({ word }) => cards.get(word.id) ?? []);
  const lanes = hasLanes(shown);
  const tap = useCallback((_index: number, id: string) => {
    setLast(id);
    return false;
  }, []);
  const isNothing = found.words.length + found.sets.length === 0;

  return (
    <>
      <p role="status" className={isNothing ? "px-4 pt-3 text-ui-lead text-pretty" : "sr-only"}>
        {isNothing ? "No word found. Try another English word." : countFound(found)}
      </p>
      {found.words.length > 0 && (
        <FoundPart heading="Words">
          {failed.size > 0 && (
            <div role="alert" className="flex flex-col items-start px-4 pb-2 text-ui-sm">
              <p>The Thai words did not load.</p>
              <button
                type="button"
                onClick={retry}
                className="-ml-3 min-h-11 rounded-full px-3 font-medium touch-control active:bg-muted"
              >
                Try again
              </button>
            </div>
          )}
          <ul className="word-rows @container">
            {found.words.map(({ set, word }, index) => {
              const card = cards.get(word.id);
              if (!isOpen(set) || failed.has(set.id)) {
                return (
                  <SilentRow
                    key={word.id}
                    set={set}
                    word={word}
                    isLocked={phraseGate(set, access) === "locked"}
                  />
                );
              }
              return card === undefined ? (
                <WaitingWordRow key={word.id} {...word} index={index} from={set.title} />
              ) : (
                <WordRow
                  key={word.id}
                  card={card}
                  from={set.title}
                  index={index}
                  isLast={word.id === last}
                  onTap={tap}
                  lanes={lanes}
                  isLate
                  {...alone}
                  {...row}
                />
              );
            })}
          </ul>
        </FoundPart>
      )}
      {found.sets.length > 0 && <FoundPart heading="Sets">{children}</FoundPart>}
    </>
  );
}

/** A row that Play all never touches. */
const alone = {
  step: undefined,
  turn: 0,
  isPassedOver: false,
  onHeard: () => {},
  onBroken: () => {},
};

interface FoundPartProps {
  heading: string;
  children: ReactNode;
}

function FoundPart({ heading, children }: FoundPartProps) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} className="shrink-0 pt-3.5">
      <h2 id={headingId} className="px-4 pb-1 text-ui-sm font-medium text-muted-foreground">
        {heading}
      </h2>
      {children}
    </section>
  );
}

interface SilentRowProps extends FoundWord {
  isLocked: boolean;
}

/** A word without its Thai. A locked one leads to the Thailand Pass, any other to its set. */
function SilentRow({ set, word, isLocked }: SilentRowProps) {
  return (
    <li data-slot="silent-word-row">
      <Link
        {...(isLocked
          ? ({ to: "/plans", search: { set: set.id } } as const)
          : ({ to: "/phrases/words/$id", params: { id: set.id } } as const))}
        aria-label={[word.meaning, set.title, ...(isLocked ? ["locked"] : [])].join(", ")}
        className="flex min-h-16 items-center rounded-[20px] py-2 pl-4 transition-colors duration-120 ease-settle wrap-anywhere touch-control hover:bg-muted active:bg-tab-pill"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-ui-lead text-muted-foreground">{word.meaning}</span>
          <span className="text-ui-sm text-muted-foreground">{set.title}</span>
        </span>
        {isLocked && (
          <span className="flex size-11 shrink-0 items-center justify-center text-muted-foreground">
            <LockIcon className="size-4.5" />
          </span>
        )}
      </Link>
    </li>
  );
}

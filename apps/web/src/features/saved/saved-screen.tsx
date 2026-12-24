import { phraseGate, type ContentCatalog, type Voice } from "@streetthai/content";
import { Link } from "@tanstack/react-router";
import { useLayoutEffect, useRef, useState } from "react";
import type { AudioPlayer } from "../../audio/audio-player.ts";
import type { Clock } from "../../billing/clock.ts";
import type { ListAccess } from "../../billing/last-access.ts";
import { iconButtonClassName } from "../../components/action-class.ts";
import { Chevron } from "../../components/chevron.tsx";
import { ScreenFrame } from "../../components/screen-frame.tsx";
import { openerIn, type FocusReturn } from "../../lib/focus-return.ts";
import { asTitle } from "../../lib/as-title.ts";
import { fadeChange } from "../../lib/screen-change.ts";
import type { RideMotion } from "../../ride/ride-motion.ts";
import { isPlainClick } from "../../stage/list-stage.tsx";
import type { StageMemory } from "../../stage/stage-memory.ts";
import { LockedPhraseLink, PhraseRow, PlainRow } from "../phrases/phrase-row.tsx";
import { usePhraseCards } from "../phrases/use-phrase-cards.ts";
import { EmptyBookmark } from "./empty-bookmark.tsx";
import type { SavedRow } from "./saved-rows.ts";
import { nothingSavedHelp, nothingSavedTitle, savedNotice, savedTitle } from "./saved-words.ts";

export interface SavedScreenProps {
  /** `undefined` while the device's saves are not loaded. */
  rows: readonly SavedRow[] | undefined;
  /** The library, which loads only the cards of the saved phrases that are open. */
  content: ContentCatalog;
  clock: Pick<Clock, "sleep">;
  audio: AudioPlayer;
  voice: Voice;
  motion?: RideMotion | undefined;
  access: ListAccess | undefined;
  focusReturn: FocusReturn;
  /** Keeps which row played or was opened last, for the way back. */
  memory: Pick<StageMemory, "lastOpen">;
  /** Hears a tap on the arrow back to Phrases. */
  onBack?: () => void;
}

/**
 * Saved on a phone, a pushed screen: the saved phrases, the last saved one first, which play in place as
 * in Phrases. A locked one keeps its place and opens the Paywall.
 */
export function SavedScreen({ rows, onBack, ...list }: SavedScreenProps) {
  const back = useRef<HTMLAnchorElement>(null);
  const { focusReturn } = list;
  useLayoutEffect(() => focusReturn.returnElsewhere("saved", back.current), [focusReturn]);
  return (
    <ScreenFrame
      slot="saved"
      headerClassName="px-3"
      header={
        <Link
          to="/phrases"
          ref={back}
          viewTransition={fadeChange}
          resetScroll={false}
          onClick={(event) => {
            if (isPlainClick(event)) onBack?.();
          }}
          aria-label="Back to Phrases"
          className={iconButtonClassName}
        >
          <Chevron direction="back" className="size-5.5" />
        </Link>
      }
    >
      {rows?.length === 0 ? <NothingSaved /> : <SavedRows rows={rows ?? []} {...list} />}
    </ScreenFrame>
  );
}

interface SavedRowsProps extends Omit<SavedScreenProps, "rows" | "onBack"> {
  rows: readonly SavedRow[];
}

function SavedRows({
  rows,
  content,
  clock,
  audio,
  voice,
  motion,
  access,
  focusReturn,
  memory,
}: SavedRowsProps) {
  const [lastPlayed, setLastPlayed] = useState(memory.lastOpen.get("saved"));
  const playIn = (id: string) => {
    memory.lastOpen.set("saved", id);
    setLastPlayed(id);
  };
  const openIds = rows.filter((row) => phraseGate(row, access) === "open").map(({ id }) => id);
  const { cardOf, isWaiting } = usePhraseCards(content, openIds, clock);
  const shown = isWaiting ? [] : rows;
  const open = openIds.map(cardOf).filter((card) => card !== undefined);
  const activeId = open.find(({ id }) => id === lastPlayed)?.id ?? open[0]?.id;
  const isPreview = open.some(({ lines }) => lines[voice].clip?.source === "preview");

  return (
    <div className="flex flex-col gap-6 px-6 pt-4">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <h1 className="text-ui-xl font-medium">{savedTitle}</h1>
          {isPreview && <p className="text-ui-sm text-muted-foreground">Preview Audio</p>}
        </div>
        {rows.length > 0 && <p className="text-ui-sm text-muted-foreground">{savedNotice}</p>}
      </div>
      <ul className="-mx-3 flex flex-col gap-1">
        {shown.map((row) => {
          const gate = phraseGate(row, access);
          const card = cardOf(row.id);
          if (gate === "open") {
            return card === undefined ? (
              <PlainRow key={row.id} phrase={row} list="saved" />
            ) : (
              <PhraseRow
                key={row.id}
                card={card}
                voice={voice}
                audio={audio}
                motion={motion}
                active={row.id === activeId}
                onPlay={playIn}
                list="saved"
                opener={openerIn("saved", row.id)}
                focusReturn={focusReturn}
              />
            );
          }
          return (
            <li key={row.id} data-slot={`${gate}-row`}>
              {gate === "locked" ? (
                <LockedPhraseLink phrase={row} focusReturn={focusReturn} list="saved" />
              ) : (
                <p className="flex min-h-16 items-center px-3 text-ui-lead text-muted-foreground">
                  {asTitle(row.meaning)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function NothingSaved() {
  return (
    <div className="flex flex-col px-6 pt-4">
      <h1 className="text-ui-xl font-medium">{savedTitle}</h1>
      <div className="flex flex-col items-center gap-7 pt-[min(11.875rem,22.5dvh)] text-center">
        <EmptyBookmark />
        <div className="flex max-w-57.5 flex-col gap-1 text-ui-lead">
          <p className="font-medium">{nothingSavedTitle}</p>
          <p className="text-muted-foreground">{nothingSavedHelp}</p>
        </div>
      </div>
    </div>
  );
}

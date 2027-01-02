import type { ContentCatalog, PhraseSummary } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import type { LeftOldPhrase, StageMemory } from "../../stage/stage-memory.ts";
import type { PlaceStore } from "../topics/places.ts";
import type { MetDaysStore } from "../met-days/met-days.ts";
import { chooseDay, firstLeft, isOpenWith, pass, phrasesOf } from "./end-of-day.ts";
import { missedADay, offerToday, oldLinesBefore } from "./offer.ts";

export interface OldPhrasesSource {
  readonly content: ContentCatalog;
  readonly places: PlaceStore;
  readonly metDays: MetDaysStore;
  readonly hasPaidAccess: boolean | undefined;
  /** Whether the app does not know the access yet. Until then nothing comes back. */
  readonly isWaiting: boolean;
}

/** The phrases from earlier days that come now: the first part of the day, or the one after its Scene. */
export interface OldPhrases {
  /** Whether the device was asked. The server and the first render in the browser know nothing. */
  readonly isKnown: boolean;
  /** Whether they come after the new phrases, as the end of the day. */
  readonly isAfter: boolean;
  /** All of this part, also those that are done. */
  readonly phrases: readonly PhraseSummary[];
  /** The place of the open one, or `undefined` when none is left. */
  readonly at: number | undefined;
  /** How many of this part are neither heard nor left behind today. */
  readonly left: number;
  readonly isLast: boolean;
  /** Whether there is room tomorrow for one more phrase that the Learner did not remember. */
  readonly comesTomorrow: boolean;
  /** Counts the open one as met today. The Learner's place in the Topics stays. */
  readonly hear: () => void;
  readonly miss: (isMissed: boolean) => void;
  /** Leaves the open one for the next one. */
  readonly goOn: () => void;
  /** Remembers the open one, so that the way back from another page leads to it, also when it was heard. */
  readonly keep: () => void;
  /** Leaves all of them for today, without a change on this screen. */
  readonly leave: () => void;
  /** Takes them off this screen. */
  readonly close: () => void;
  /** Asks again, once the Scene of the day has ended on this screen. */
  readonly refresh: () => void;
}

/** Follows the phrases of today through one visit. A later visit goes on at the first one that is left. */
export function useOldPhrases(
  source: OldPhrasesSource,
  memory: Pick<StageMemory, "oldPhrase">,
): OldPhrases {
  const { metDays, isWaiting } = source;
  const isReady = useHydrated() && !isWaiting;
  const [run, setRun] = useState<Run | undefined>(undefined);
  const [kept] = useState(memory.oldPhrase);
  useEffect(() => {
    memory.oldPhrase = undefined;
  }, [memory]);
  if (isReady && run === undefined) setRun(runAt(runFrom(source), source, kept));
  else if (isReady && isOutdated(run ?? noRun, source)) setRun(runFrom(source));
  const [missedId, setMissedId] = useState<string | undefined>(undefined);
  const { phrases, at, isAfter } = run ?? noRun;
  const open = at === undefined ? undefined : phrases[at];
  const following = at === undefined ? undefined : firstLeft(metDays, phrases, at + 1);

  return {
    isKnown: run !== undefined,
    isAfter,
    phrases,
    at,
    left: phrases.filter((_, index) => firstLeft(metDays, phrases, index) === index).length,
    isLast: open !== undefined && following === undefined,
    comesTomorrow: [...metDays.missed()].filter((id) => id !== open?.id).length < missedADay,
    hear() {
      if (open === undefined) return;
      metDays.repeat(open.id);
      if (missedId === open.id) metDays.miss(open.id, true);
    },
    miss(isMissed) {
      if (open === undefined) return;
      metDays.miss(open.id, isMissed);
      setMissedId(isMissed ? open.id : undefined);
    },
    goOn() {
      if (open !== undefined) pass(metDays, [open.id]);
      setRun((last = noRun) => ({ ...last, at: following }));
    },
    keep() {
      if (open !== undefined) memory.oldPhrase = { id: open.id, on: metDays.today() };
    },
    leave: () =>
      pass(
        metDays,
        phrases.map(({ id }) => id),
      ),
    close: () => setRun((last = noRun) => ({ ...last, at: undefined })),
    refresh: () => setRun(runFrom(source)),
  };
}

interface Run {
  readonly isAfter: boolean;
  readonly phrases: readonly PhraseSummary[];
  readonly at: number | undefined;
  /** Whether the Learner had the Pass when the phrases were chosen. */
  readonly hadPass: boolean;
}

const noRun: Run = { isAfter: false, phrases: [], at: undefined, hadPass: false };

/** Whether a phrase of the run is closed by now, or the Pass that has just become known may bring some. */
function isOutdated({ phrases, hadPass }: Run, { hasPaidAccess }: OldPhrasesSource): boolean {
  if (phrases.length === 0) return hasPaidAccess === true && !hadPass;
  return phrases.some((phrase) => !isOpenWith(hasPaidAccess, phrase));
}

/** The run as the Learner left it for another page: it stands at that phrase again. */
function runAt(
  run: Run,
  { content, metDays, hasPaidAccess }: OldPhrasesSource,
  kept: LeftOldPhrase | undefined,
): Run {
  const offer = offerToday(metDays);
  if (kept === undefined || kept.on !== metDays.today() || offer === undefined) return run;
  const isAfter = offer.lines.indexOf(kept.id) >= oldLinesBefore;
  const ids = isAfter ? offer.lines.slice(oldLinesBefore) : offer.lines.slice(0, oldLinesBefore);
  const phrases = phrasesOf(content, ids, hasPaidAccess);
  const at = phrases.findIndex(({ id }) => id === kept.id);
  return at === -1 ? run : { ...run, isAfter, phrases, at };
}

function runFrom({ content, places, metDays, hasPaidAccess }: OldPhrasesSource): Run {
  const isOpen = hasPaidAccess === true;
  const offer = chooseDay({ content, metDays, places: places.read(), hasPaidAccess });
  const before = phrasesOf(content, offer.lines.slice(0, oldLinesBefore), hasPaidAccess);
  const first = { isAfter: false, phrases: before, at: firstLeft(metDays, before, 0) };
  const isEnd =
    offer.until !== undefined && metDays.isToday(metDays.read().get(offer.until)?.last ?? "");
  if (first.at !== undefined || !isEnd) return { ...first, hadPass: isOpen };
  const after = phrasesOf(content, offer.lines.slice(oldLinesBefore), hasPaidAccess);
  return { isAfter: true, phrases: after, at: firstLeft(metDays, after, 0), hadPass: isOpen };
}

import type { ContentCatalog, PhraseSummary } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import type { PlaceStore } from "../topics/places.ts";
import type { MetDaysStore } from "./met-days.ts";
import { offerFrom } from "./offer.ts";
import { oldLines } from "./old-lines.ts";

export interface OldPhrasesSource {
  readonly content: ContentCatalog;
  readonly places: PlaceStore;
  readonly metDays: MetDaysStore;
  readonly hasPaidAccess: boolean | undefined;
  /** Whether the app does not know the access yet. Until then nothing comes back. */
  readonly isWaiting: boolean;
}

/** The phrases from earlier days that come before the new ones today. */
export interface OldPhrases {
  /** Whether the device was asked. The server and the first render in the browser know nothing. */
  readonly isKnown: boolean;
  /** All of today, also those that are done. */
  readonly phrases: readonly PhraseSummary[];
  /** The place of the open one, or `undefined` when none is left for today. */
  readonly at: number | undefined;
  readonly isLast: boolean;
  /** Counts the open one as met today. The Learner's place in the Topics stays. */
  readonly hear: () => void;
  readonly miss: (isMissed: boolean) => void;
  /** Leaves the open one for the next one. */
  readonly goOn: () => void;
  /** Leaves all of them for today, without a change on this screen. */
  readonly leave: () => void;
  /** Takes them off this screen. */
  readonly close: () => void;
}

/** Follows the phrases of today through one visit. A later visit goes on at the first one that is left. */
export function useOldPhrases(source: OldPhrasesSource): OldPhrases {
  const { metDays, isWaiting } = source;
  const isReady = useHydrated() && !isWaiting;
  const [run, setRun] = useState<Run | undefined>(undefined);
  if (isReady && (run === undefined || isOutdated(run, source))) setRun(runFrom(source));
  const [missedId, setMissedId] = useState<string | undefined>(undefined);
  const { phrases, at } = run ?? noRun;
  const open = at === undefined ? undefined : phrases[at];
  const following = at === undefined ? undefined : firstLeft(metDays, phrases, at + 1);

  function pass(ids: readonly string[]): void {
    const offer = metDays.offer();
    if (offer === undefined) return;
    metDays.keepOffer({ ...offer, passed: [...new Set([...offer.passed, ...ids])] });
  }

  return {
    isKnown: run !== undefined,
    phrases,
    at,
    isLast: open !== undefined && following === undefined,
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
      if (open !== undefined) pass([open.id]);
      setRun((last = noRun) => ({ ...last, at: following }));
    },
    leave: () => pass(phrases.map(({ id }) => id)),
    close: () => setRun((last = noRun) => ({ ...last, at: undefined })),
  };
}

interface Run {
  readonly phrases: readonly PhraseSummary[];
  readonly at: number | undefined;
  /** Whether the Learner had the Pass when the phrases were chosen. */
  readonly hadPass: boolean;
}

const noRun: Run = { phrases: [], at: undefined, hadPass: false };

/** Whether a phrase of the run is closed by now, or the Pass that has just become known may bring some. */
function isOutdated({ phrases, hadPass }: Run, { hasPaidAccess }: OldPhrasesSource): boolean {
  if (phrases.length === 0) return hasPaidAccess === true && !hadPass;
  return phrases.some((phrase) => !isOpenWith(hasPaidAccess, phrase));
}

function runFrom({ content, places, metDays, hasPaidAccess }: OldPhrasesSource): Run {
  const isOpen = hasPaidAccess === true;
  const { due } = oldLines({ content, metDays, places: places.read(), hasPaidAccess: isOpen });
  const old = due.filter(({ kind }) => kind === "phrase");
  const offer = offerFrom(old, metDays.missed(), metDays.offer(), metDays.today());
  if (offer !== metDays.offer() && offer.lines.length > 0) metDays.keepOffer(offer);
  const phrases = offer.lines.flatMap(
    (id) => content.phrases.find((one) => one.id === id && isOpenWith(hasPaidAccess, one)) ?? [],
  );
  return { phrases, at: firstLeft(metDays, phrases, 0), hadPass: isOpen };
}

function isOpenWith(hasPaidAccess: boolean | undefined, { access }: PhraseSummary): boolean {
  return hasPaidAccess === true || access === "free";
}

/** The place of the first phrase from `from` on that was neither heard nor left behind today. */
function firstLeft(
  metDays: MetDaysStore,
  phrases: readonly PhraseSummary[],
  from: number,
): number | undefined {
  const passed = metDays.offer()?.passed ?? [];
  const met = metDays.read();
  const today = metDays.today();
  const at = phrases.findIndex(
    ({ id }, index) => index >= from && !passed.includes(id) && (met.get(id)?.last ?? "") < today,
  );
  return at === -1 ? undefined : at;
}

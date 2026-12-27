import type { ContentCatalog, PhraseSummary } from "@streetthai/content";
import { useHydrated } from "@tanstack/react-router";
import { useState } from "react";
import { nextOnHome } from "../topics/next-phrase.ts";
import type { PlaceStore } from "../topics/places.ts";
import type { MetDaysStore } from "./met-days.ts";
import { offerFrom, oldLinesBefore } from "./offer.ts";
import { oldLines } from "./old-lines.ts";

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
  /** Asks again, once the Scene of the day has ended on this screen. */
  readonly refresh: () => void;
}

/** Follows the phrases of today through one visit. A later visit goes on at the first one that is left. */
export function useOldPhrases(source: OldPhrasesSource): OldPhrases {
  const { metDays, isWaiting } = source;
  const isReady = useHydrated() && !isWaiting;
  const [run, setRun] = useState<Run | undefined>(undefined);
  if (isReady && (run === undefined || isOutdated(run, source))) setRun(runFrom(source));
  const [missedId, setMissedId] = useState<string | undefined>(undefined);
  const { phrases, at, isAfter } = run ?? noRun;
  const open = at === undefined ? undefined : phrases[at];
  const following = at === undefined ? undefined : firstLeft(metDays, phrases, at + 1);

  return {
    isKnown: run !== undefined,
    isAfter,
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
      if (open !== undefined) pass(metDays, [open.id]);
      setRun((last = noRun) => ({ ...last, at: following }));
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

/** The end of the day: what comes after the last phrase of its Scene. */
export interface EndOfDay {
  /** The last phrase of the Scene that the day began with. */
  readonly until: string;
  /** Whether only one old phrase is left for it. */
  readonly isOne: boolean;
  /** Leaves the old phrases that would come after it for today. */
  readonly skip: () => void;
}

/** Whether old phrases are left for the end of the day, and where it is. Only the browser knows. */
export function endOfDay({
  content,
  metDays,
  hasPaidAccess,
}: Pick<OldPhrasesSource, "content" | "metDays" | "hasPaidAccess">): EndOfDay | undefined {
  const offer = metDays.offer();
  if (offer?.until === undefined || offer.day !== metDays.today()) return undefined;
  const phrases = phrasesOf(content, offer.lines.slice(oldLinesBefore), hasPaidAccess);
  const left = firstLeft(metDays, phrases, 0);
  if (left === undefined) return undefined;
  const isOne = firstLeft(metDays, phrases, left + 1) === undefined;
  const skip = () =>
    pass(
      metDays,
      phrases.map(({ id }) => id),
    );
  return { until: offer.until, isOne, skip };
}

function pass(metDays: MetDaysStore, ids: readonly string[]): void {
  const offer = metDays.offer();
  if (offer === undefined) return;
  metDays.keepOffer({ ...offer, passed: [...new Set([...offer.passed, ...ids])] });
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

function runFrom({ content, places, metDays, hasPaidAccess }: OldPhrasesSource): Run {
  const isOpen = hasPaidAccess === true;
  const { due } = oldLines({ content, metDays, places: places.read(), hasPaidAccess: isOpen });
  const old = due.filter(({ kind }) => kind === "phrase");
  const kept = metDays.offer();
  let offer = offerFrom(old, metDays.missed(), kept, metDays.today());
  if (offer !== kept && offer.lines.length > 0) {
    const next = nextOnHome(content.topics, places.read(), isOpen);
    offer = { ...offer, until: next?.scene.phrases.at(-1)?.id };
    metDays.keepOffer(offer);
  }
  const before = phrasesOf(content, offer.lines.slice(0, oldLinesBefore), hasPaidAccess);
  const first = { isAfter: false, phrases: before, at: firstLeft(metDays, before, 0) };
  const isEnd =
    offer.until !== undefined && metDays.read().get(offer.until)?.last === metDays.today();
  if (first.at !== undefined || !isEnd) return { ...first, hadPass: isOpen };
  const after = phrasesOf(content, offer.lines.slice(oldLinesBefore), hasPaidAccess);
  return { isAfter: true, phrases: after, at: firstLeft(metDays, after, 0), hadPass: isOpen };
}

function phrasesOf(
  content: ContentCatalog,
  ids: readonly string[],
  hasPaidAccess: boolean | undefined,
): readonly PhraseSummary[] {
  return ids.flatMap(
    (id) => content.phrases.find((one) => one.id === id && isOpenWith(hasPaidAccess, one)) ?? [],
  );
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

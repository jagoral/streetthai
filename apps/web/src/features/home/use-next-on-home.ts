import type { ContentCatalog } from "@streetthai/content";
import { useEffect, useEffectEvent, useState } from "react";
import {
  followingOnHome,
  nextOnHome,
  openedBefore,
  type NextPhrase,
} from "../topics/next-phrase.ts";
import { openedIds } from "../topics/opened-phrases.ts";
import { usePlaces, type PlaceStore } from "../topics/places.ts";

export interface HomeSource {
  readonly content: ContentCatalog;
  readonly places: PlaceStore;
  /** Without it, or while it is `undefined` because it is not known, Home stays in the free Topics. */
  readonly hasPaidAccess: boolean | undefined;
  /** Whether Home waits for the access. Until then it shows no Scene and opens nothing. */
  readonly isWaiting: boolean;
}

export interface NextOnHome {
  readonly next: NextPhrase | undefined;
  /**
   * Whether nothing new is left with the access of now. `next` can be a repeat from before it changed. The way
   * back does not end it.
   */
  readonly isFinished: boolean;
  /** What Next phrase leads to, so that its card can load ahead. After a way back it was there before. */
  readonly following: NextPhrase | undefined;
  /** What stood here before it in this visit, or else the phrase directly before it, if it was opened. */
  readonly previous: NextPhrase | undefined;
  /** The ids of all phrases that were opened, and of those that stood here in this visit. */
  readonly seen: ReadonlySet<string>;
  /** Remembers that the next phrase was opened here, and keeps it on the screen. */
  open(): void;
  /** Goes on to the following phrase and opens it. The one it leaves counts as opened too, played or not. */
  goOn(): void;
  /** Goes back to the previous phrase. Nothing new counts as opened, and the way on stays the same. */
  goBack(): void;
}

/** The phrases that stood on Home since it opened: the one that is held, and those on both sides of it. */
interface Visit {
  readonly before: readonly NextPhrase[];
  readonly held: NextPhrase | undefined;
  readonly after: readonly NextPhrase[];
}

/**
 * The phrase Home stands at. An answer about access that comes late can still change it, but not once the
 * Learner has touched the screen or a key. Only a paid phrase goes when the access to it ends.
 */
export function useNextOnHome({
  content,
  places,
  hasPaidAccess: access,
  isWaiting,
}: HomeSource): NextOnHome {
  const hasPaidAccess = access === true;
  const [visit, setVisit] = useState<Visit>({ before: [], held: undefined, after: [] });
  const known = usePlaces(places);
  const isOpenNow = ({ topic }: NextPhrase) => hasPaidAccess || topic.access === "free";
  const { held } = visit;
  const [before, after] = [visit.before.filter(isOpenNow), visit.after.filter(isOpenNow)];
  const isHeld = held !== undefined && isOpenNow(held);
  const current = nextOnHome(content.topics, known, hasPaidAccess);
  const next = isHeld ? held : current;
  const isFinished = next?.isRepeat === true && current?.isRepeat === true;
  const following =
    after[0] ?? (next && followingOnHome(content.topics, known, hasPaidAccess, next));
  const previous =
    before.at(-1) ?? (next && openedBefore(content.topics, known, hasPaidAccess, next));

  const hold = useEffectEvent(() => {
    if (!isWaiting) setVisit({ before, held: next, after });
  });
  useEffect(() => {
    const onTouch = () => hold();
    const events = ["pointerdown", "keydown"] as const;
    for (const event of events) window.addEventListener(event, onTouch, { capture: true });
    return () => {
      for (const event of events) window.removeEventListener(event, onTouch, { capture: true });
    };
  }, []);

  function open() {
    if (next === undefined || isWaiting) return;
    setVisit({ before, held: next, after });
    places.open(next.phrase);
  }

  function goOn() {
    if (next === undefined || following === undefined || isWaiting) return;
    places.open(next.phrase);
    places.open(following.phrase);
    setVisit({ before: [...before, next], held: following, after: after.slice(1) });
  }

  function goBack() {
    if (next === undefined || previous === undefined || isWaiting) return;
    const back = { ...previous, isRepeat: previous.isRepeat || isFinished };
    setVisit({ before: before.slice(0, -1), held: back, after: [next, ...after] });
  }

  const stoodHere = [...before, ...after, ...(next === undefined ? [] : [next])];
  const seen = new Set([...openedIds(known), ...stoodHere.map(({ phrase }) => phrase.id)]);
  return { next, isFinished, following, previous, seen, open, goOn, goBack };
}

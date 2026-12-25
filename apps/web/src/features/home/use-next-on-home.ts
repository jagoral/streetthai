import type { ContentCatalog } from "@streetthai/content";
import { useEffect, useEffectEvent, useState } from "react";
import { followingOnHome, nextOnHome, type NextPhrase } from "../topics/next-phrase.ts";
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
  /** Whether nothing new is left with the access of now. `next` can be a repeat from before it changed. */
  readonly isFinished: boolean;
  /** What comes after it, so that its card can load ahead. */
  readonly following: NextPhrase | undefined;
  /** Remembers that the next phrase was opened here, and keeps it on the screen. */
  open(): void;
  /** Goes on to the following phrase and opens it. The one it leaves counts as opened too, played or not. */
  goOn(): void;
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
  const [held, setHeld] = useState<NextPhrase | undefined>(undefined);
  const known = usePlaces(places);
  const isHeld = held !== undefined && (hasPaidAccess || held.topic.access === "free");
  const current = nextOnHome(content.topics, known, hasPaidAccess);
  const next = isHeld ? held : current;
  const isFinished = next?.isRepeat === true && current?.isRepeat === true;
  const following = next && followingOnHome(content.topics, known, hasPaidAccess, next);

  const hold = useEffectEvent(() => {
    if (!isWaiting) setHeld(next);
  });
  useEffect(() => {
    const onTouch = () => hold();
    const events = ["pointerdown", "keydown"] as const;
    for (const event of events) window.addEventListener(event, onTouch, { capture: true });
    return () => {
      for (const event of events) window.removeEventListener(event, onTouch, { capture: true });
    };
  }, []);

  function show(phrase: NextPhrase | undefined) {
    if (phrase === undefined || isWaiting) return;
    setHeld(phrase);
    places.open(phrase.phrase);
  }

  function goOn() {
    if (next !== undefined && !isWaiting) places.open(next.phrase);
    show(following);
  }

  return { next, isFinished, following, open: () => show(next), goOn };
}

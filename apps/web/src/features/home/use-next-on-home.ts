import type { ContentCatalog } from "@streetthai/content";
import { useEffect, useEffectEvent, useState } from "react";
import { followingOnHome, nextOnHome, type NextPhrase } from "../topics/next-phrase.ts";
import { usePlaces, type PlaceStore } from "../topics/places.ts";

export interface HomeSource {
  readonly content: ContentCatalog;
  readonly places: PlaceStore;
  /** Without it, or while access is not known, Home stays in the free Topics. */
  readonly hasPaidAccess: boolean;
  /** Whether Home waits for the access. Until then it shows no Scene and opens nothing. */
  readonly isWaiting: boolean;
}

export interface NextOnHome {
  readonly next: NextPhrase | undefined;
  /** What comes after it, so that its card can load ahead. */
  readonly following: NextPhrase | undefined;
  /** Remembers that the next phrase was opened here, and keeps it on the screen. */
  open(): void;
  /** Goes on to the following phrase and opens it. */
  goOn(): void;
}

/**
 * The phrase Home stands at. An answer about access that comes late can still change it, but not once the
 * Learner has touched the screen or a key. Only a paid phrase goes when the access to it ends.
 */
export function useNextOnHome({
  content,
  places,
  hasPaidAccess,
  isWaiting,
}: HomeSource): NextOnHome {
  const [held, setHeld] = useState<NextPhrase | undefined>(undefined);
  const known = usePlaces(places);
  const isHeld = held !== undefined && (hasPaidAccess || held.topic.access === "free");
  const next = isHeld ? held : nextOnHome(content.topics, known, hasPaidAccess);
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

  return { next, following, open: () => show(next), goOn: () => show(following) };
}

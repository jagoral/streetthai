import type { ContentCatalog, TopicSummary } from "@streetthai/content";
import { useEffect, useEffectEvent, useState } from "react";
import {
  finishedBefore,
  followingOnHome,
  nextOnHome,
  openedBefore,
  type NextPhrase,
} from "../topics/next-phrase.ts";
import { doneIds } from "../topics/opened-phrases.ts";
import { placesAfter, usePlaces, type PlaceStore } from "../topics/places.ts";

export interface HomeSource {
  readonly content: ContentCatalog;
  readonly places: PlaceStore;
  /** Without it, or while it is `undefined` because it is not known, Home stays in the free Topics. */
  readonly hasPaidAccess: boolean | undefined;
  /** Whether Home waits for the access. Until then it shows no Scene and opens nothing. */
  readonly isWaiting: boolean;
}

export interface NextOnHomeOptions extends HomeSource {
  /** The visit to go on with, when the Learner comes back from the page of its phrase. */
  readonly from?: HomeVisit | undefined;
  /** Keeps the visit once the Learner has touched Home, for a Home that takes the place of this one. */
  readonly keeper?: VisitKeeper | undefined;
}

export interface VisitKeeper {
  homeVisit: HomeVisit | undefined;
}

export interface NextOnHome {
  readonly next: NextPhrase | undefined;
  /**
   * Whether nothing new is left with the access of now. `next` can be a repeat from before it changed. The way
   * back does not end it.
   */
  readonly isFinished: boolean;
  /** The Topic that the Learner has just finished, while `next` is where they begin another one. */
  readonly finishedTopic: TopicSummary | undefined;
  /** Home as it stands now, for a way back to it. */
  readonly visit: HomeVisit;
  /** What Next phrase leads to, so that its card can load ahead. After a way back it was there before. */
  readonly following: NextPhrase | undefined;
  /** What stood here before it in this visit, or else the phrase directly before it, if it is done. */
  readonly previous: NextPhrase | undefined;
  /** The ids of all phrases that are done. One that only stands here is not among them. */
  readonly done: ReadonlySet<string>;
  /** Keeps the next phrase on the screen, whatever changes. */
  keep(): void;
  /** Remembers that the next phrase was heard here. */
  meet(): void;
  /** The next phrase, once it was heard to its end in this visit. */
  readonly heardOut: HeardPhrase | undefined;
  /**
   * Remembers that the next phrase was heard to its end, and which of its `answers` comes: the first one that
   * is not the same as the answer before it.
   */
  hearOut(answers: readonly string[]): void;
  /**
   * Goes on to the following phrase. The one it leaves is done, played or not, unless its clip failed. Then it
   * is new again in the next visit.
   */
  goOn(hasFailed: boolean): void;
  /** Goes back to the previous phrase. Nothing new is done, and the way on stays the same. */
  goBack(): void;
}

/** The phrases that stood on Home since it opened: the one that is held, and those on both sides of it. */
export interface HomeVisit {
  readonly before: readonly NextPhrase[];
  readonly held: NextPhrase | undefined;
  readonly after: readonly NextPhrase[];
  /** Those that were heard to their end, the last one last. */
  readonly heard: readonly HeardPhrase[];
  /** The phrase whose answer has just come, for a Home that takes the place of this one. */
  readonly said?: string | undefined;
}

export interface HeardPhrase {
  readonly id: string;
  /** The meaning of the answer that came after it. */
  readonly answer: string | undefined;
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
  from = { before: [], held: undefined, after: [], heard: [] },
  keeper,
}: NextOnHomeOptions): NextOnHome {
  const hasPaidAccess = access === true;
  const [visit, setVisit] = useState(from);
  const known = usePlaces(places);
  const isOpenNow = ({ topic }: NextPhrase) => hasPaidAccess || topic.access === "free";
  const { held } = visit;
  const [before, after] = [visit.before.filter(isOpenNow), visit.after.filter(isOpenNow)];
  const isHeld = held !== undefined && isOpenNow(held);
  const current = nextOnHome(content.topics, known, hasPaidAccess);
  const next = isHeld ? held : current;
  const isFinished = next?.isRepeat === true && current?.isRepeat === true;
  const finishedTopic = next && finishedBefore(content.topics, known, next);
  const passed = before.reduce((kept, { phrase }) => placesAfter(kept, phrase), known);
  const following =
    after[0] ?? (next && followingOnHome(content.topics, passed, hasPaidAccess, next));
  const previous =
    before.at(-1) ?? (next && openedBefore(content.topics, known, hasPaidAccess, next));

  useEffect(() => {
    if (keeper !== undefined && visit.held !== undefined) keeper.homeVisit = visit;
  }, [keeper, visit]);

  /** Keeps the visit at once, because the Home that takes the place of this one can be drawn right after a press. */
  function change(turn: (last: HomeVisit) => HomeVisit) {
    if (keeper !== undefined) keeper.homeVisit = turn(keeper.homeVisit ?? visit);
    setVisit(turn);
  }

  const hold = useEffectEvent(() => {
    if (!isWaiting) change((last) => ({ ...last, before, held: next, after }));
  });
  useEffect(() => {
    const onTouch = () => hold();
    const events = ["pointerdown", "keydown"] as const;
    for (const event of events) window.addEventListener(event, onTouch, { capture: true });
    return () => {
      for (const event of events) window.removeEventListener(event, onTouch, { capture: true });
    };
  }, []);

  function keep() {
    if (next === undefined || isWaiting) return;
    change((last) => ({ ...last, before, held: next, after }));
  }

  function meet() {
    if (next !== undefined && !isWaiting) places.meet(next.phrase);
  }

  function hearOut(answers: readonly string[]) {
    const id = next?.phrase.id;
    if (id === undefined || isWaiting) return;
    change((last) => {
      if (last.heard.some((heard) => heard.id === id)) return last;
      const lastAnswer = last.heard.at(-1)?.answer;
      const answer = answers.find((each) => each !== lastAnswer) ?? answers[0];
      return { ...last, heard: [...last.heard, { id, answer }] };
    });
  }

  function goOn(hasFailed: boolean) {
    if (next === undefined || following === undefined || isWaiting) return;
    if (!hasFailed) places.meet(next.phrase);
    change(({ heard }) => ({
      before: [...before, next],
      held: following,
      after: after.slice(1),
      heard,
    }));
  }

  function goBack() {
    if (next === undefined || previous === undefined || isWaiting) return;
    const back = { ...previous, isRepeat: previous.isRepeat || isFinished };
    change(({ heard }) => ({
      before: before.slice(0, -1),
      held: back,
      after: [next, ...after],
      heard,
    }));
  }

  return {
    next,
    isFinished,
    finishedTopic,
    visit: { before, held: next, after, heard: visit.heard },
    following,
    previous,
    done: doneIds(known),
    heardOut: visit.heard.find(({ id }) => id === next?.phrase.id),
    keep,
    meet,
    hearOut,
    goOn,
    goBack,
  };
}

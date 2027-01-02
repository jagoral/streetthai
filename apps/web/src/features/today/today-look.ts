import { pictureOf, sceneAt, sceneOfBigTalk, wall, type StoryNow } from "../talk-page/scenes.ts";
import { view } from "../daily-talk/place-view.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import type { FloorAct } from "../acts/floor/floor-acts.ts";
import type { Trouble } from "../acts/gecko-trouble.ts";
import type { WallThing } from "../street-pictures/gecko.tsx";
import { wallView } from "./gecko-at-first.tsx";
import { todayShown, type TodayNow, type TodayShown } from "./today-state.ts";
import type { PlacePicture } from "../daily-talk/place.tsx";

/** What *Today* shows for this talk: its words, and the picture of what they are about. */
export function lookOf(talk: Talk, now: Pick<TodayNow, "length" | "entries" | "first" | "lines">) {
  const { today, moment, nextEvening, day, lines, voice } = talk;
  const shown = todayShown({
    ...now,
    today,
    moment,
    nextEvening,
    day,
    voice,
    signal: talk.hasSignal ? "there" : talk.canTellStory() ? "none-needed" : "story-missing",
    meaningOf: (clip) => lines.find(clip.line, clip.voice)?.meaning,
  });
  const ofFirst = firstPicture(shown);
  if (ofFirst !== undefined) return { shown, trouble: undefined, floor: undefined, ...ofFirst };
  const story: StoryNow = { evening: nextEvening, isRunning: false };
  const talkShown =
    shown.held?.talk ??
    (today.bigTalk?.comes === "waiting" && shown.is === "big-talk-ready"
      ? today.bigTalk.id
      : undefined);
  const isStory = !shown.onWall && talkShown === undefined;
  const scene = isStory
    ? sceneAt(today.place, today.left?.to?.id, story, today)
    : talkShown === undefined
      ? wall
      : sceneOfBigTalk(talkShown);
  const mood = shown.is === "long-away" ? "asks" : shown.gecko === undefined ? "asleep" : "sure";
  const usual = pictureOf(scene, isStory ? today : {}, story, mood);
  const trouble = usual.gecko === undefined ? undefined : troubleOn(shown, nextEvening);
  const floor = usual.gecko === undefined ? undefined : floorOn(shown);
  const all = trouble === undefined ? usual : withTrouble(usual, trouble);
  const picture = floor === "cat-on-router" ? bareWall : all;
  return {
    shown,
    picture,
    trouble,
    floor,
    view:
      picture.gecko === undefined
        ? { ...scene.wide, height: wallView.height }
        : floor !== undefined
          ? trouble === undefined
            ? viewOfFloor
            : viewOfAll
          : trouble === undefined
            ? wallView
            : viewOfTail,
    ground: scene.ground,
  };
}

/** Lower than usual, because something hangs on his tail. */
const viewOfTail = { ...wallView, y: 0.645 };

/** At the foot of the picture, where the floor is. */
const viewOfFloor = { ...wallView, y: 1 };

/** The gecko, his bag and the floor of the tortoise. In a low frame the camera steps back for them. */
const viewOfAll = { ...viewOfFloor, wholeFrom: 70 / 262 };

/** The cat is at home on the router, and nothing of the street stands in its way. */
const bareWall: PlacePicture = { gecko: "asleep" };

/** What a screen reader says of his trouble, because no word of the page does. */
export const tellsOfTrouble: Readonly<Record<Trouble, string>> = {
  "empty-bag": "The gecko has an empty bag on his tail.",
  "moth-in-bag": "A moth lives in the bag on the gecko's tail.",
};

/** What a screen reader says of the floor, where no word of the page does. */
export const tellsOfFloor: Readonly<Partial<Record<FloorAct, string>>> = {
  "cat-on-router": "The cat is asleep on the router.",
};

export interface FloorThings {
  /** Where the movement begins. */
  readonly first: WallThing;
  /** What says the same without moving. */
  readonly still: WallThing;
}

export const floorThings: Readonly<Record<FloorAct, FloorThings>> = {
  "tortoise-sets-off": { first: "tortoise-in-shell", still: "tortoise-on-its-way" },
  "tortoise-is-back": { first: "tortoise-back", still: "tortoise-back" },
  "cat-on-router": { first: "cat-on-router", still: "cat-asleep-on-router" },
};

/**
 * It happens as his Evening ends, and it has gone on when the next one comes. He waits for whoever was away, and the
 * first visit never shows it.
 */
export function troubleOn(
  { is, large, firstDone }: Pick<TodayShown, "is" | "large" | "firstDone">,
  nextEvening: number,
): Trouble | undefined {
  const isFirstVisit = large.goesTo === "first visit" || firstDone !== undefined;
  const isNotHis = is === "done-whole-talk" || is === "story-missing";
  if (isFirstVisit || nextEvening !== 5 || isNotHis) return undefined;
  return is === "done" ? "empty-bag" : "moth-in-bag";
}

function floorOn({ is, tortoise }: Pick<TodayShown, "is" | "tortoise">): FloorAct | undefined {
  if (is === "story-missing") return "cat-on-router";
  return tortoise && `tortoise-${tortoise}`;
}

function withTrouble(picture: PlacePicture, trouble: Trouble): PlacePicture {
  if (picture.gecko === undefined) return picture;
  const gecko = trouble === "empty-bag" ? "asks" : picture.gecko;
  return { gecko, things: [...(picture.things ?? []), trouble] };
}

/** Ploy's desk stands for a talk with her, and her bananas for what came of it. */
function firstPicture({ is, onWall }: TodayShown) {
  if (is === "first-visit-done") {
    return { picture: desk, view: view(1.9, 0.62, 0.9, wallView.height), ground: "desk" } as const;
  }
  const isAtDesk = is === "from-old-app" || (is === "first-visit-left" && !onWall);
  return isAtDesk
    ? ({ picture: desk, view: view(1.35, 0.66, 0.36, wallView.height), ground: "desk" } as const)
    : undefined;
}

const desk = { street: "ploy/desk" } as const;

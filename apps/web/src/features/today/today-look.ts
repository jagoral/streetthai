import { pictureOf, sceneAt, sceneOfBigTalk, wall, type StoryNow } from "../talk-page/scenes.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import type { Trouble } from "../acts/gecko-trouble.ts";
import { wallView } from "./gecko-at-first.tsx";
import { todayShown, type TodayNow, type TodayShown } from "./today-state.ts";
import type { PlacePicture } from "../daily-talk/place.tsx";

/** What *Today* shows for this talk: its words, and the picture of what they are about. */
export function lookOf(talk: Talk, now: Pick<TodayNow, "length" | "entries">) {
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
  const picture = trouble === undefined ? usual : withTrouble(usual, trouble);
  return {
    shown,
    picture,
    trouble,
    view:
      picture.gecko === undefined
        ? { ...scene.wide, height: wallView.height }
        : trouble === undefined
          ? wallView
          : viewOfTail,
    ground: scene.ground,
  };
}

/** Lower than usual, because something hangs on his tail. */
const viewOfTail = { ...wallView, y: 0.645 };

/** What a screen reader says of his trouble, because no word of the page does. */
export const tellsOfTrouble: Readonly<Record<Trouble, string>> = {
  "empty-bag": "The gecko has an empty bag on his tail.",
  "moth-in-bag": "A moth lives in the bag on the gecko's tail.",
};

/** It happens as his Evening ends, and it has gone on when the next one comes. He waits for whoever was away. */
function troubleOn({ is }: Pick<TodayShown, "is">, nextEvening: number): Trouble | undefined {
  if (nextEvening !== 5 || is === "done-whole-talk") return undefined;
  return is === "done" ? "empty-bag" : "moth-in-bag";
}

function withTrouble(picture: PlacePicture, trouble: Trouble): PlacePicture {
  if (picture.gecko === undefined) return picture;
  const gecko = trouble === "empty-bag" ? "asks" : picture.gecko;
  return { gecko, things: [...(picture.things ?? []), trouble] };
}

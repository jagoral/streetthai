import { pictureOf, sceneAt, sceneOfBigTalk, wall, type StoryNow } from "../talk-page/scenes.ts";
import { view } from "../daily-talk/place-view.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import { wallView } from "./gecko-at-first.tsx";
import { todayShown, type TodayNow, type TodayShown } from "./today-state.ts";

/** What *Today* shows for this talk: its words, and the picture of what they are about. */
export function lookOf(talk: Talk, now: Pick<TodayNow, "length" | "entries" | "first">) {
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
  if (ofFirst !== undefined) return { shown, ...ofFirst };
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
  const picture = pictureOf(scene, isStory ? today : {}, story, mood);
  return {
    shown,
    picture,
    view: picture.gecko === undefined ? { ...scene.wide, height: wallView.height } : wallView,
    ground: scene.ground,
  };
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

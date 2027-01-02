import { pictureOf, sceneAt, sceneOfBigTalk, wall, type StoryNow } from "../talk-page/scenes.ts";
import type { Talk } from "../talk-page/use-talk.ts";
import { wallView } from "./gecko-at-first.tsx";
import { todayShown, type TodayNow } from "./today-state.ts";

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
  const picture = pictureOf(scene, isStory ? today : {}, story, mood);
  return {
    shown,
    picture,
    view: picture.gecko === undefined ? { ...scene.wide, height: wallView.height } : wallView,
    ground: scene.ground,
  };
}

import { ScriptOnce, useHydrated } from "@tanstack/react-router";
import { useEffect } from "react";
import { lastAccessKey } from "../billing/last-access.ts";
import { politeWordKey } from "../db/learner-voice-store.ts";
import { foodLikesKey } from "../features/food/food-likes.ts";
import { soundsMarkKey } from "../features/sounds/sounds-mark.ts";
import { placesKey } from "../features/topics/places.ts";
import { readInArea } from "../lib/area.ts";

/**
 * The HTML of a page is the same for everybody, because only the browser knows the Learner. This marks the
 * page before it is painted when the device knows better, so that what will change stays hidden until the
 * app has put it right. Give `useHydrated()` to `data-settled` on the element with one of the classes.
 */
export function DeviceMarks() {
  return import.meta.env.SSR && <ScriptOnce>{marks}</ScriptOnce>;
}

/**
 * Marks the page of a Learner who says kâ, before it is painted. The HTML of every page speaks with kráp,
 * so what depends on the voice stays hidden, in its place, until the app has put it right (`useVoiced`).
 */
export const politeMark = `try{if(/^ka/.test(${readInArea(politeWordKey)}))document.documentElement.dataset.polite="ka"}catch(e){}`;

/**
 * Marks the page of a Learner who has Food Likes, before it is painted. The HTML of Food and of a dish shows the
 * usual list and the usual order, so what the likes change stays hidden, in its place, until the app has put it right.
 */
export const likesMark = `try{if(${readInArea(foodLikesKey)})document.documentElement.dataset.likes=""}catch(e){}`;

/** Spread it on an element whose words, sound or state depend on the Learner's voice. */
export function useVoiced(): VoicedMark {
  const hydrated = useHydrated();
  useEffect(() => {
    if (hydrated) dropPoliteMark();
  }, [hydrated]);
  return hydrated ? settledVoice : waitingVoice;
}

export interface VoicedMark {
  readonly "data-voiced"?: "";
}

/** Hides what depends on the Learner's place in the Topics. */
export const hiddenForPlace = "in-data-[place]:data-[settled=false]:invisible";

/** Hides what looks different to a Learner who has, or had, paid access. */
export const hiddenForAccess = "in-data-[had-pass]:data-[settled=false]:invisible";

/** Hides the row of the Sound Spelling intro on a device where it was finished or hidden. */
export const hiddenForSounds = "in-data-[sounds]:hidden";

/** Hides what the Food Likes change. */
export const hiddenForLikes = "in-data-[likes]:data-[settled=false]:invisible";

/** Hides everything in an element that the Food Likes change, but not its first child, which is its head. */
export const hiddenUnderHeadForLikes =
  "in-data-[likes]:data-[settled=false]:[&>*:not(:first-child)]:invisible";

/** Once nothing waits, because the browser would look for waiting parts again with every frame of the ball. */
function dropPoliteMark(): void {
  const { dataset } = document.documentElement;
  if (dataset["polite"] === undefined || document.querySelector("[data-voiced]") !== null) return;
  delete dataset["polite"];
}

const settledVoice: VoicedMark = {};
const waitingVoice: VoicedMark = { "data-voiced": "" };

const marks = `try{var d=document.documentElement.dataset;if(${readInArea(placesKey)})d.place="";if(${readInArea(soundsMarkKey)})d.sounds="";if(/"(paidUntil|endedAt)":"/.test(${readInArea(lastAccessKey)}||""))d.hadPass=""}catch(e){}`;

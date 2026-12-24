import { ScriptOnce } from "@tanstack/react-router";
import { lastAccessKey } from "../billing/last-access.ts";
import { placesKey } from "../features/topics/places.ts";

/**
 * The HTML of a page is the same for everybody, because only the browser knows the Learner. This marks the
 * page before it is painted when the device knows better, so that what will change stays hidden until the
 * app has put it right. Give `useHydrated()` to `data-settled` on the element with one of the classes.
 */
export function DeviceMarks() {
  return <ScriptOnce>{marks}</ScriptOnce>;
}

/** Hides what depends on the Learner's place in the Topics. */
export const hiddenForPlace = "in-data-[place]:data-[settled=false]:invisible";

/** Hides what looks different to a Learner who has, or had, paid access. */
export const hiddenForAccess = "in-data-[had-pass]:data-[settled=false]:invisible";

const marks = `try{var d=document.documentElement.dataset;if(localStorage.getItem(${JSON.stringify(placesKey)}))d.place="";if(/"(paidUntil|endedAt)":"/.test(localStorage.getItem(${JSON.stringify(lastAccessKey)})||""))d.hadPass=""}catch(e){}`;

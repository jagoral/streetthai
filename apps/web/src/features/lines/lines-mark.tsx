import { ScriptOnce } from "@tanstack/react-router";
import { readInArea } from "../../lib/area.ts";
import { lineChecksKey } from "../daily-talk/kept-lines.ts";
import { metDaysKey } from "../old-lines/met-days.ts";
import { placesKey } from "../topics/places.ts";

/**
 * Marks the page of a Learner who has lines of their own, before it is painted. The HTML has the lines for the first day,
 * so they stay hidden, in their place, until the app has put them right.
 */
export function LinesMark() {
  return import.meta.env.SSR && <ScriptOnce>{mark}</ScriptOnce>;
}

/** Hides what depends on the lines of the Learner. Give `data-settled` to the same element. */
export const hiddenForLines = "in-data-[lines]:data-[settled=false]:invisible";

const mark = `try{if(${[placesKey, metDaysKey, lineChecksKey].map(readInArea).join("||")})document.documentElement.dataset.lines=""}catch(e){}`;

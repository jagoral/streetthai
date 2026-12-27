import { voices } from "@streetthai/content";
import { ScriptOnce } from "@tanstack/react-router";
import { politeWordKey, startedKey } from "../../db/learner-voice-store.ts";
import { areaKey, readInArea } from "../../lib/area.ts";
import type { EarlyPress } from "./landing-page.tsx";

/** The pages that have no rail and no tab bar until somebody has pressed Start. */
export const landingPaths: ReadonlySet<string> = new Set([
  "/",
  "/hello",
  "/terms",
  "/privacy",
  "/refund",
]);

/**
 * The HTML of `/` holds Home and every state of the landing page. This decides which one is painted:
 *
 * - Start was pressed: Home. A polite word is chosen: the landing page with that word.
 * - The device has used an older version: nothing, for at most 1 s, until the app knows more.
 *
 * It also remembers the last press on a control that waits for the app (`data-early`).
 */
export function LandingMarks() {
  return import.meta.env.SSR && <ScriptOnce>{`${startedMark}${chosenMark}`}</ScriptOnce>;
}

/** For a legal page: brings back the rail for somebody who has pressed Start. */
export function StartedMark() {
  return import.meta.env.SSR && <ScriptOnce>{startedMark}</ScriptOnce>;
}

/** What `WordlessMark` runs before the first paint. */
export const wordlessScript = `try{if(!${readInArea(startedKey)}&&!${readInArea(politeWordKey)})location.replace("/")}catch(e){}`;

/**
 * For a page that speaks as the Learner: leads somebody new to the landing page before anything is painted,
 * because that asks for the polite word. A direct link would have them speak as a man without asking.
 */
export function WordlessMark() {
  return import.meta.env.SSR && <ScriptOnce>{wordlessScript}</ScriptOnce>;
}

/** What was pressed before the app ran. It also takes the mark of the press away. */
export function takeEarlyPress(): EarlyPress | undefined {
  const pressed = document.querySelector<HTMLElement>("[data-early][data-pressed]");
  if (pressed === null) return undefined;
  delete pressed.dataset["pressed"];
  return earlyPresses.find((press) => press === pressed.dataset["early"]);
}

const earlyPresses = [...voices, "start"] as const satisfies readonly EarlyPress[];

const startedMark = `var d=document.documentElement.dataset;try{if(${readInArea(startedKey)})delete d.landing}catch(e){}`;

/** What `LandingMarks` runs after that. It does not count what `noteStorage` writes, which every visit leaves. */
export const chosenMark = `if("landing" in d){try{var w=/^kr?a/.exec(${readInArea(politeWordKey)});if(w)d.chosen=w[0]=="ka"?"female":"male";else if(!localStorage.getItem(${JSON.stringify(areaKey)})&&Object.keys(localStorage).some(function(k){return/^streetthai(?!\\.(storage|unsure|look-around)\\.)/.test(k)})){d.landing="wait";setTimeout(function(){if(d.landing=="wait")d.landing=""},1e3)}}catch(e){}document.addEventListener("click",function(e){var b=d.hydrated=="true"?null:e.target.closest("[data-early]");if(!b)return;document.querySelectorAll("[data-pressed]").forEach(function(o){delete o.dataset.pressed});b.dataset.pressed=""})}`;

import { ScriptOnce } from "@tanstack/react-router";

/** What `PlaceMark` runs before the first paint. */
export const placeScript = `if(/^#([2-9]|\\d\\d)/.test(location.hash)||/\\/replies\\/?$/.test(location.pathname)){let d=document.documentElement.dataset;d.step="";addEventListener("error",e=>{if(e.target.tagName=="SCRIPT")delete d.step},true)}`;

/**
 * A page of steps from the server shows the first step, also when the address asks for a later one, or
 * for the replies to the last. This marks such a page before it is painted, so that its words stay hidden
 * until the app stands at their step. When a script of the app does not load, the first step shows
 * after all.
 */
export function PlaceMark() {
  return <ScriptOnce>{placeScript}</ScriptOnce>;
}

/** Hides what belongs to a step until `data-settled` says that the app knows which one is open. */
export const hiddenForStep = "in-data-[step]:data-[settled=false]:invisible";

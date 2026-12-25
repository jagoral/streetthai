import { ScriptOnce } from "@tanstack/react-router";

/** What `RoomMark` runs before the first paint. */
export const roomScript = `if(innerWidth<390||innerWidth>1023&&innerWidth<1136||innerHeight<(innerWidth<1024?800:760)){let d=document.documentElement.dataset;d.room="";addEventListener("error",e=>{if(e.target.tagName=="SCRIPT")delete d.room},true)}`;

/**
 * The page from the server has words for a phone of 390 by 844 px and for a window of 1280 by 800 px. This
 * marks a smaller one before it is painted, so that words that are too large stay hidden until the app has
 * measured the room. When a script of the app does not load, they show after all.
 */
export function RoomMark() {
  return <ScriptOnce>{roomScript}</ScriptOnce>;
}

/** Hides the words until `data-measured` says that they have the size for this window. */
export const hiddenForRoom = "in-data-[room]:data-[measured=false]:invisible";

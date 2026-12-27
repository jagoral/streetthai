import { ScriptOnce } from "@tanstack/react-router";
import { useEffect } from "react";
import { silence } from "./audio-player.ts";

/** The last tap on a button with sound, from before the app ran. */
export interface EarlyTap {
  readonly button: HTMLElement;
  /** Takes the look of the press away and ends the silent sound. */
  readonly release: () => void;
}

declare global {
  interface Document {
    earlyTap?: EarlyTap | undefined;
  }
}

/**
 * Lets a tap on a button with sound (`data-practice`) count although the app does not run yet. Put it on a page
 * whose first tap is for a sound, together with `useEarlyTap`. The button looks pressed at once. A tap on any
 * other button or link takes the press back, and a scroll is no tap.
 */
export function EarlyTapSound() {
  return import.meta.env.SSR && <ScriptOnce>{earlyTapScript}</ScriptOnce>;
}

/**
 * Presses the button of the early tap once the app can play it. While `mayPlay` is undefined it waits; with
 * false, as when the page asks something first, the tap is forgotten.
 */
export function useEarlyTap(mayPlay: boolean | undefined): void {
  useEffect(() => {
    const early = document.earlyTap;
    if (mayPlay === undefined || early === undefined) return;
    document.earlyTap = undefined;
    early.release();
    if (mayPlay && early.button.isConnected && !document.hidden) early.button.click();
  }, [mayPlay]);
}

/**
 * An iPhone lets only an element sound that a tap has started. So the first early tap starts one in silence, and
 * the next `new Audio()`, which is the one of the player, gets this element.
 */
export const earlyTapScript = `(function(){var d=document,A=Audio,s;addEventListener("click",function(e){var c=e.isTrusted&&e.target.closest("a,button"),b,f,r;if(!c)return;if(d.earlyTap){d.earlyTap.release();d.earlyTap=void 0}if(d.documentElement.dataset.hydrated=="true"||!(b=c.closest("main [data-practice]")))return;if(!s){s=new A(${JSON.stringify(silence)});s.muted=s.loop=!0;window.Audio=function(){window.Audio=A;return s}}s.play().catch(function(){});f=b.previousElementSibling;r=f&&f.matches(".word-row-fill");if(r)f.dataset.on="";else{b.style.scale=".9";b.style.opacity=".6"}d.earlyTap={button:b,release:function(){if(r)delete f.dataset.on;else b.style.scale=b.style.opacity="";s.pause()}}},!0)})()`;
